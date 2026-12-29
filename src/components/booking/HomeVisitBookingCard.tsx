import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Home, Loader2, MapPin, MessageCircle, RefreshCw, ShieldCheck, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { siteConfig, whatsappHref } from '@/config/site';
import { formatInr } from '@/lib/utils';
import { buildWhatsAppBookingUrl, type CartItem } from '@/utils/whatsappCart';
import { useRequisition } from '../requisition/requisition-store';

const REPORT_PROXY_BASE = (import.meta.env.VITE_REPORT_PROXY_URL || '').replace(/\/$/, '');
const CRM_BOOK_BASE = REPORT_PROXY_BASE ? REPORT_PROXY_BASE.replace(/\/reports$/, '/crm') : '';
const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

const HOME_SLOTS = [
  '07:00 AM – 09:00 AM',
  '09:00 AM – 11:00 AM',
  '11:00 AM – 02:00 PM',
  '02:00 PM – 05:00 PM',
  '05:00 PM – 07:00 PM',
] as const;

const WALKIN_SLOTS = [
  ...HOME_SLOTS,
  'Evening / Night Walk-In (Lab Open 24×7)',
] as const;

interface BookingReceipt {
  preBookingID: string;
  integratorID?: string;
  bookingType: string;
  preferredDate: string;
  preferredSlot: string;
  bookingStatus: string;
  reportReady: boolean;
  trackingToken: string;
}

function getIstDateStrings(): { minDate: string; maxDate: string; defaultDate: string } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
  const now = new Date();
  const today = fmt.format(now);
  const hourParts = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).formatToParts(now);
  const istHour = Number(hourParts.find((p) => p.type === 'hour')?.value || '9') % 24;
  const tomorrow = fmt.format(new Date(now.getTime() + 86_400_000));
  const maxDate = fmt.format(new Date(now.getTime() + 14 * 86_400_000));
  return {
    minDate: today,
    maxDate,
    defaultDate: istHour >= 17 ? tomorrow : today,
  };
}

function normalizeMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

