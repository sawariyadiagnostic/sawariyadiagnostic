import { memo, useState } from 'react';
import { Check, ClipboardList, Home, Layers, Clock, Trash2 } from 'lucide-react';
import { Button } from './button';
import type { MedicalTest } from '@/data/publishedCatalog';
import { getPanelsForTest } from '@/data/clinicalPanelManifest';
import { useRequisition } from '../requisition/requisition-store';
import { TestDetailModal } from '../catalog/TestDetailModal';
import { formatInr } from '@/lib/utils';
import { getTestTurnaround, getTestParameterScope } from '@/utils/clinicalMetadata';

interface TestCardProps {
  test: MedicalTest;
  isSelected: boolean;
  onToggleRequest: (testId: string) => void;
  onViewDetails?: (test: MedicalTest) => void;
  className?: string;
}
interface DepartmentInfo {
  name: string;
  badgeClass: string;
}

function getDepartmentInfo(category = '', name = ''): DepartmentInfo {
  const combined = `${category} ${name}`.toLowerCase();
  const baseBadge = 'bg-slate-100 text-slate-700 border-slate-200/90';
  if (combined.includes('hemat') || combined.includes('cbc') || combined.includes('blood count') || combined.includes('esr') || combined.includes('platelet') || combined.includes('hemoglobin') || combined.includes('smear') || combined.includes('rbc') || combined.includes('wbc')) {
    return { name: 'Hematology', badgeClass: baseBadge };
  }
  if (combined.includes('thyroid') || combined.includes('vitamin') || combined.includes('hormone') || combined.includes('clia') || combined.includes('ferritin') || combined.includes('hcg') || combined.includes('psa') || combined.includes('prolactin') || combined.includes('fsh') || combined.includes('lh') || combined.includes('t3') || combined.includes('t4') || combined.includes('tsh') || combined.includes('b12') || combined.includes('d3')) {
    return { name: 'Endocrinology', badgeClass: baseBadge };
  }
  if (combined.includes('sugar') || combined.includes('glucose') || combined.includes('hba1c') || combined.includes('diabet')) {
    return { name: 'Diabetes Care', badgeClass: baseBadge };
  }
  if (combined.includes('lipid') || combined.includes('cholesterol') || combined.includes('triglyceride') || combined.includes('lft') || combined.includes('kft') || combined.includes('liver') || combined.includes('kidney') || combined.includes('creatinine') || combined.includes('uric') || combined.includes('bilirubin') || combined.includes('sgot') || combined.includes('sgpt') || combined.includes('protein') || combined.includes('albumin') || combined.includes('calcium') || combined.includes('amylase') || combined.includes('lipase') || combined.includes('iron') || combined.includes('urea') || combined.includes('egfr')) {
    return { name: 'Biochemistry', badgeClass: baseBadge };
  }
  if (combined.includes('fever') || combined.includes('dengue') || combined.includes('malaria') || combined.includes('typhoid') || combined.includes('urine') || combined.includes('stool') || combined.includes('widal') || combined.includes('culture') || combined.includes('hiv') || combined.includes('antibody') || combined.includes('crp') || combined.includes('rheumatoid') || combined.includes('ige')) {
    return { name: 'Microbiology', badgeClass: baseBadge };
  }
  return { name: 'Pathology', badgeClass: baseBadge };
}

function getVacutainerDot(category = '', name = ''): { colorClass: string; label: string } {
  const combined = `${category} ${name}`.toLowerCase();
  if (combined.includes('urine') || combined.includes('stool')) {
    return { colorClass: 'vacutainer-dot-container', label: 'Standard Container' };
  }
  if (combined.includes('cbc') || combined.includes('blood count') || combined.includes('esr') || combined.includes('platelet') || combined.includes('hba1c')) {
    return { colorClass: 'vacutainer-dot-edta', label: 'Lavender EDTA' };
  }
  if (combined.includes('sugar') || combined.includes('glucose')) {
    return { colorClass: 'vacutainer-dot-fluoride', label: 'Grey Fluoride' };
  }
  return { colorClass: 'vacutainer-dot-serum', label: 'Gold Serum' };
}

