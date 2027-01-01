import React, { useState } from 'react';
import { m } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { sectionRevealVariants, viewportOnceConfig } from '@/lib/motion';

export interface SymptomCategory {
  id: string;
  label: string;
  sublabel: string;
  queryKeyword: string;
}

const SYMPTOM_FILTERS: SymptomCategory[] = [
  { id: 'all', label: 'All Diagnostic Tests', sublabel: 'Complete Catalog', queryKeyword: '' },
  { id: 'cbc', label: 'Complete Blood Count (CBC)', sublabel: 'Hemoglobin, Platelets & TLC', queryKeyword: 'CBC' },
  { id: 'thyroid', label: 'Thyroid & Hormones', sublabel: 'TSH, FT3 & FT4 Profiles', queryKeyword: 'Thyroid' },
  { id: 'diabetes', label: 'Diabetes & Sugar', sublabel: 'HbA1c & Fasting Glucose', queryKeyword: 'Sugar' },
  { id: 'fever', label: 'Fever & Infection', sublabel: 'CBC, Dengue & Typhoid', queryKeyword: 'Fever' },
  { id: 'vitamins', label: 'Vitamins & Bone Health', sublabel: 'Vitamin D, B12 & Calcium', queryKeyword: 'Vitamin' },
  { id: 'heart-liver', label: 'Lipid, Liver & Kidney', sublabel: 'Cholesterol, LFT & KFT', queryKeyword: 'Lipid' },
];

interface Props {
  activeFilter?: string;
  onSelectFilter?: (keyword: string, id: string) => void;
}

export const SymptomFilterBar: React.FC<Props> = ({ activeFilter: propActiveFilter, onSelectFilter }) => {
  const [internalFilter, setInternalFilter] = useState('all');
  const currentFilter = propActiveFilter !== undefined ? propActiveFilter : internalFilter;

  const handleFilterClick = (keyword: string, id: string) => {
    setInternalFilter(id);
    if (onSelectFilter) {
      onSelectFilter(keyword, id);
    } else {
      window.dispatchEvent(new CustomEvent('sawariya:search', { detail: { query: keyword } }));
      const catalogEl = document.getElementById('tests');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <div id="symptom-filters" className="mx-auto max-w-6xl px-4 pt-6 pb-2">
      <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00686B] animate-pulse" />
            Filter by Symptom or Organ
          </h2>
          <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
            Tap a category to filter
          </span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {SYMPTOM_FILTERS.map((chip) => {
            const isActive = currentFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => handleFilterClick(chip.queryKeyword, chip.id)}
                className={`flex flex-col items-start shrink-0 rounded-[14px] px-3.5 py-2 text-left transition-all cursor-pointer squircle-btn apple-pressable active:scale-[0.96] ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0A1128] via-[#102A43] to-[#155E9A] text-white shadow-md border border-blue-400/40 scale-[1.02]'
                    : 'bg-slate-50 text-slate-700 border border-slate-200/90 hover:bg-white hover:border-[#155E9A]/60'
                }`}
                style={isActive ? { boxShadow: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.4), 0 4px 14px rgba(16, 42, 67, 0.25)' } : undefined}
              >
                <span className="text-xs font-bold">{chip.label}</span>
                <span className={`text-[11px] ${isActive ? 'text-cyan-200' : 'text-slate-500'}`}>
                  {chip.sublabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ClinicalTrustSection: React.FC<Props & { showFilters?: boolean }> = ({ showFilters = false, activeFilter, onSelectFilter }) => {
  return (
    <section id="about" aria-label="In-House Analyzer Standard" className="relative bg-white py-6 sm:py-8 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div id="trust" className="sr-only" />
        <h2 className="sr-only">In-House Analyzer Standard</h2>

        <m.div
          variants={sectionRevealVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnceConfig}
          className="rounded-2xl bg-slate-50/80 border-0 px-4 py-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="rounded-xl bg-blue-50 p-2 text-[#1D5B9B] border-0 shrink-0">
              <ShieldCheck className="h-5 w-5 text-[#1D5B9B]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">CLIA &amp; 5-Part Hematology</h3>
                <span className="inline-flex items-center rounded-full bg-blue-50 border-0 px-2.5 py-0.5 text-[11px] font-bold text-[#1D5B9B]">
                  Processed In-House
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-[1.5]">
                Chemiluminescence hormone immunoassays, biochemistry &amp; hematology with daily calibrations.
              </p>
            </div>
          </div>
        </m.div>

        {showFilters && (
          <div className="mt-5">
            <SymptomFilterBar activeFilter={activeFilter} onSelectFilter={onSelectFilter} />
          </div>
        )}
      </div>
    </section>
  );
};