export function HomeVisitBookingCard({ onClose }: { onClose?: () => void }) {
  const { selectedPanels, selectedTests } = useRequisition();
  const dates = useMemo(() => getIstDateStrings(), []);

  const [bookingType, setBookingType] = useState<'Home Collection' | 'Lab Walk-In (Loharu Road)'>('Home Collection');
  const [firstName, setFirstName] = useState('');
  const [mobile, setMobile] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [preferredDate, setPreferredDate] = useState(dates.defaultDate);
  const [preferredSlot, setPreferredSlot] = useState<string>(HOME_SLOTS[0]);
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);

  const selectedItems = useMemo(() => {
    const panels = selectedPanels.map((p) => ({
      code: p.shortCode || p.id,
      name: p.name,
      price: p.transparentPrice,
      fastingRequired: p.fastingHours > 0,
    }));
    const tests = selectedTests.map((t) => ({
      code: t.id.toUpperCase(),
      name: t.name,
      price: t.price,
      fastingRequired: /\bfasting\b/i.test(t.preparation || ''),
    }));
    return [...panels, ...tests];
  }, [selectedPanels, selectedTests]);

  const subtotal = useMemo(() => selectedItems.reduce((sum, i) => sum + i.price, 0), [selectedItems]);
  const slotOptions = bookingType === 'Home Collection' ? HOME_SLOTS : WALKIN_SLOTS;
  const parsedAgeValue = Number(age);
  const isMinorPatient =
    age.trim() !== '' && Number.isFinite(parsedAgeValue) && parsedAgeValue >= 0 && parsedAgeValue < 18;

  const handleModeSwitch = (mode: 'Home Collection' | 'Lab Walk-In (Loharu Road)') => {
    setBookingType(mode);
    if (mode === 'Home Collection' && !HOME_SLOTS.includes(preferredSlot as (typeof HOME_SLOTS)[number])) {
      setPreferredSlot(HOME_SLOTS[0]);
    }
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = firstName.trim();
    const cleanMobile = normalizeMobileInput(mobile);
    const parsedAge = Number(age);
    if (cleanName.length < 2) {
      setErrorMsg('Please enter the patient name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 0 || parsedAge > 120 || age.trim() === '') {
      setErrorMsg('Please enter a valid patient age (0–120 years).');
      return;
    }
    if (bookingType === 'Home Collection' && address.trim().length < 5) {
      setErrorMsg('Please enter the home collection address and landmark.');
      return;
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      setErrorMsg('Pincode must be 6 digits or left blank.');
      return;
    }
    if (!dpdpConsent) {
      setErrorMsg('Please accept the data processing consent notice before submitting.');
      return;
    }
    if (isMinorPatient && !guardianConsent) {
      setErrorMsg('For a patient under 18, please confirm parent or legal guardian consent.');
      return;
    }

    // Honest static-only fallback when Worker API is not active (e.g. GitHub Pages)
    if (!CRM_BOOK_BASE) {
      const fallbackItems: CartItem[] =
        selectedItems.length > 0
          ? selectedItems
          : [{ code: 'VISIT-REQ', name: `${bookingType} Consultation`, price: 0, fastingRequired: false }];
      const waUrl = buildWhatsAppBookingUrl(
        fallbackItems,
        {
          patientName: `${cleanName} (+91 ${cleanMobile})`,
          age: String(Math.round(parsedAge)),
          collectionType: bookingType,
          preferredTimeSlot: `${preferredDate} • ${preferredSlot}`,
          address: address.trim() ? `${address.trim()}${pincode.trim() ? ` (PIN ${pincode.trim()})` : ''}` : undefined,
        },
        siteConfig.contact.whatsapp.replace(/\D/g, ''),
      );
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMsg('Please complete the human verification check before submitting.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`${CRM_BOOK_BASE}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: cleanName,
          mobile: cleanMobile,
          age: Math.round(parsedAge),
          ageType: 'year',
          gender,
          bookingType,
          preferredDate,
          preferredSlot,
          address: address.trim(),
          pincode: pincode.trim(),
          specialInstructions: notes.trim(),
          items: selectedItems.map((i) => ({ name: i.name, price: i.price })),
          ...(TURNSTILE_SITE_KEY ? { turnstileToken } : {}),
        }),
        signal: AbortSignal.timeout(12_000),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<BookingReceipt> & { error?: string };
      if (!res.ok || !data.preBookingID || !data.trackingToken) {
        throw new Error(data.error || 'Could not submit request to lab software. Please contact our desk directly.');
      }
      setReceipt({
        preBookingID: data.preBookingID,
        integratorID: data.integratorID,
        bookingType: data.bookingType || bookingType,
        preferredDate: data.preferredDate || preferredDate,
        preferredSlot: data.preferredSlot || preferredSlot,
        bookingStatus: 'Pre-Booked',
        reportReady: false,
        trackingToken: data.trackingToken,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.name !== 'AbortError'
          ? err.message
          : 'Request timed out. Please call or WhatsApp our lab desk.',
      );
    } finally {
      if (TURNSTILE_SITE_KEY) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
      setBusy(false);
    }
  };

  const refreshStatus = async () => {
    if (!CRM_BOOK_BASE || !receipt?.trackingToken) return;
    setStatusLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `${CRM_BOOK_BASE}/booking/status?trackingToken=${encodeURIComponent(receipt.trackingToken)}`,
        { signal: AbortSignal.timeout(10_000) },
      );
      const data = (await res.json().catch(() => ({}))) as {
        bookingStatus?: string;
        reportReady?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Unable to refresh status right now.');
      setReceipt((prev) =>
        prev
          ? {
              ...prev,
              bookingStatus: data.bookingStatus || prev.bookingStatus,
              reportReady: Boolean(data.reportReady),
            }
          : null,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to refresh status.');
    } finally {
      setStatusLoading(false);
    }
  };

  if (receipt) {
    const waConfirm = whatsappHref(
      `Hello Sawariya Diagnostic, I submitted an online ${receipt.bookingType} request (${receipt.integratorID || receipt.preBookingID}) for ${receipt.preferredDate} (${receipt.preferredSlot}).`,
    );
    return (
      <div className="rounded-[20px] bg-emerald-50/70 border border-emerald-200 p-4 space-y-3 text-xs text-[#102A43]" role="status">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <h4 className="text-sm font-black text-[#102A43]">Request Received at Lab Desk</h4>
            <p className="text-slate-600 leading-relaxed">
              Your {receipt.bookingType} request for <strong>{receipt.preferredDate}</strong> ({receipt.preferredSlot}) has been queued in Sawariya Diagnostic Lab reception. No slot is final until confirmed by our desk.
            </p>
          </div>
        </div>

        <div className="rounded-[14px] bg-white border border-emerald-200/80 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 font-medium">Reference ID</span>
            <span className="font-mono font-bold text-[#102A43] truncate">{receipt.integratorID || receipt.preBookingID}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 font-medium">Live Lab Status</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#155E9A] font-bold">
              {receipt.bookingStatus}
            </span>
          </div>
          {receipt.reportReady && (
            <p className="text-[11px] font-bold text-emerald-700 pt-1">
              Reports are marked ready — tap Report Assistance below to download via OTP.
            </p>
          )}
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-semibold text-[#C62828] bg-red-50 border border-red-200 rounded-[12px] p-2">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={statusLoading}
            onClick={refreshStatus}
            className="min-h-11 flex-1 rounded-[12px] text-xs font-bold border-slate-300 bg-white"
          >
            {statusLoading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-[#155E9A]" />}
            <span>Refresh Live Status</span>
          </Button>
          {waConfirm && (
            <Button asChild variant="outline" className="min-h-11 flex-1 rounded-[12px] text-xs font-bold border-emerald-300 bg-white text-emerald-800">
              <a href={waConfirm} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
                <span>Share on WhatsApp</span>
              </a>
            </Button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setReceipt(null);
            setErrorMsg('');
            setDpdpConsent(false);
            setGuardianConsent(false);
          }}
          className="w-full min-h-11 text-xs font-bold text-slate-600 hover:text-[#102A43] underline decoration-dotted cursor-pointer"
        >
          Submit another visit request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-slate-50/70 border-0 p-4 space-y-3 text-left">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#1D5B9B]" />
          <span>Direct Lab Reception Booking</span>
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] text-xs font-bold text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Close
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-slate-200" role="group" aria-label="Visit type">
        <button
          type="button"
          onClick={() => handleModeSwitch('Home Collection')}
          aria-pressed={bookingType === 'Home Collection'}
          className={`min-h-11 px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            bookingType === 'Home Collection' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Home Visit</span>
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch('Lab Walk-In (Loharu Road)')}
          aria-pressed={bookingType === 'Lab Walk-In (Loharu Road)'}
          className={`min-h-11 px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            bookingType === 'Lab Walk-In (Loharu Road)' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5 shrink-0" />
          <span>Lab Walk-In</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="hc-name" className="block text-xs font-bold text-slate-900 mb-1">
            Patient Name *
          </label>
          <input
            id="hc-name"
            type="text"
            autoComplete="name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Full name"
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
            required
          />
        </div>
        <div>
          <label htmlFor="hc-mobile" className="block text-xs font-bold text-slate-900 mb-1">
            Mobile Number (+91) *
          </label>
          <input
            id="hc-mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10-digit mobile"
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 tabular-nums focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="hc-age" className="block text-xs font-bold text-slate-900 mb-1">
            Age (Years) *
          </label>
          <input
            id="hc-age"
            type="number"
            min={0}
            max={120}
            inputMode="numeric"
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              setErrorMsg('');
            }}
            placeholder="e.g. 42"
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 tabular-nums focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
            required
          />
        </div>
        <div>
          <label htmlFor="hc-gender" className="block text-xs font-bold text-slate-900 mb-1">
            Gender *
          </label>
          <select
            id="hc-gender"
            value={gender}
            onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="hc-date" className="block text-xs font-bold text-slate-900 mb-1">
            Preferred Date *
          </label>
          <input
            id="hc-date"
            type="date"
            min={dates.minDate}
            max={dates.maxDate}
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 tabular-nums focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
            required
          />
        </div>
        <div>
          <label htmlFor="hc-slot" className="block text-xs font-bold text-slate-900 mb-1">
            Time Window *
          </label>
          <select
            id="hc-slot"
            value={preferredSlot}
            onChange={(e) => setPreferredSlot(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 tabular-nums focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
          >
            {slotOptions.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
      </div>

      {bookingType === 'Home Collection' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label htmlFor="hc-address" className="block text-xs font-bold text-slate-900 mb-1">
              <MapPin className="w-3 h-3 inline mr-1 text-[#1D5B9B]" />
              Collection Address &amp; Landmark *
            </label>
            <input
              id="hc-address"
              type="text"
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House no., street / sector, town"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
              required
            />
          </div>
          <div>
            <label htmlFor="hc-pincode" className="block text-xs font-bold text-slate-900 mb-1">
              Pincode
            </label>
            <input
              id="hc-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="127306"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 tabular-nums focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
            />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="hc-notes" className="block text-xs font-bold text-slate-900 mb-1">
          Notes for Lab Desk (Optional)
        </label>
        <input
          id="hc-notes"
          type="text"
          maxLength={200}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Fasting sample, tests if not selected above"
          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
        />
      </div>

      {selectedItems.length > 0 && (
        <p className="text-xs text-slate-600 bg-white border-0 rounded-xl px-3 py-2 tabular-nums">
          Includes <strong className="text-slate-900">{selectedItems.length}</strong> selected catalog {selectedItems.length === 1 ? 'item' : 'items'} ({formatInr(subtotal)} published tariff estimate).
        </p>
      )}

      {CRM_BOOK_BASE && TURNSTILE_SITE_KEY && (
        <TurnstileWidget
          siteKey={TURNSTILE_SITE_KEY}
          action="booking_submit"
          resetKey={turnstileResetKey}
          onToken={setTurnstileToken}
          onExpired={() => setTurnstileToken('')}
        />
      )}

      <div className="rounded-xl bg-white border border-slate-200/90 p-3 space-y-2.5 text-xs text-slate-700">
        <p className="leading-[1.55]">
          <strong className="text-slate-900">DPDP Consent &amp; Data Notice:</strong> We collect your name, mobile, age, gender, address, and test selection solely to schedule sample collection and issue diagnostic reports. You may withdraw consent or request access, correction, or erasure via{' '}
          <a href={`mailto:${siteConfig.contact.email}`} className="font-semibold text-[#1D5B9B] hover:underline">
            {siteConfig.contact.email}
          </a>{' '}
          (with the right to complain to the Data Protection Board of India if unresolved).{' '}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-legal', { detail: 'privacy' }))}
            className="font-bold text-[#1D5B9B] hover:underline cursor-pointer"
          >
            View Privacy Policy
          </button>
        </p>

        <label htmlFor="hc-dpdp-consent" className="flex items-start gap-2.5 min-h-[44px] py-1 cursor-pointer select-none">
          <input
            id="hc-dpdp-consent"
            type="checkbox"
            checked={dpdpConsent}
            onChange={(e) => {
              setDpdpConsent(e.target.checked);
              setErrorMsg('');
            }}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#1D5B9B] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
          />
          <span className="leading-[1.45] text-slate-800">
            I consent to Sawariya Diagnostic Lab processing these details for sample collection and diagnostic reporting. *
          </span>
        </label>

        {isMinorPatient && (
          <label htmlFor="hc-minor-consent" className="flex items-start gap-2.5 min-h-[44px] py-1 cursor-pointer select-none rounded-lg bg-amber-50/70 px-2.5">
            <input
              id="hc-minor-consent"
              type="checkbox"
              checked={guardianConsent}
              onChange={(e) => {
                setGuardianConsent(e.target.checked);
                setErrorMsg('');
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-400 text-[#1D5B9B] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            />
            <span className="leading-[1.45] text-amber-950 font-medium">
              Guardian Confirmation (Under 18): I confirm that I am the parent or legal guardian giving verifiable consent for minor testing. *
            </span>
          </label>
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-semibold text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-2.5">
          {errorMsg}
        </p>
      )}

      <p className="text-xs font-semibold text-emerald-700 bg-emerald-50/80 border-0 rounded-xl px-3 py-2 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <span>Pay after collection (Cash / UPI) — zero advance fee required</span>
      </p>

      <Button
        type="submit"
        disabled={busy || Boolean(CRM_BOOK_BASE && TURNSTILE_SITE_KEY && !turnstileToken)}
        className="action-button btn-primary squircle-btn apple-pressable w-full min-h-12 h-auto text-sm font-bold rounded-xl active:scale-[0.96] scroll-mb-28"
      >
        {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
        <span>
          {busy
            ? 'Submitting to Lab...'
            : CRM_BOOK_BASE
              ? 'Send Booking to Lab Software'
              : 'Send Request via WhatsApp'}
        </span>
      </Button>

      <p className="text-xs text-center text-slate-600 leading-[1.6]">
        {CRM_BOOK_BASE
          ? 'Sent directly to Sawariya Diagnostic Lab reception. Slot confirmation follows by phone/WhatsApp.'
          : 'Static copy: request opens WhatsApp to the lab desk. Final slot confirmation follows by phone/WhatsApp.'}
      </p>
    </form>
  );
}