export const TestCard = memo(function TestCard({ test, isSelected, onToggleRequest, onViewDetails, className }: TestCardProps) {
  const [showDetail, setShowDetail] = useState(false);
  const { getCoveringPanel } = useRequisition();
  const coveringPanel = getCoveringPanel(test.id);

  const handleCardClick = () => {
    if (onViewDetails) {
      onViewDetails(test);
    } else {
      setShowDetail(true);
    }
  };

  const scope = getTestParameterScope(test);
  const turnaround = getTestTurnaround(test);

  const dept = getDepartmentInfo(test.category, test.name);
  const vac = getVacutainerDot(test.category, test.name);
  const parentPanel = getPanelsForTest(test.id)[0];

  return (
    <>
      <div 
        id={`test-${test.id}`}
        data-test-id={test.id}
        data-price-inr={test.price}
        data-test-category={test.category}
        data-home-collection={test.homeCollection ? 'true' : 'false'}
        data-selected={isSelected}
        className={`w-[85vw] sm:w-[320px] md:w-auto max-w-full min-w-0 shrink-0 snap-center md:shrink apple-squircle-card p-4 sm:p-5 flex flex-col justify-between h-full group transition-all duration-200 hover:-translate-y-0.5 relative overflow-hidden rounded-2xl border scroll-mt-28 shadow-[0_8px_30px_rgb(15,23,42,0.05)] hover:shadow-[0_10px_30px_rgb(15,23,42,0.08)] ${isSelected ? 'border-emerald-600/70 bg-emerald-50/20' : 'border-slate-200/80 bg-white hover:border-slate-300'} ${className ?? ''}`}
      >
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Badges Row (Borderless status/department pills) */}
          <div className="flex items-center justify-between gap-1.5 mb-2.5 flex-wrap min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg border-0 shrink-0 inline-flex items-center gap-1.5 bg-slate-100 text-slate-700">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${vac.colorClass}`} title={vac.label} />
                {dept.name}
              </span>
              {test.popular && (
                <span className="inline-flex items-center gap-0.5 rounded-lg bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-[#FFC300] border-0 shrink-0">
                  ★ Popular
                </span>
              )}
            </div>

            {test.homeCollection && (
              <span className="inline-flex items-center gap-1 bg-blue-50/90 text-[#1D5B9B] border-0 text-[10.5px] font-semibold px-2 py-0.5 rounded-lg shrink-0">
                <Home className="w-2.5 h-2.5 text-[#1D5B9B]" /> Home Visit
              </span>
            )}
          </div>

          {/* Title & Description with balanced vertical alignment */}
          <h3 aria-label={test.name} className="mb-1.5 text-[15px] sm:text-base font-bold leading-snug text-slate-900 group-hover:text-[#1D5B9B] transition-colors">
            <button
              type="button"
              aria-label={`View details for ${test.name}`}
              onClick={handleCardClick}
              className="text-left line-clamp-2 min-h-[2.5rem] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded w-full"
            >
              {test.name}
            </button>
          </h3>

          {parentPanel && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(
                  new CustomEvent('sawariya:search', {
                    detail: { tab: 'panels', panelId: parentPanel.id, query: '' }
                  })
                );
              }}
              title={`View ${parentPanel.name} profile`}
              className="mb-2.5 inline-flex items-center gap-1 bg-blue-50/80 hover:bg-blue-100/80 border-0 text-[11px] text-[#1D5B9B] font-semibold px-2 py-1 rounded-lg w-fit max-w-full transition-all cursor-pointer group/panel active:scale-[0.97]"
            >
              <Layers className="w-3 h-3 text-[#1D5B9B] shrink-0 group-hover/panel:scale-110 transition-transform" />
              <span className="truncate">Also in {parentPanel.name}</span>
              <span className="text-[10px] text-[#1D5B9B] font-bold ml-0.5">➔</span>
            </button>
          )}

          {/* Parameter Scope Display & Interactive Modal Trigger (Soft borderless sub-surface) */}
          <div className="mb-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] min-w-0">
            {scope.isMultiParameter ? (
              <button
                type="button"
                onClick={handleCardClick}
                className="flex items-center justify-between w-full min-h-[44px] p-2 rounded-xl bg-blue-50/60 hover:bg-blue-100/70 border-0 text-[#1D5B9B] transition-colors cursor-pointer group/scope focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                aria-label={`View all ${scope.count} parameters for ${test.name}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-[#1D5B9B] text-white px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                    {scope.count} Params
                  </span>
                  <span className="text-[11px] font-medium text-slate-700 truncate max-w-[140px] sm:max-w-[180px]">
                    {scope.preview}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-[#1D5B9B] shrink-0 ml-1 group-hover/scope:translate-x-0.5 transition-transform">
                  ➔
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCardClick}
                className="flex items-center justify-between w-full min-h-[44px] p-2 rounded-xl bg-slate-50/70 hover:bg-slate-100/80 border-0 text-slate-600 transition-colors cursor-pointer group/single focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                aria-label={`View clinical details for ${test.name}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-[11px] font-semibold text-slate-700">Single Analyte</span>
                  <span className="text-slate-500" aria-hidden="true">•</span>
                  <span className="text-[11px] text-slate-600 truncate">In-House SOP</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-600 group-hover/single:text-[#1D5B9B] group-hover/single:translate-x-0.5 transition-all shrink-0">
                  Details ➔
                </span>
              </button>
            )}
          </div>
        </div>
        
        {/* Price & Action Section */}
        <div className="pt-3 mt-auto border-t border-slate-100 flex flex-col gap-2.5 min-w-0 max-w-full">
          <div className="flex items-center justify-between gap-2 min-w-0 flex-wrap">
            <div className="flex items-baseline gap-1.5 flex-wrap tabular-nums">
              <span className="leading-none">
                <span className="text-[0.85em] font-medium text-slate-600 mr-0.5" aria-hidden="true">₹</span>
                <span className="font-heading text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {test.price.toLocaleString('en-IN')}
                </span>
                <span className="sr-only">{test.price} rupees</span>
              </span>
              {test.originalPrice && test.originalPrice > test.price && (
                <span className="text-xs sm:text-[13px] text-slate-600 line-through font-medium tabular-nums">
                  {formatInr(test.originalPrice)}
                </span>
              )}
            </div>
            <span className="badge-neutral-clinical tabular-nums text-slate-600" title="Expected laboratory turnaround time">
              <Clock className="w-3 h-3 text-slate-600 shrink-0" />
              <span className="whitespace-nowrap">{turnaround}</span>
            </span>
          </div>

          {/* Request actions */}
          <div className="action-row">
            {coveringPanel ? (
              <div role="status" aria-live="polite" className="border border-emerald-700 bg-emerald-50 text-emerald-700 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-center">
                <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />
                <span>Included in {coveringPanel.name}</span>
              </div>
            ) : isSelected ? (
              <div className="flex items-center gap-2">
                <div role="status" aria-live="polite" className="border border-emerald-700 bg-emerald-50 text-emerald-700 flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold">
                  <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />
                  <span>Added to Request</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  data-ui-size="icon"
                  onClick={() => onToggleRequest(test.id)}
                  aria-label={`Remove ${test.name} from request`}
                  title={`Remove ${test.name} from request`}
                  className="min-h-11 min-w-11 h-11 w-11 shrink-0 rounded-xl border-red-200 text-[#B91C1C] hover:bg-red-50 hover:border-red-300 active:scale-[0.96] cursor-pointer p-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                aria-pressed={false}
                onClick={() => onToggleRequest(test.id)}
                className="action-isolated-primary squircle-btn apple-pressable h-auto min-h-11 w-full min-w-0 rounded-xl px-3 text-xs sm:text-sm font-semibold active:scale-[0.96] cursor-pointer"
              >
                <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0">Add to Request</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      <TestDetailModal
        item={test}
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
      />
    </>
  );
});
