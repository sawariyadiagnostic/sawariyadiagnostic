'use client';

import { useRef, useState } from 'react';
import { m } from 'framer-motion';
import { Activity, ArrowRight, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { publishedTests } from '@/data/publishedCatalog';
import { services } from '@/data/website-content';
import { dispatchCatalogSearch } from '@/lib/catalog-events';

export function Services() {
  const servicesList = services.list;
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const navigateToTests = async (query = '', tab?: 'panels' | 'tests') => {
    let resolvedTab = tab;
    if (!resolvedTab) {
      if (query.trim()) {
        const { detectBestCatalogTab } = await import('@/lib/search-fuse');
        resolvedTab = detectBestCatalogTab(query);
      } else {
        resolvedTab = 'tests';
      }
    }
    dispatchCatalogSearch({ query, tab: resolvedTab });
    const catalogElement = document.getElementById('tests');
    if (catalogElement) {
      catalogElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || !track.firstElementChild) return;
    const card = track.firstElementChild as HTMLElement;
    const step = card.offsetWidth + 16;
    if (step <= 0) return;
    const next = Math.round(track.scrollLeft / step);
    const clamped = Math.max(0, Math.min(servicesList.length - 1, next));
    if (clamped !== activeIndex) setActiveIndex(clamped);
  };

  const scrollToCard = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(servicesList.length - 1, index));
    const target = track.children[clamped] as HTMLElement | undefined;
    if (!target) return;
    track.scrollTo({
      left: target.offsetLeft - track.offsetLeft,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    setActiveIndex(clamped);
  };

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="relative py-14 pb-24 sm:py-16 lg:py-20 bg-slate-50/60 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-blue-50/90 border-0 px-3.5 py-1 rounded-full">
            <Activity className="w-3.5 h-3.5 text-[#1D5B9B]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#1D5B9B] uppercase tracking-wider">
              Clinical Specialties
            </span>
          </div>

          <h2
            id="services-heading"
            className="text-[clamp(1.75rem,1.2rem+2.5vw,2.75rem)] font-black text-slate-900 tracking-[-0.02em] leading-tight"
          >
            Lab Tests We Run Here
          </h2>

          <p className="text-sm sm:text-base text-slate-600 font-normal leading-[1.6]">
            CBC, sugar, thyroid, kidney, liver, fever, and heart tests processed on our own analyzers at published rates.
          </p>
        </div>

        {/* Accessible Carousel Region (Mobile) / 2x4 Grid (Desktop) */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Clinical specialties"
        >
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto sm:overflow-visible pb-2 sm:pb-0 scrollbar-none snap-x snap-mandatory"
          >
            {servicesList.map((service, index) => (
              <m.article
                key={service.title}
                aria-label={`${service.title} (${index + 1} of ${servicesList.length})`}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.03, ease: [0.16, 1, 0.3, 1] }}
                viewport={{ once: true, amount: 'some' }}
                className="w-[84vw] max-w-[330px] sm:w-auto sm:max-w-none min-w-0 snap-start shrink-0 sm:shrink p-5 flex flex-col rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(15,23,42,0.05)] [@media(hover:hover)]:hover:border-slate-300 [@media(hover:hover)]:hover:shadow-[0_10px_30px_rgb(15,23,42,0.08)] transition-shadow duration-200"
              >
                {/* Header: Icon + Plain Turnaround Pill */}
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="w-10 h-10 rounded-xl border-0 bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <service.icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border-0 bg-slate-100 text-slate-700 tabular-nums whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
                    <span>{service.tatLabel}</span>
                  </span>
                </div>

                {/* Title & Plain Description */}
                <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-snug mb-1.5">
                  {service.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] font-normal">
                  {service.description}
                </p>

                {/* Equal 2x2 Borderless Key Test Buttons */}
                <div className="mt-4">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Key Tests
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {service.biomarkers.map((biomarker) => (
                      <button
                        key={biomarker}
                        type="button"
                        onClick={() => navigateToTests(biomarker)}
                        className="min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-50 border-0 text-xs font-semibold leading-tight text-slate-800 text-center flex items-center justify-center [@media(hover:hover)]:hover:bg-blue-50 [@media(hover:hover)]:hover:text-[#1D5B9B] active:scale-[0.97] active:bg-blue-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        {biomarker}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Aligned Card Action Link */}
                <div className="mt-auto pt-3 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => navigateToTests(service.searchQuery)}
                    aria-label={`View tests for ${service.title}`}
                    className="min-h-[44px] inline-flex items-center gap-1 text-[#1D5B9B] [@media(hover:hover)]:hover:text-blue-800 font-bold text-xs px-2.5 -mr-2.5 rounded-lg [@media(hover:hover)]:hover:bg-blue-50/70 active:scale-[0.97] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <span>View Tests</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </m.article>
            ))}
          </div>

          {/* Mobile Carousel Controls: Prev / Dots / Counter / Next */}
          <div className="mt-4 flex sm:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous specialty"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 disabled:opacity-40 active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {servicesList.map((service, index) => (
                  <span
                    key={service.title}
                    className={`h-2 rounded-full transition-all ${
                      index === activeIndex ? 'w-5 bg-[#1D5B9B]' : 'w-2 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span
                aria-live="polite"
                className="text-xs font-semibold text-slate-600 tabular-nums"
              >
                {activeIndex + 1} / {servicesList.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => scrollToCard(activeIndex + 1)}
              disabled={activeIndex === servicesList.length - 1}
              aria-label="Next specialty"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 disabled:opacity-40 active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Section Primary CTA */}
        <div className="mt-7 sm:mt-10 text-center">
          <button
            type="button"
            onClick={() => navigateToTests('', 'tests')}
            className="action-button squircle-btn apple-pressable min-h-12 px-6 py-3 rounded-xl bg-[#1D5B9B] [@media(hover:hover)]:hover:bg-blue-800 text-white text-xs sm:text-sm font-bold active:scale-[0.96] shadow-sm inline-flex items-center gap-2 cursor-pointer transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <span>Explore All {publishedTests.length} Individual Lab Tests</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
