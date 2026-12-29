import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TurnstileWidget } from './TurnstileWidget';
import {
  REPORT_FETCH_TIMEOUT_MS,
  REPORT_IDLE_LOCK_MS,
  REPORT_SESSION_CHANNEL,
  createTimeoutSignal,
  formatReportFetchError,
  isTimeoutError,
  maskMobileNumber,
  maskPatientName,
  formatRemainingTime,
  normalizeMobileInput,
} from '@/utils/reportSession';

const REPORT_PROXY_BASE = (import.meta.env.VITE_REPORT_PROXY_URL || '').replace(/\/$/, '');
const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

interface PatientReportItem {
  id: string;
  patientName: string;
  labName: string;
  reportDate: string;
  tests: string[];
  fileToken: string;
}

function formatReportDate(iso: string): { display: string; fileDate: string } {
  if (!iso) return { display: 'Recent report', fileDate: new Date().toISOString().slice(0, 10) };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { display: iso.slice(0, 10), fileDate: iso.slice(0, 10) };
  }
  const display = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
  const fileDate = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
  return { display, fileDate };
}

export function ReportDownloadModal({
  trigger,
  open,
  onOpenChange,
}: {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof open === 'boolean';
  const currentOpen = isControlled ? open : internalOpen;

  const [step, setStep] = useState<'mobile' | 'otp' | 'reports'>('mobile');
  const [mobile, setMobile] = useState('');
  const [patientFilter, setPatientFilter] = useState('');
  const [selectedFamilyPatient, setSelectedFamilyPatient] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [reports, setReports] = useState<PatientReportItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [resendSec, setResendSec] = useState(0);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [maskDetails, setMaskDetails] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;

  const whatsappUrl = whatsappHref('Hello Sawariya Diagnostic, I need help accessing a laboratory report.');
  const canShareFile = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (resendSec <= 0) return;
    const timer = window.setTimeout(() => setResendSec((sec) => Math.max(0, sec - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSec]);

  const resetSessionState = useCallback((options?: { broadcast?: boolean; statusMessage?: string }) => {
    setStep('mobile');
    setMobile('');
    setPatientFilter('');
    setSelectedFamilyPatient(null);
    setOtp('');
    setOtpToken('');
    setReports([]);
    setBusy(false);
    setDownloadingId(null);
    setErrorMsg('');
    setStatusMsg(options?.statusMessage ?? '');
    setResendSec(0);
    setSessionExpiresAt(null);
    setRemainingSec(0);
    setMaskDetails(false);
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
    if (options?.broadcast !== false) {
      try {
        channelRef.current?.postMessage({ type: 'lock' });
      } catch {
        // Ignore closed/unavailable BroadcastChannel
      }
    }
  }, []);

  useEffect(() => {
    if (!REPORT_PROXY_BASE || typeof BroadcastChannel === 'undefined') return;
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(REPORT_SESSION_CHANNEL);
      channelRef.current = channel;
      channel.onmessage = (event: MessageEvent<{ type?: unknown }>) => {
        if (event.data?.type !== 'lock') return;
        resetSessionState({
          broadcast: false,
          statusMessage:
            stepRef.current === 'mobile'
              ? ''
              : 'Session locked from another tab for your privacy.',
        });
      };
    } catch {
      return;
    }
    return () => {
      if (channelRef.current === channel) channelRef.current = null;
      channel?.close();
    };
  }, [resetSessionState]);

  useEffect(() => {
    if (step !== 'reports' || !sessionExpiresAt) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((sessionExpiresAt - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        resetSessionState({
          broadcast: true,
          statusMessage: 'Session locked for your privacy. Verify your mobile number again to view reports.',
        });
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [step, sessionExpiresAt, resetSessionState]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetSessionState();
    }
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const requestOtp = async (targetMobile: string) => {
    const clean = normalizeMobileInput(targetMobile);
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMsg('Please complete the verification check before sending an OTP.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    const timeout = createTimeoutSignal();
    try {
      const res = await fetch(`${REPORT_PROXY_BASE}/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile: clean,
          ...(TURNSTILE_SITE_KEY ? { turnstileToken } : {}),
        }),
        signal: timeout.signal,
      });
      const data = (await res.json().catch(() => ({}))) as {
        otpToken?: string;
        cooldownSec?: number;
        error?: string;
      };
      if (!res.ok || !data.otpToken) {
        throw new Error(data.error || 'Could not send OTP right now. Please contact the lab desk.');
      }
      setOtpToken(data.otpToken);
      setOtp('');
      setStep('otp');
      setResendSec(data.cooldownSec || 60);
      setStatusMsg(`4-digit OTP sent to ${maskMobileNumber(clean)}.`);
    } catch (err) {
      setErrorMsg(
        formatReportFetchError(
          err,
          'Report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.',
        ),
      );
    } finally {
      timeout.cleanup();
      if (TURNSTILE_SITE_KEY) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
      setBusy(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!REPORT_PROXY_BASE) return;
    await requestOtp(mobile);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!REPORT_PROXY_BASE || !otpToken) return;
    const cleanOtp = otp.replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(cleanOtp)) {
      setErrorMsg('Please enter the 4-digit OTP sent to your mobile (4–6 digits).');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    const verifyTimeout = createTimeoutSignal();
    let listTimeout: ReturnType<typeof createTimeoutSignal> | null = null;
    try {
      const verRes = await fetch(`${REPORT_PROXY_BASE}/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: cleanOtp, otpToken }),
        signal: verifyTimeout.signal,
      });
      verifyTimeout.cleanup();
      const verData = (await verRes.json().catch(() => ({}))) as {
        patientToken?: string;
        expiresInSec?: number;
        error?: string;
      };
      if (!verRes.ok || !verData.patientToken) {
        throw new Error(verData.error || 'Invalid OTP. Please check the code and try again.');
      }

      listTimeout = createTimeoutSignal();
      const cleanPatientFilter = patientFilter.trim();
      const listRes = await fetch(`${REPORT_PROXY_BASE}/reports/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientToken: verData.patientToken,
          ...(cleanPatientFilter ? { patientNameMatch: cleanPatientFilter } : {}),
        }),
        signal: listTimeout.signal,
      });
      const listData = (await listRes.json().catch(() => ({}))) as {
        reports?: PatientReportItem[];
        error?: string;
      };
      if (!listRes.ok) {
        throw new Error(listData.error || 'Could not load reports right now. Please contact the lab desk.');
      }

      const serverTtlMs =
        typeof verData.expiresInSec === 'number' && verData.expiresInSec > 0
          ? verData.expiresInSec * 1000
          : REPORT_IDLE_LOCK_MS;
      const lockMs = Math.min(serverTtlMs, REPORT_IDLE_LOCK_MS);
      const nextReports = Array.isArray(listData.reports) ? listData.reports : [];
      setSessionExpiresAt(Date.now() + lockMs);
      setRemainingSec(Math.ceil(lockMs / 1000));
      setMaskDetails(false);
      setSelectedFamilyPatient(null);
      setReports(nextReports);
      setOtp('');
      setOtpToken('');
      setStep('reports');
    } catch (err) {
      setErrorMsg(
        formatReportFetchError(
          err,
          'Unable to complete OTP check. Please contact our desk on WhatsApp or phone.',
        ),
      );
    } finally {
      verifyTimeout.cleanup();
      listTimeout?.cleanup();
      setBusy(false);
    }
  };

  const fetchPdfBlob = async (report: PatientReportItem): Promise<{ blob: Blob; filename: string }> => {
    const { fileDate } = formatReportDate(report.reportDate);
    const filename = `Sawariya-Report-${fileDate}.pdf`;
    const timeout = createTimeoutSignal();
    try {
      const res = await fetch(`${REPORT_PROXY_BASE}/reports/file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileToken: report.fileToken, filename }),
        signal: timeout.signal,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Unable to download PDF right now.');
      }
      const blob = await res.blob();
      return { blob, filename };
    } catch (err) {
      if (isTimeoutError(err)) {
        throw new Error('Download timed out. Please check your connection and try again.');
      }
      throw err;
    } finally {
      timeout.cleanup();
    }
  };

  const handleDownloadPdf = async (report: PatientReportItem) => {
    setDownloadingId(report.id);
    setErrorMsg('');
    try {
      const { blob, filename } = await fetchPdfBlob(report);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMsg('PDF downloaded. Check your Downloads folder or tap Share PDF.');
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) {
      setErrorMsg(formatReportFetchError(err, 'Unable to download PDF.'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSharePdf = async (report: PatientReportItem) => {
    if (!canShareFile) return;
    const confirmed =
      typeof window === 'undefined' ||
      window.confirm('This will send the PDF lab report to another app you choose. Continue?');
    if (!confirmed) return;

    setDownloadingId(report.id);
    setErrorMsg('');
    try {
      const { blob, filename } = await fetchPdfBlob(report);
      const file = new File([blob], filename, { type: 'application/pdf' });
      await navigator.share({
        title: `${report.patientName || 'Patient'} Lab Report`,
        files: [file],
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setErrorMsg(
          err.message.includes('timed out')
            ? err.message
            : 'Sharing is unavailable on this browser. Use Download PDF instead.',
        );
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <Dialog open={currentOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-[440px] max-h-[90dvh] overflow-y-auto p-0 bg-white/95 backdrop-blur-2xl ui-panel">
        <div className="bg-[#102A43] p-5 sm:p-6 text-white text-center">
          <FileDown className="w-8 h-8 mx-auto mb-2.5 text-blue-200" />
          <DialogTitle className="text-xl font-bold tracking-tight text-white">Report Assistance</DialogTitle>
          <DialogDescription className="text-blue-100/90 text-xs leading-relaxed max-w-xs mx-auto mt-1">
            {REPORT_PROXY_BASE
              ? 'Enter the mobile number registered at the lab to view reports via one-time password. Reports are never stored on this website.'
              : 'The public website does not store or display patient reports. Contact the lab through a verified channel for report assistance.'}
          </DialogDescription>
        </div>

        <div className="p-5 sm:p-6 space-y-3 min-w-0">
          {REPORT_PROXY_BASE && (
            <div className="space-y-3 pb-3 border-b border-slate-200 min-w-0">
              {step === 'mobile' && (
                <form onSubmit={handleRequestOtp} className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="report-mobile-input" className="block text-xs font-bold text-[#102A43]">
                      Registered 10-Digit Mobile Number
                    </label>
                    <div className="flex items-center rounded-[14px] border border-slate-300 bg-white focus-within:border-[#155E9A] focus-within:ring-2 focus-within:ring-[#155E9A]/20 overflow-hidden">
                      <span className="px-3 py-2.5 text-xs font-bold text-slate-600 bg-slate-50 border-r border-slate-200 select-none">
                        +91
                      </span>
                      <input
                        id="report-mobile-input"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="e.g. 9991941207"
                        className="w-full min-h-[44px] px-3 py-2 text-sm text-slate-900 bg-transparent tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="report-patient-filter" className="block text-xs font-bold text-[#102A43]">
                      Patient Name (Optional — for shared family numbers)
                    </label>
                    <input
                      id="report-patient-filter"
                      type="text"
                      maxLength={80}
                      value={patientFilter}
                      onChange={(e) => setPatientFilter(e.target.value)}
                      placeholder="Enter name if multiple patients share this number"
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20"
                    />
                  </div>
                  {TURNSTILE_SITE_KEY && (
                    <TurnstileWidget
                      siteKey={TURNSTILE_SITE_KEY}
                      action="otp_request"
                      resetKey={turnstileResetKey}
                      onToken={setTurnstileToken}
                      onExpired={() => setTurnstileToken('')}
                    />
                  )}
                  <Button
                    type="submit"
                    disabled={busy || Boolean(TURNSTILE_SITE_KEY && !turnstileToken)}
                    className="action-button w-full min-h-12 h-auto btn-primary squircle-btn apple-pressable rounded-[16px] font-bold text-sm active:scale-[0.96]"
                  >
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                    <span>{busy ? 'Sending OTP...' : 'Send Verification OTP'}</span>
                  </Button>
                  <p className="text-[11px] text-slate-600 leading-[1.5] text-center">
                    By requesting an OTP, you confirm you are the patient or authorized to access reports linked to this number.{' '}
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-legal', { detail: 'privacy' }))}
                      className="font-bold text-[#1D5B9B] hover:underline cursor-pointer"
                    >
                      View our Privacy Policy
                    </button>
                  </p>
                </form>
              )}

              {step === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="report-otp-input" className="block text-xs font-bold text-[#102A43]">
                      Enter 4-Digit OTP
                    </label>
                    <input
                      id="report-otp-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      aria-describedby="report-otp-hint"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="4-digit SMS code"
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-slate-300 text-sm text-slate-900 tracking-widest font-semibold tabular-nums focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
                      required
                    />
                    <p id="report-otp-hint" className="text-[11px] text-slate-500">
                      Usually 4 digits (accepts 4–6 digits if your SMS code is longer).
                    </p>
                  </div>
                  <Button
                    type="submit"
                    disabled={busy}
                    className="action-button w-full min-h-12 h-auto btn-primary squircle-btn apple-pressable rounded-[16px] font-bold text-sm active:scale-[0.96]"
                  >
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                    <span>{busy ? 'Checking OTP...' : 'Verify & View Reports'}</span>
                  </Button>
                  {TURNSTILE_SITE_KEY && resendSec === 0 && (
                    <TurnstileWidget
                      siteKey={TURNSTILE_SITE_KEY}
                      action="otp_request"
                      resetKey={turnstileResetKey}
                      onToken={setTurnstileToken}
                      onExpired={() => setTurnstileToken('')}
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('mobile');
                        setOtp('');
                        setErrorMsg('');
                        setTurnstileToken('');
                        setTurnstileResetKey((k) => k + 1);
                      }}
                      className="min-h-11 px-2 inline-flex items-center gap-1 rounded-[10px] font-semibold text-slate-600 hover:text-[#102A43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155E9A]/40 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Change number</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || resendSec > 0 || Boolean(TURNSTILE_SITE_KEY && !turnstileToken)}
                      onClick={() => requestOtp(mobile)}
                      className="min-h-11 px-2 rounded-[10px] font-bold text-[#1D5B9B] disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5B9B]/40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {resendSec > 0 ? `Resend in ${resendSec}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}

              {step === 'reports' && (
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                    <div className="inline-flex items-center gap-1.5 font-medium min-w-0">
                      <Clock className="w-3.5 h-3.5 shrink-0 text-[#155E9A]" />
                      <span className="truncate">
                        {mobile ? `${maskMobileNumber(mobile)} • ` : ''}
                        Auto-locks in <strong className="tabular-nums text-[#102A43]">{formatRemainingTime(remainingSec)}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-pressed={maskDetails}
                      onClick={() => setMaskDetails((prev) => !prev)}
                      className="inline-flex items-center gap-1 min-h-8 px-2 rounded-[8px] font-bold text-[#155E9A] hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155E9A]/40 cursor-pointer shrink-0"
                    >
                      {maskDetails ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{maskDetails ? 'Show details' : 'Hide details'}</span>
                    </button>
                  </div>

                  {(() => {
                    const distinctPatients = Array.from(
                      new Set(reports.map((r) => r.patientName.trim()).filter(Boolean)),
                    );
                    const needsFamilyChoice = distinctPatients.length > 1;
                    const visibleReports = needsFamilyChoice
                      ? selectedFamilyPatient
                        ? reports.filter((r) => r.patientName.trim() === selectedFamilyPatient)
                        : []
                      : reports;

                    if (reports.length === 0) {
                      return (
                        <div className="rounded-[16px] border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-slate-700 leading-relaxed">
                          <p className="font-bold text-[#102A43] mb-1">No report PDF unlocked yet</p>
                          <p>
                            {patientFilter.trim()
                              ? `No finalized reports matched "${patientFilter.trim()}" on this mobile number. Testing may still be in progress, or a payment balance may be pending at reception.`
                              : 'Testing may still be in progress (reports are ready within 12 hours), or a payment balance may be pending at the lab desk. Reach our team below for immediate assistance.'}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        {needsFamilyChoice && (
                          <div className="rounded-[16px] border border-blue-200 bg-blue-50/70 p-3.5 space-y-2 text-xs text-slate-800">
                            <p className="font-bold text-[#102A43]">
                              Shared family mobile detected — select the patient profile to unlock their reports:
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {distinctPatients.map((patientName) => {
                                const active = selectedFamilyPatient === patientName;
                                return (
                                  <button
                                    key={patientName}
                                    type="button"
                                    onClick={() => setSelectedFamilyPatient(active ? null : patientName)}
                                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-[#1D5B9B] text-white border-[#1D5B9B]'
                                        : 'bg-white text-slate-800 border-slate-300 hover:border-[#1D5B9B]'
                                    }`}
                                  >
                                    {maskDetails ? maskPatientName(patientName) : patientName}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {visibleReports.length > 0 && (
                          <ul className="space-y-2.5">
                            {visibleReports.map((report) => {
                              const { display } = formatReportDate(report.reportDate);
                              const isBusy = downloadingId === report.id;
                              const displayPatientName = maskDetails
                                ? maskPatientName(report.patientName || '')
                                : report.patientName || 'Patient Report';
                              return (
                                <li
                                  key={report.id}
                                  className="rounded-[16px] border border-slate-200 bg-slate-50/90 p-3.5 space-y-2.5 min-w-0"
                                >
                                  <div className="flex items-start justify-between gap-2 min-w-0">
                                    <div className="min-w-0">
                                      <p className="text-sm font-extrabold text-[#102A43] truncate">
                                        {displayPatientName}
                                      </p>
                                      <p className="text-[11px] font-medium text-slate-600 truncate">
                                        {report.labName} • {display}
                                      </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10.5px] font-bold text-[#155E9A]">
                                      {report.tests.length} {report.tests.length === 1 ? 'test' : 'tests'}
                                    </span>
                                  </div>

                                  {report.tests.length > 0 && (
                                    <p className="text-[11px] text-slate-600 leading-relaxed break-words">
                                      {maskDetails
                                        ? 'Test details hidden for privacy.'
                                        : `${report.tests.slice(0, 6).join(', ')}${report.tests.length > 6 ? ` +${report.tests.length - 6} more` : ''}`}
                                    </p>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                    <Button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleDownloadPdf(report)}
                                      className="action-button flex-1 min-h-11 h-auto btn-primary squircle-btn apple-pressable rounded-[12px] text-xs font-bold"
                                    >
                                      {isBusy ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
                                      <span>{isBusy ? 'Preparing PDF...' : 'Download PDF'}</span>
                                    </Button>
                                    {canShareFile && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        disabled={isBusy}
                                        onClick={() => handleSharePdf(report)}
                                        className="action-button min-h-11 h-auto btn-outline squircle-btn apple-pressable rounded-[12px] text-xs font-bold px-3"
                                      >
                                        <Share2 className="w-3.5 h-3.5 mr-1.5 text-[#155E9A]" />
                                        <span>Share PDF</span>
                                      </Button>
                                    )}
                                  </div>
                                  {canShareFile && (
                                    <p className="text-[10.5px] text-slate-500">
                                      Sharing sends a copy of the PDF outside this browser.
                                    </p>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => handleOpenChange(false)}
                    className="w-full min-h-11 rounded-[12px] border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155E9A]/40 transition-colors cursor-pointer"
                  >
                    Clear &amp; Close
                  </button>
                </div>
              )}

              {statusMsg && !errorMsg && (
                <p role="status" className="text-xs font-medium text-[#155E9A]">
                  {statusMsg}
                </p>
              )}
              {errorMsg && (
                <p role="alert" className="text-xs font-semibold text-[#C62828] bg-red-50 border border-red-200 rounded-[12px] p-2.5">
                  {errorMsg}
                </p>
              )}
            </div>
          )}

          <Button asChild className="action-button w-full min-h-12 h-auto btn-primary squircle-btn apple-pressable rounded-[16px] font-bold text-sm active:scale-[0.96]">
            <a href={telHref(siteConfig.contact.phone)}><Phone className="w-4 h-4 mr-2" />Call report desk</a>
          </Button>
          <Button asChild variant="outline" className="action-button btn-outline squircle-btn apple-pressable w-full min-h-12 h-auto rounded-[16px] font-bold text-sm active:scale-[0.96]">
            <a href={`mailto:${siteConfig.contact.email}`}><Mail className="w-4 h-4 mr-2 text-[#155E9A]" />Email the lab</a>
          </Button>
          <Button asChild variant="outline" className="action-button btn-outline squircle-btn apple-pressable w-full min-h-12 h-auto rounded-[16px] font-bold text-sm active:scale-[0.96]">
            <a href={whatsappUrl || telHref(siteConfig.contact.phone)} target={whatsappUrl ? '_blank' : undefined} rel={whatsappUrl ? 'noopener noreferrer' : undefined}>
              <MessageCircle className="w-4 h-4 mr-2 text-[#128C7E]" />Ask on WhatsApp
            </a>
          </Button>
          <p className="text-[11px] text-center text-slate-500 pt-1">Report availability and identity verification are handled by the lab team.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
