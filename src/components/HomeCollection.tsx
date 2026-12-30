import { useState, useEffect, useMemo } from 'react';
import { m } from 'framer-motion';
import { ArrowRight, Calendar, CheckCircle2, ChevronDown, ChevronUp, ClipboardList, Clock, Coffee, Home, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { homeCollection } from '@/data/website-content';
import { Button } from './ui/button';
import { CoverageChecker } from './coverage/CoverageChecker';
import { useRequisition } from './requisition/requisition-store';
import { formatInr } from '@/lib/utils';
import { HomeVisitBookingCard } from './booking/HomeVisitBookingCard';

function isIstHomeCollectionOpen(now = new Date()): boolean {
  try {
    const parts = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(now);
    const hourValue = parts.find((part) => part.type === 'hour')?.value;
    const hour = hourValue ? Number(hourValue) % 24 : 12;
    return hour >= 7 && hour < 19;
  } catch {
    return true;
  }
}

export function HomeCollection() {
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [istHomeOpen, setIstHomeOpen] = useState(() => isIstHomeCollectionOpen());
  const { selectedPanels, selectedTests, isOpen: isDrawerOpen, setOpen: setDrawerOpen } = useRequisition();

  const selectedCount = selectedPanels.length + selectedTests.length;
  const selectedSubtotal = useMemo(
    () =>
      selectedPanels.reduce((sum, panel) => sum + panel.transparentPrice, 0) +
      selectedTests.reduce((sum, test) => sum + test.price, 0),
    [selectedPanels, selectedTests],
  );
  const selectedNamesPreview = useMemo(() => {
    const names = [...selectedPanels.map((p) => p.name), ...selectedTests.map((t) => t.name)];
    if (names.length <= 2) return names.join(', ');
    return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
  }, [selectedPanels, selectedTests]);

  useEffect(() => {
    const interval = setInterval(() => {
      setIstHomeOpen(isIstHomeCollectionOpen());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Auto-collapse inline booking panel when the requisition drawer opens so overlays never stack
  useEffect(() => {
    if (isDrawerOpen && showBookingForm) {
      setShowBookingForm(false);
    }
  }, [isDrawerOpen, showBookingForm]);

  // Open inline booking form automatically when triggered from Hero or mobile dock
  useEffect(() => {
    const handleOpenBooking = () => setShowBookingForm(true);
    window.addEventListener('sawariya:open-booking', handleOpenBooking);
    return () => window.removeEventListener('sawariya:open-booking', handleOpenBooking);
  }, []);

  const whatsappUrl = whatsappHref('Hello Sawariya Diagnostic, I would like to ask about home sample collection.');

  const benefits = [
    {
      icon: ShieldCheck,
      title: 'Single-Use Vacuum Tubes',
      description: 'Fresh sealed vacutainer supplies opened in your direct presence',
      iconStyle: 'bg-emerald-50 text-emerald-700 border-0',
    },
    {
      icon: CheckCircle2,
      title: 'Gentle Phlebotomy',
      description: 'Experienced collection care for seniors, children & delicate veins',
      iconStyle: 'bg-blue-50 text-[#1D5B9B] border-0',
    },
    {
      icon: Clock,
      title: 'Cold-Chain Sample Transit',
      description: 'Temperature-controlled transport directly to our central lab',
      iconStyle: 'bg-blue-50 text-[#1D5B9B] border-0',
    },
  ];

  return (
    <section id="home-collection" className="relative py-14 sm:py-16 lg:py-20 bg-white text-slate-900 overflow-x-clip border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <m.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true, amount: 'some' }}
            className="lg:col-span-7 space-y-5 sm:space-y-6"
          >
            <div className="inline-flex items-center gap-2 bg-blue-50 px-3.5 py-1 rounded-full border-0">
              <Home className="w-3.5 h-3.5 text-[#1D5B9B]" />
              <span className="text-xs font-bold text-[#1D5B9B]">Single-Prick Multi-Test Consolidation • Sealed Cold-Chain Transit</span>
            </div>

            <div className="space-y-2 sm:space-y-3">
              <h2 className="text-[clamp(1.75rem,1.2rem+2.5vw,2.75rem)] font-black text-slate-900 tracking-[-0.02em] leading-[1.12]">
                Comfortable Diagnostics.
                <br />
                <span className="text-[#1D5B9B]">
                  Directly At Your Home.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 max-w-xl font-normal leading-[1.6]">
                Schedule a gentle doorstep visit at your preferred morning or evening slot. All blood and biological specimens are collected using single-use vacuum tubes and transferred with temperature logs to our central laboratory.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {benefits.map((benefit) => (
                <div key={benefit.title} className="rounded-2xl p-4 space-y-2 bg-slate-50/80 border border-slate-200/70">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${benefit.iconStyle}`}>
                    <benefit.icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 leading-tight">{benefit.title}</h3>
                  <p className="text-xs text-slate-600 leading-[1.5] font-normal">{benefit.description}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              {homeCollection.features.map((area) => (
                <div key={area} className="flex items-center gap-1.5 bg-slate-100 border-0 px-3 py-1 rounded-full text-xs text-slate-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{area}</span>
                </div>
              ))}
            </div>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true, amount: 'some' }}
            className="lg:col-span-5"
          >
            <div className="bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.06)] text-slate-900 relative overflow-hidden rounded-2xl border border-slate-200/90">
              <div className="mb-5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Arrange a Home Visit</h3>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border-0 inline-flex items-center gap-1.5 tabular-nums ${
                      istHomeOpen
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-blue-50 text-[#1D5B9B]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        istHomeOpen ? 'bg-emerald-500 animate-pulse' : 'bg-[#1D5B9B]'
                      }`}
                    />
                    <span>
                      {istHomeOpen
                        ? 'Home Collection Open (07:00 AM–07:00 PM)'
                        : 'Lab Open 24×7 • Home Visits 07:00 AM–07:00 PM'}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-normal leading-[1.6]">
                  Direct coordination via phone or WhatsApp. Our collection team confirms your preferred morning or evening time slot immediately.
                </p>
              </div>

              {selectedCount > 0 && (
                <div className="mb-3 rounded-xl border-0 bg-slate-50/70 p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate tabular-nums">
                      {selectedCount} {selectedCount === 1 ? 'item' : 'items'} selected • {formatInr(selectedSubtotal)}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate">{selectedNamesPreview}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="min-h-11 px-3 rounded-xl bg-white border border-slate-200 text-[#1D5B9B] font-bold text-xs shrink-0 hover:bg-blue-50 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>Review</span>
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={() => setShowBookingForm((prev) => !prev)}
                  className="action-button btn-primary squircle-btn apple-pressable w-full min-h-12 h-auto text-sm font-bold rounded-xl active:scale-[0.96] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{showBookingForm ? 'Hide booking form' : 'Book home visit or lab slot'}</span>
                  {showBookingForm ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
                </Button>

                {showBookingForm && (
                  <div className="pt-1 animate-in fade-in">
                    <HomeVisitBookingCard onClose={() => setShowBookingForm(false)} />
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  <Button asChild variant="outline" className="action-button btn-outline squircle-btn apple-pressable min-h-12 h-auto rounded-xl text-xs font-bold active:scale-[0.96]">
                    <a href={telHref(siteConfig.contact.phone)}>
                      <Phone className="w-4 h-4 mr-2 text-[#1D5B9B]" />
                      Call lab desk
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="action-button btn-outline squircle-btn apple-pressable min-h-12 h-auto rounded-xl text-xs font-bold border-emerald-700/40 text-emerald-700 hover:bg-emerald-50 active:scale-[0.96]">
                    <a href={whatsappUrl || telHref(siteConfig.contact.phone)} target={whatsappUrl ? '_blank' : undefined} rel={whatsappUrl ? 'noopener noreferrer' : undefined}>
                      <MessageCircle className="w-4 h-4 mr-2 text-emerald-700" />
                      Ask on WhatsApp
                    </a>
                  </Button>
                </div>
              </div>

              <p className="text-[11px] text-center text-slate-600 pt-3 font-medium flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 inline shrink-0" />
                <span>Sealed Cold-Chain Transit • Morning fasting guidance provided with slot confirmation</span>
              </p>
            </div>
          </m.div>
        </div>

        {/* Compact Patient Preparation & Same-Day OPD Guide Card (full details hosted on dedicated static SEO page) */}
        <div className="mt-10 sm:mt-12 pt-8 border-t border-slate-100">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
            <div className="flex items-start gap-3.5 max-w-3xl">
              <span className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D5B9B] flex items-center justify-center shrink-0 mt-0.5">
                <Coffee className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                  Fasting, Morning Chai &amp; Medication Guide + Same-Day OPD Timeline
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-[1.6]">
                  See plain water vs. tea/chai rules, test-by-test fasting hours, and how <span className="whitespace-nowrap tabular-nums">7:00 AM</span> doorstep draws reach OTP download in <span className="whitespace-nowrap tabular-nums">2–12 hours</span>. Never adjust diabetes, insulin, BP, or thyroid medicines without consulting your prescribing doctor.
                </p>
              </div>
            </div>

            <a
              href="./preparation-guide.html"
              className="inline-flex items-center justify-center gap-2 min-h-11 px-4 sm:px-5 py-2.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 text-xs sm:text-sm font-bold text-[#1D5B9B] shrink-0 transition-colors"
            >
              <span>Read Preparation &amp; OPD Guide</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Compact, Collapsible Service Coverage Checker across Charkhi Dadri, NCR, Haryana, Delhi & Rajasthan */}
        <div id="service-coverage" className="mt-8 sm:mt-10 pt-8 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-[#1D5B9B]" aria-hidden="true" />
              <span>Doorstep Coverage Lookup</span>
            </span>
            <a
              href="./service-areas.html"
              className="inline-flex items-center gap-1 min-h-11 px-2 text-xs font-bold text-[#1D5B9B] hover:underline"
            >
              <span>Full 185+ Villages Directory</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
          <CoverageChecker variant="light" />
        </div>
      </div>
    </section>
  );
}
