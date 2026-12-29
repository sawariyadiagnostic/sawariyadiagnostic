'use client';

import { m } from 'framer-motion';
import { Activity, ArrowRight, ShieldCheck } from 'lucide-react';
import { publishedTests } from '@/data/publishedCatalog';
import { services } from '@/data/website-content';
import { dispatchCatalogSearch } from '@/lib/catalog-events';

export function Services() {
  const servicesList = services.list;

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

  return (
    <section id="services" className="relative py-14 sm:py-16 lg:py-20 bg-slate-50/60 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-blue-50/90 border-0 px-3.5 py-1 rounded-full">
            <Activity className="w-3.5 h-3.5 text-[#1D5B9B]" />
            <span className="text-xs font-bold text-[#1D5B9B] uppercase tracking-wider">Clinical Specialities</span>
          </div>
          
          <h2 className="text-[clamp(1.75rem,1.2rem+2.5vw,2.75rem)] font-black text-slate-900 tracking-[-0.02em] leading-tight">
            Lab Tests We Run Here
          </h2>
          
          <p className="text-sm sm:text-base text-slate-600 font-normal leading-[1.6]">
            Routine blood counts, thyroid, and hormone tests are run on our own machines opposite R.S. Sangwan Hospital.
          </p>
        </div>

        {/* Services Grid */}
        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto sm:overflow-visible pb-3.5 sm:pb-0 scrollbar-none snap-x snap-mandatory">
          {servicesList.map((service, index) => (
            <m.div
              key={service.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
              viewport={{ once: true, amount: 'some' }}
              onClick={() => navigateToTests(service.searchQuery)}
              className="w-[84vw] max-w-[330px] sm:w-auto sm:max-w-none min-w-0 snap-start shrink-0 sm:shrink p-5 cursor-pointer flex flex-col justify-between group rounded-2xl bg-white border border-slate-200/80 shadow-[0_8px_30px_rgb(15,23,42,0.05)] transition-all duration-300 hover:border-slate-300 hover:shadow-[0_10px_30px_rgb(15,23,42,0.08)] relative overflow-hidden"
            >
              <div className="min-w-0">
                {/* Header: Icon + Borderless Method Badge */}
                <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                  <div className="w-11 h-11 rounded-xl border-0 bg-blue-50 text-[#1D5B9B] flex items-center justify-center shrink-0 group-hover:bg-[#1D5B9B] group-hover:text-white transition-colors duration-200">
                    <service.icon className="w-5 h-5" />
                  </div>
                  {service.methodBadge && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border-0 bg-slate-100 text-slate-700 max-w-full">
                      <ShieldCheck className="w-3 h-3 text-[#1D5B9B] shrink-0" />
                      <span className="truncate">{service.methodBadge}</span>
                    </span>
                  )}
                </div>
                
                {/* Content */}
                <h3 className="font-bold text-base sm:text-lg text-slate-900 mb-1.5 group-hover:text-[#1D5B9B] transition-colors leading-snug">
                  {service.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] font-normal">
                  {service.description}
                </p>

                {/* Clickable Biomarker Tags */}
                {service.biomarkers && service.biomarkers.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-slate-100">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Key Biomarkers &amp; Tests:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {service.biomarkers.map((biomarker) => (
                        <button
                          key={biomarker}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigateToTests(biomarker);
                          }}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-50/70 border border-slate-200/80 text-slate-700 hover:bg-[#1D5B9B] hover:text-white hover:border-[#1D5B9B] transition-colors cursor-pointer squircle-btn apple-pressable active:scale-[0.96]"
                        >
                          {biomarker}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Action Hint */}
              <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                <span className="text-[11px] text-slate-600 font-medium">
                  In-House Testing
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateToTests(service.searchQuery);
                  }}
                  aria-label={`View tests for ${service.title}`}
                  className="min-h-[44px] flex items-center gap-1 text-[#1D5B9B] group-hover:text-blue-800 font-bold transition-transform group-hover:translate-x-0.5 text-xs cursor-pointer px-2.5 -mr-2.5 rounded-lg hover:bg-blue-50/70 squircle-btn apple-pressable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <span>View Tests</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                </button>
              </div>
            </m.div>
          ))}
        </div>

        {/* The Star CTA of the Services Section */}
        <div className="mt-8 sm:mt-10 text-center">
          <button
            type="button"
            onClick={() => navigateToTests('', 'tests')}
            className="action-button squircle-btn apple-pressable min-h-12 px-6 py-3 rounded-xl bg-[#1D5B9B] hover:bg-blue-800 text-white text-xs sm:text-sm font-bold active:scale-[0.96] shadow-sm inline-flex items-center gap-2 cursor-pointer transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Activity className="w-4 h-4 text-blue-100" />
            <span>Explore All {publishedTests.length} Individual Lab Tests</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

