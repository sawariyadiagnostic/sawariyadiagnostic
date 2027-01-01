import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Droplets,
  HelpCircle,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  Plus,
  Sparkles,
  Syringe,
} from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { LOCATION_PAGES, getOutstationMinimumSummary } from '@/data/locationPages';
import { PANEL_PAGES_BY_SLUG, type PanelPageSpec } from '@/data/panelPages';
import { CENTRAL_LAB_HUB } from '@/data/serviceCoverage';
import { useRequisition } from '@/components/requisition/requisition-store';
import { formatInr } from '@/lib/utils';

export function PanelLandingPage({ spec }: { spec: PanelPageSpec }) {
  const { panel, constituentTests, constituentStandaloneSum, savingsInr, relatedSlugs } = spec;
  const { isPanelSelected, togglePanel, setOpen, selectedTests, selectedPanels } = useRequisition();
  const isAdded = isPanelSelected(panel.id);
  const totalSelected = selectedTests.length + selectedPanels.length;

  const relatedPages = relatedSlugs
    .map((slug) => PANEL_PAGES_BY_SLUG.get(slug))
    .filter((item): item is PanelPageSpec => Boolean(item));

  const whatsappUrl = whatsappHref(
    `Hello Sawariya Diagnostic Lab, I have a question about ${panel.name} (${formatInr(panel.transparentPrice)}) or home sample collection.`,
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
                All Panels &amp; 75 Tests
              </a>
              <a href="./service-areas.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                185+ Service Areas
              </a>
              <a href="./preparation-guide.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                Preparation Guide
              </a>
              <a href="./faq.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                FAQs
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {totalSelected > 0 && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-700 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100 tabular-nums cursor-pointer transition-colors"
              >
                <span>Review ({totalSelected})</span>
              </button>
            )}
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

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-10">
        {/* Panel Overview Hero */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-0 bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D5B9B]">
              <span className={`w-2 h-2 rounded-full ${panel.tubeColorClass}`} aria-hidden="true" />
              <span>{panel.department} • Clinical Panel</span>
            </span>
            <span className="inline-flex items-center rounded-full border-0 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {panel.hindiName}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div className="space-y-2 max-w-3xl">
              <h1 className="text-[clamp(1.65rem,1.2rem+2vw,2.5rem)] font-black text-slate-900 tracking-[-0.025em] leading-[1.08]">
                {panel.name}{panel.shortCode ? ` (${panel.shortCode})` : ''}
              </h1>
              {panel.subtitle && (
                <p className="text-sm sm:text-base font-medium text-slate-600 leading-[1.6]">
                  {panel.subtitle} — processed in-house at our 24×7 central laboratory opposite R.S. Sangwan Hospital, Charkhi Dadri, with home collection across 13 corridors.
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-4 sm:p-5 shrink-0 min-w-[230px] space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Published Rate</span>
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                  {formatInr(panel.transparentPrice)}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  aria-pressed={isAdded}
                  onClick={() => togglePanel(panel.id)}
                  className={`min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                    isAdded
                      ? 'border border-emerald-700 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80'
                      : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-xs'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Panel Added to Request</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Add Panel to Booking</span>
                    </>
                  )}
                </button>
                {isAdded && (
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="min-h-11 w-full inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#1D5B9B] cursor-pointer transition-colors"
                  >
                    Open Booking Request →
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3.5 text-xs sm:text-sm">
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Fasting &amp; Turnaround</span>
              </div>
              <p className="text-slate-700 font-semibold tabular-nums">
                {panel.fastingHours > 0 ? `${panel.fastingHours} hrs fasting` : 'Non-fasting'} • {panel.turnaroundEstimate}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Syringe className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Sample &amp; Tube</span>
              </div>
              <p className="text-slate-700 font-semibold">{panel.vacutainerTube} ({panel.prickCount} prick)</p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Parameters Covered</span>
              </div>
              <p className="text-slate-700 font-semibold tabular-nums">
                {panel.parameters.length} parameters • OTP online PDF report
              </p>
            </div>
          </div>
        </section>

        {/* Doctor Q&A & Pre-Test Safety Advice */}
        <section aria-labelledby="clinical-advice-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#1D5B9B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 id="clinical-advice-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                {panel.doctorQuestion}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6]">{panel.doctorAnswer}</p>
            </div>
          </div>

          <div className="rounded-xl bg-blue-50/70 p-4 text-xs sm:text-sm text-slate-800 leading-[1.6] flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#1D5B9B] shrink-0 mt-0.5" aria-hidden="true" />
            <p>{panel.clinicalPearl}</p>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50/80 p-3.5 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Water Intake</span>
              </div>
              <p className="text-slate-600 leading-[1.6]">{panel.fastingNote}</p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-3.5 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Coffee className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>{panel.chaiAllowed ? 'Morning Chai: Allowed' : 'Morning Chai / Milk: Hold Until After Draw'}</span>
              </div>
              <p className="text-slate-600 leading-[1.6]">
                {panel.chaiAllowed
                  ? 'Routine tea or light breakfast does not interfere unless ordered alongside a fasting glucose test.'
                  : 'Drink plain water before collection and have morning tea or coffee immediately after the sample is drawn.'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-3.5 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Routine Medications</span>
              </div>
              <p className="text-slate-600 leading-[1.6]">
                Never stop or change routine diabetes, insulin, blood pressure, or thyroid medicine without checking with your prescribing doctor.
              </p>
            </div>
          </div>
        </section>

        {/* Measured Analytes & Basic-Unit Constituent Tests */}
        <section aria-labelledby="parameters-units-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-6">
          <div>
            <h2 id="parameters-units-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
              Included Parameters &amp; Individual Basic-Unit Tests ({panel.parameters.length} Parameters)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
              Individual tests from our published catalog act as basic units inside this panel. If you add overlapping individual tests first and then select {panel.name}, our request tray automatically replaces them at the panel tariff to prevent double billing.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-2">
              <h3 className="font-bold text-slate-900">Measured Analytes</h3>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 leading-[1.6]">
                {panel.measuredAnalytes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-2">
              <h3 className="font-bold text-slate-900">
                {panel.calculatedRatios.length > 0 ? 'Calculated Clinical Ratios & Indices' : 'Included Diagnostic Scope'}
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 leading-[1.6]">
                {(panel.calculatedRatios.length > 0 ? panel.calculatedRatios : panel.parameters).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {constituentTests.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Individual Catalog Tests Consolidated Inside {panel.name}
                </h3>
                {savingsInr > 0 && (
                  <span className="inline-flex items-center rounded-full border-0 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 tabular-nums">
                    Standalone sum {formatInr(constituentStandaloneSum)} → Panel {formatInr(panel.transparentPrice)} (Save {formatInr(savingsInr)})
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {constituentTests.map((test) => (
                  <a
                    key={test.id}
                    href={`./#/test/${test.id}`}
                    className="min-h-11 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors"
                  >
                    <span className="font-bold text-slate-900 truncate">{test.name}</span>
                    <span className="font-extrabold text-[#1D5B9B] shrink-0 tabular-nums">{formatInr(test.price)}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Embedded Service Locations Section */}
        <section aria-labelledby="panel-locations-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="panel-locations-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                Home Blood Collection for {panel.name} Across 13 Corridors &amp; 185+ Locations
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
                Home sample collection runs daily {CENTRAL_LAB_HUB.homeCollectionHours}. Select your town or tehsil corridor to check morning route windows and order minimums.
              </p>
            </div>
            <a
              href="./service-areas.html"
              className="min-h-11 inline-flex items-center px-3 py-2 text-xs sm:text-sm font-bold text-[#1D5B9B] hover:underline"
            >
              Search all 185+ villages →
            </a>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {LOCATION_PAGES.map((loc) => (
              <a
                key={loc.slug}
                href={`./${loc.slug}.html`}
                className="min-h-11 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 p-3.5 space-y-1 transition-colors block"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs sm:text-sm text-slate-900 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                    <span>{loc.name}</span>
                  </span>
                  <span className="text-[11px] font-bold text-[#1D5B9B] shrink-0">{loc.state}</span>
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  {loc.routeWindow} • {getOutstationMinimumSummary(loc)}
                </p>
              </a>
            ))}
          </div>
        </section>

        {/* Related Panels */}
        {relatedPages.length > 0 && (
          <section aria-labelledby="related-panels-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
            <h2 id="related-panels-heading" className="text-base sm:text-lg font-black text-slate-900 tracking-[-0.02em]">
              Related Clinical Panels &amp; Catalog
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
              {relatedPages.map((other) => (
                <a
                  key={other.slug}
                  href={`./${other.slug}.html`}
                  className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 p-3.5 flex flex-col justify-between gap-1.5 transition-colors"
                >
                  <span className="font-bold text-slate-900">{other.panel.name}</span>
                  <span className="text-xs font-extrabold text-[#1D5B9B] tabular-nums">
                    {formatInr(other.panel.transparentPrice)} • {other.panel.parameters.length} parameters
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Booking CTA */}
        <section className="rounded-2xl bg-[#0A1128] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-black tracking-[-0.02em] leading-tight text-white">
              Book {panel.name} ({formatInr(panel.transparentPrice)})
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-[1.6]">
              Book directly into our lab reception software with payment after sample collection (Cash or UPI), or ask our lab desk about fasting timing and home collection routes.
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
                <span>Ask Query on WhatsApp</span>
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-600">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            {siteConfig.name} • {CENTRAL_LAB_HUB.address}
          </p>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <a href="./" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Home
            </a>
            <a href="./#tests" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Tests &amp; Panels
            </a>
            <a href="./service-areas.html" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Service Areas
            </a>
            <a href="./preparation-guide.html" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Preparation Guide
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

export default PanelLandingPage;
