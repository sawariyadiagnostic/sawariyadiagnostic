import { ArrowLeft, Calendar, Clock, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import {
  BRANCH_EXPANSION_NOTICE,
  CATCHMENT_LOCATIONS,
  CENTRAL_LAB_HUB,
  OUTSTATION_COLLECTION_POLICY,
} from '@/data/serviceCoverage';
import { getOutstationMinimumSummary, LOCATION_PAGES } from '@/data/locationPages';
import { CoverageChecker } from './coverage/CoverageChecker';

export function ServiceAreasPage() {
  const whatsappUrl = whatsappHref(
    'Hello Sawariya Diagnostic Lab, I would like to confirm home blood collection coverage for my town or village.',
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
              <a href="./preparation-guide.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                Preparation Guide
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

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-10">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border-0 bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D5B9B]">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">Charkhi Dadri Hub &amp; {CATCHMENT_LOCATIONS.length}+ Listed Towns &amp; Villages</span>
          </div>
          <h1 className="text-[clamp(1.65rem,1.2rem+2vw,2.5rem)] font-black text-slate-900 tracking-[-0.025em] leading-[1.08]">
            Home Blood Sample Collection Coverage &amp; Corridors
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-[1.6] max-w-3xl">
            Search your village, town, or NCR sector below. Local home collection runs daily (<span className="whitespace-nowrap tabular-nums">{CENTRAL_LAB_HUB.homeCollectionHours}</span>) from our <span className="whitespace-nowrap tabular-nums">24×7</span> central lab opposite R.S. Sangwan Hospital, Charkhi Dadri.
          </p>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 text-xs sm:text-sm">
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Extended Home Collection (Orders ₹{OUTSTATION_COLLECTION_POLICY.minimumOrderInr.toLocaleString('en-IN')}+)</span>
              </div>
              <p className="text-slate-600 leading-[1.55]">{OUTSTATION_COLLECTION_POLICY.note}</p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Central In-House Hub &amp; Branch Status</span>
              </div>
              <p className="text-slate-600 leading-[1.55]">{BRANCH_EXPANSION_NOTICE.note}</p>
            </div>
          </div>
        </section>

        <section aria-label="Village and corridor search">
          <CoverageChecker variant="light" defaultExpanded={true} />
        </section>

        <section aria-labelledby="regional-pages-heading" className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
          <div className="space-y-1">
            <h2 id="regional-pages-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em]">
              Dedicated Blood Test &amp; Home Collection Guides by City &amp; Corridor
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-[1.6]">
              Open any regional service page to view local collection timings, published test panel prices, and complete feeder village routes.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {LOCATION_PAGES.map((locPage) => (
              <a
                key={locPage.slug}
                href={`./${locPage.slug}.html`}
                className="min-h-11 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 p-3.5 flex flex-col justify-between gap-1 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-[#1D5B9B] transition-colors">
                    {locPage.name}
                  </span>
                  <span className="text-xs font-bold text-[#1D5B9B] shrink-0">View →</span>
                </div>
                <span className="text-xs text-slate-600 tabular-nums">
                  {locPage.villages.length > 0
                    ? `${locPage.villages.length} listed locations • `
                    : `${locPage.state} corridor • `}
                  {getOutstationMinimumSummary(locPage)}
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-[#0A1128] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-black tracking-[-0.02em] leading-tight text-white">
              Don&apos;t see your locality or sector listed?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-[1.6]">
              Request a doorstep visit or confirm an extended route with our reception desk.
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
                <span>Confirm Route on WhatsApp</span>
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

export default ServiceAreasPage;
