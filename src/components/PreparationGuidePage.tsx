import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  MessageCircle,
  Phone,
  Pill,
  ShieldCheck,
  Sparkles,
  Syringe,
} from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { clinicalPanels } from '@/data/clinicalPanelManifest';
import {
  OPD_WORKFLOW_STEPS,
  PREPARATION_DISCLAIMER,
  PREPARATION_RULES,
  type PreparationRule,
} from '@/data/preparationGuide';
import { formatInr } from '@/lib/utils';

const RULE_ICONS = {
  'plain-water': CheckCircle2,
  'chai-coffee-milk': Coffee,
  'diabetes-insulin': Syringe,
  'bp-thyroid-regular-meds': Pill,
} as const;

const RULE_STYLES: Record<PreparationRule['tone'], { iconWrap: string; badge: string }> = {
  emerald: {
    iconWrap: 'bg-emerald-50 text-emerald-700',
    badge: 'bg-emerald-50 text-emerald-800',
  },
  crimson: {
    iconWrap: 'bg-rose-50 text-[#B91C1C]',
    badge: 'bg-rose-50 text-[#B91C1C]',
  },
  amber: {
    iconWrap: 'bg-amber-50 text-amber-800',
    badge: 'bg-amber-50 text-amber-900',
  },
  blue: {
    iconWrap: 'bg-blue-50 text-[#1D5B9B]',
    badge: 'bg-blue-50 text-[#1D5B9B]',
  },
};

const TIMELINE_DOT_STYLES = {
  blue: { dot: 'bg-[#1D5B9B]', text: 'text-[#1D5B9B]' },
  amber: { dot: 'bg-amber-600', text: 'text-amber-800' },
  emerald: { dot: 'bg-emerald-600', text: 'text-emerald-800' },
} as const;

