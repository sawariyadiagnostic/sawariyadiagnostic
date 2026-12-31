import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { clinicalPanels } from '@/data/clinicalPanelManifest';
import { medicalTests } from '@/data/publishedCatalog';
import {
  getOutstationMinimumSummary,
  LOCATION_PAGES_BY_SLUG,
  type LocationPageSpec,
} from '@/data/locationPages';
import { BRANCH_EXPANSION_NOTICE, CENTRAL_LAB_HUB } from '@/data/serviceCoverage';
import { formatInr } from '@/lib/utils';

const FEATURED_TESTS = medicalTests.filter((test) => test.popular).slice(0, 8);

export function LocationLandingPage({ spec }: { spec: LocationPageSpec }) {
  const whatsappUrl = whatsappHref(
    `Hello Sawariya Diagnostic Lab, I would like to book or confirm home blood collection in ${spec.name}.`,
  );
  const nearbyPages = spec.nearbySlugs
    .map((slug) => LOCATION_PAGES_BY_SLUG.get(slug))
    .filter((item): item is LocationPageSpec => Boolean(item));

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
              <a href="./service-areas.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                All 185+ Areas
              </a>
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
        {/* Location Hero */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border-0 bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D5B9B]">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{spec.corridorLabel} • {spec.state}</span>
          </div>

          <h1 className="text-[clamp(1.65rem,1.2rem+2vw,2.5rem)] font-black text-slate-900 tracking-[-0.025em] leading-[1.08]">
            Blood Tests &amp; Home Sample Collection in {spec.name}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-[1.6] max-w-3xl">
            {spec.intro}
          </p>

          <div className="grid sm:grid-cols-3 gap-3.5 text-xs sm:text-sm">
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Collection Window</span>
              </div>
              <p className="text-slate-700 font-semibold tabular-nums">{spec.routeWindow}</p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Order Minimum</span>
              </div>
              <p className="text-slate-700 font-semibold tabular-nums">{getOutstationMinimumSummary(spec)}</p>
            </div>
            <div className="rounded-xl bg-slate-50/80 p-4 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Digital Report Delivery</span>
              </div>
              <p className="text-slate-700 font-semibold tabular-nums">OTP online download in 2–12 hrs</p>
            </div>
          </div>

          {spec.highlights.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
              <span className="font-bold text-slate-600 mr-1">Key Areas Covered:</span>
              {spec.highlights.map((place) => (
                <span key={place} className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-medium border-0">
                  {place}
                </span>
              ))}
            </div>
          )}

          {spec.branchInPreparation && (
            <div
              role="note"
              data-branch-expansion-notice="true"
              className="rounded-xl bg-amber-50/90 border border-amber-200/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950 leading-[1.6]"
            >
              <Building2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong>{BRANCH_EXPANSION_NOTICE.title}:</strong> {BRANCH_EXPANSION_NOTICE.note}
              </p>
            </div>
          )}
        </section>

        {/* Core Clinical Panels & Transparent Prices in This Location */}
        <section aria-labelledby="local-panels-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="local-panels-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                Diagnostic Panels &amp; Tests Available in {spec.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
                Published in-house lab rates for doorstep collection in {spec.name} — pay after sample collection via Cash or UPI.
              </p>
            </div>
            <a
              href="./#tests"
              className="min-h-11 inline-flex items-center px-3 py-2 text-xs sm:text-sm font-bold text-[#1D5B9B] hover:underline"
            >
              View all {medicalTests.length} individual tests →
            </a>
          </div>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 pr-4">Test / Clinical Panel</th>
                  <th className="py-3 px-3">Parameters</th>
                  <th className="py-3 px-3">Fasting</th>
                  <th className="py-3 px-3">Report Window</th>
                  <th className="py-3 pl-3 text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {clinicalPanels.map((panel) => (
                  <tr key={panel.id} className="align-top hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pr-4 font-bold text-slate-900">
                      <a href={`./${panel.id}.html`} className="hover:text-[#1D5B9B] hover:underline">
                        {panel.name} ({panel.shortCode})
                      </a>
                      <div className="text-xs font-medium text-slate-600 mt-0.5">{panel.hindiName}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums text-slate-700">
                      {panel.parameters.length} parameters
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums text-slate-700">
                      {panel.fastingHours > 0 ? `${panel.fastingHours} hrs` : 'Not required'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-slate-700">
                      {panel.turnaroundEstimate}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatInr(panel.transparentPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">
              Popular Individual Tests Available in {spec.name}
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {FEATURED_TESTS.map((test) => (
                <a
                  key={test.id}
                  href={`./#/test/${test.id}`}
                  className="min-h-11 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-blue-50/50 hover:border-blue-300 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors"
                >
                  <span className="font-bold text-slate-900 truncate">{test.name}</span>
                  <span className="font-extrabold text-[#1D5B9B] shrink-0 tabular-nums">{formatInr(test.price)}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Full Corridor Villages & Route Table */}
        {spec.villages.length > 0 && (
          <section aria-labelledby="local-villages-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
            <div>
              <h2 id="local-villages-heading" className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight">
                Towns &amp; Villages Served in {spec.name} ({spec.villages.length} Listed)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-[1.6]">
                Morning doorstep phlebotomy routes connected to {CENTRAL_LAB_HUB.name}, Charkhi Dadri.
              </p>
            </div>

            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 pr-4">Town / Village</th>
                    <th className="py-3 px-3">Distance from Dadri Hub</th>
                    <th className="py-3 px-3">Collection Window</th>
                    <th className="py-3 pl-3 text-right">Order Policy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {spec.villages.map((loc) => (
                    <tr key={`${loc.corridor}-${loc.name}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 pr-4 font-semibold text-slate-900">
                        {loc.name}
                        {loc.isTown && (
                          <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#1D5B9B]">
                            Town Hub
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-slate-700">{loc.distance}</td>
                      <td className="py-2.5 px-3 tabular-nums text-slate-700">{loc.routeTiming}</td>
                      <td className="py-2.5 pl-3 text-right tabular-nums font-medium text-slate-700">
                        {loc.minOrderInr > 0 ? `₹${loc.minOrderInr.toLocaleString('en-IN')}+ extended` : 'No minimum'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Nearby Corridors Cross-Linking */}
        {nearbyPages.length > 0 && (
          <section aria-labelledby="nearby-corridors-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
            <h2 id="nearby-corridors-heading" className="text-base sm:text-lg font-black text-slate-900 tracking-[-0.02em]">
              Nearby Service Corridors &amp; Guides
            </h2>
            <div className="flex flex-wrap gap-2.5 text-xs sm:text-sm">
              {nearbyPages.map((nearby) => (
                <a
                  key={nearby.slug}
                  href={`./${nearby.slug}.html`}
                  className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 font-bold text-[#1D5B9B] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{nearby.name}</span>
                </a>
              ))}
              <a
                href="./service-areas.html"
                className="min-h-11 inline-flex items-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-800 transition-colors"
              >
                Search All 185+ Locations →
              </a>
              <a
                href="./preparation-guide.html"
                className="min-h-11 inline-flex items-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-800 transition-colors"
              >
                Fasting &amp; Medication Guide →
              </a>
            </div>
          </section>
        )}

        {/* Booking CTA */}
        <section className="rounded-2xl bg-[#0A1128] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-black tracking-[-0.02em] leading-tight text-white">
              Schedule Home Blood Collection in {spec.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-[1.6]">
              Book directly into our lab reception software with no advance fee, or message our desk to confirm a morning collection slot in {spec.name}.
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
                <span>Confirm Slot on WhatsApp</span>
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

export default LocationLandingPage;