export function PreparationGuidePage() {
  const whatsappUrl = whatsappHref(
    'Hello Sawariya Diagnostic Lab, I would like to ask about fasting preparation or book a morning home blood collection slot.',
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-slate-900 flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="./"
              className="inline-flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/80 text-xs sm:text-sm font-bold text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>Lab Home</span>
            </a>
            <nav aria-label="Secondary pages" className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-600">
              <a href="./#tests" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                Tests &amp; Prices
              </a>
              <a href="./service-areas.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                Service Areas
              </a>
              <a href="./faq.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                FAQs
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={telHref(siteConfig.contact.phone)}
              className="inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#1D5B9B] hover:bg-blue-50/60 tabular-nums transition-colors"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{siteConfig.contact.phone}</span>
              <span className="sm:hidden">Call Lab</span>
            </a>
            <a
              href="./#home-collection"
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Book Home Visit</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10 sm:space-y-12">
        {/* Page Header */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border-0 bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D5B9B]">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pre-Analytical Patient Guide • Charkhi Dadri</span>
          </div>
          <h1 className="text-[clamp(1.65rem,1.2rem+2vw,2.5rem)] font-black text-slate-900 tracking-[-0.025em] leading-[1.08]">
            Fasting, Morning Chai &amp; Medication Preparation Guide
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-[1.6] max-w-3xl">
            Clear morning preparation helps prevent sample interference and repeat needle pricks. Review water, tea/chai, medication safety, test-by-test fasting windows, and our same-day OPD report timeline below.
          </p>

          <div
            role="note"
            className="rounded-xl bg-amber-50/90 border border-amber-200/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950 leading-[1.6]"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Medical Safety Notice:</strong> {PREPARATION_DISCLAIMER}
            </p>
          </div>
        </section>

        {/* Core Preparation Rules & OPD Workflow */}
        <section aria-labelledby="prep-rules-heading" className="grid lg:grid-cols-12 gap-6 sm:gap-8">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
            <div>
              <h2 id="prep-rules-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                Water, Chai &amp; Routine Medicines Before Collection
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
                Always follow your prescribing physician&apos;s instructions on daily medication timing.
              </p>
            </div>

            <ul className="divide-y divide-slate-100">
              {PREPARATION_RULES.map((rule) => {
                const Icon = RULE_ICONS[rule.id as keyof typeof RULE_ICONS] || ShieldCheck;
                const styles = RULE_STYLES[rule.tone];
                return (
                  <li key={rule.id} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3">
                    <span className={`p-2 rounded-xl shrink-0 mt-0.5 ${styles.iconWrap}`}>
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{rule.title}</h3>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border-0 ${styles.badge}`}>
                          {rule.statusLabel}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-[1.6]">{rule.summary}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Same-Day OPD Timeline */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-start gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D5B9B] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                    Same-Day Evening OPD Workflow
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
                    Predictable collection and OTP-verified digital delivery for evening clinic follow-ups.
                  </p>
                </div>
              </div>

              <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {OPD_WORKFLOW_STEPS.map((step) => {
                  const style = TIMELINE_DOT_STYLES[step.accent];
                  return (
                    <div key={step.timeLabel} className="relative">
                      <div className={`absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full ${style.dot} ring-4 ring-white`} />
                      <div className={`text-xs font-extrabold tabular-nums ${style.text}`}>
                        {step.timeLabel} • {step.title}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">{step.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/80 p-3.5 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#1D5B9B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>One morning doorstep draw consolidates ordered tests into single-use vacuum tubes.</span>
            </div>
          </div>
        </section>

        {/* Panel-by-Panel Fasting Schedule Table */}
        <section aria-labelledby="panel-fasting-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="panel-fasting-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                Fasting Requirements Across Our 12 Core Panels
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
                Check fasting windows and published panel rates before booking an early morning slot.
              </p>
            </div>
            <a
              href="./#tests"
              className="min-h-11 inline-flex items-center px-3 py-2 text-xs sm:text-sm font-bold text-[#1D5B9B] hover:underline"
            >
              Browse all individual tests →
            </a>
          </div>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 pr-4">Clinical Panel</th>
                  <th className="py-3 px-3">Fasting</th>
                  <th className="py-3 px-3">Morning Chai Before Draw</th>
                  <th className="py-3 px-3">Preparation Note</th>
                  <th className="py-3 pl-3 text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {clinicalPanels.map((panel) => (
                  <tr key={panel.id} className="align-top hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pr-4 font-bold text-slate-900">
                      <a href={`./#/test/${panel.id}`} className="hover:text-[#1D5B9B] hover:underline">
                        {panel.name}
                      </a>
                      <div className="text-xs font-medium text-slate-600 mt-0.5">{panel.shortCode}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums font-semibold text-slate-900">
                      {panel.fastingHours > 0 ? `${panel.fastingHours} hrs` : 'Not required'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border-0 ${
                          panel.chaiAllowed ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-[#B91C1C]'
                        }`}
                      >
                        {panel.chaiAllowed ? 'Allowed' : 'Wait until after draw'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 leading-[1.55] max-w-md">{panel.fastingNote}</td>
                    <td className="py-3.5 pl-3 text-right font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatInr(panel.transparentPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="rounded-2xl bg-[#0A1128] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-black tracking-[-0.02em] leading-tight text-white">
              Need help deciding fasting or slot timing?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-[1.6]">
              Book a <span className="whitespace-nowrap tabular-nums">07:00 AM–07:00 PM</span> home visit or ask our Charkhi Dadri reception desk before your morning draw.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="./#home-collection"
              className="inline-flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Book Home Collection</span>
            </a>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Ask on WhatsApp</span>
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-600">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            {siteConfig.name} • 1st Floor, Opp. R.S. Sangwan Hospital, Loharu Road, Charkhi Dadri, Haryana 127306
          </p>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <a href="./" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Home
            </a>
            <a href="./service-areas.html" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Service Areas
            </a>
            <a href="./faq.html" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Patient FAQs
            </a>
            <a href={`mailto:${siteConfig.contact.email}`} className="min-h-11 inline-flex items-center text-slate-700 hover:underline">
              {siteConfig.contact.email}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PreparationGuidePage;
