'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, MessageSquare, Plus, Search } from 'lucide-react';
import { clinicalPanels, matchesPanelCategory, matchesPanelSearch, type ClinicalPanel } from '@/data/clinicalPanelManifest';
import { expandSearchTerms } from '@/lib/search-fuse';
import { useRequisition } from '../requisition/RequisitionContext';
import { whatsappHref } from '@/config/site';
import { formatInr } from '@/lib/utils';
import { Button } from '../ui/button';
import { MetricDisplay } from '../ui/MetricDisplay';
import { ClinicalPanelDetailModal } from './ClinicalPanelDetailModal';

const getScrollBehavior = (): ScrollBehavior =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';

export interface ClinicalPanelSectionProps {
  searchQuery?: string;
  selectedCategory?: string;
  targetPanel?: { id: string; timestamp: number } | null;
  onClearTargetPanel?: () => void;
  matchingTestsCount?: number;
  onSwitchToTests?: () => void;
  onClearFilters?: () => void;
}

export function ClinicalPanelSection({
  searchQuery = '',
  selectedCategory = 'all',
  targetPanel = null,
  onClearTargetPanel,
  matchingTestsCount = 0,
  onSwitchToTests,
  onClearFilters,
}: ClinicalPanelSectionProps = {}) {
  const [highlightedPanelId, setHighlightedPanelId] = useState<string | null>(null);
  const [detailPanel, setDetailPanel] = useState<ClinicalPanel | null>(null);
  const { isPanelSelected, togglePanel } = useRequisition();

  useEffect(() => {
    if (!targetPanel?.id) return;
    const targetId = targetPanel.id;

    setHighlightedPanelId(targetId);

    const timer = setTimeout(() => {
      const behavior = getScrollBehavior();
      const el = document.getElementById(`panel-${targetId}`);
      if (el) {
        el.scrollIntoView({ behavior, block: 'center', inline: 'center' });
      } else {
        const catalog = document.getElementById('tests');
        catalog?.scrollIntoView({ behavior, block: 'start' });
      }
    }, 120);

    const highlightTimer = setTimeout(() => {
      setHighlightedPanelId(null);
      onClearTargetPanel?.();
    }, 3200);

    return () => {
      clearTimeout(timer);
      clearTimeout(highlightTimer);
    };
  }, [targetPanel, onClearTargetPanel]);

  const isPanelAdded = (panel: ClinicalPanel) => isPanelSelected(panel.id);

  const handleTogglePanel = (panel: ClinicalPanel) => {
    togglePanel(panel.id);
  };

  const filteredPanels = useMemo(() => {
    const searchTerms = searchQuery.trim() ? expandSearchTerms(searchQuery) : [];
    return clinicalPanels.filter(
      (panel) =>
        (searchTerms.length === 0 || searchTerms.some((term) => matchesPanelSearch(panel, term))) &&
        matchesPanelCategory(panel, selectedCategory),
    );
  }, [searchQuery, selectedCategory]);

  const handleClearFilters = () => {
    if (onClearFilters) {
      onClearFilters();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sawariya:search', { detail: { query: '' } }));
    }
  };

  return (
    <div className="mb-8 sm:mb-12">
      {/* Cross-Section Companion Banner (Synchronized Live Search) */}
      {filteredPanels.length > 0 && matchingTestsCount > 0 && (searchQuery.trim().length > 0 || selectedCategory !== 'all') && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 mb-3.5 rounded-[16px] bg-gradient-to-r from-blue-50/90 to-slate-50 border border-blue-200/70 text-xs shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-[#155E9A] flex items-center justify-center shrink-0 font-bold text-[11px]">
              🔬
            </span>
            <span className="text-slate-700 font-medium">
              Also found <strong className="text-[#102A43]">{matchingTestsCount}</strong> individual test{matchingTestsCount > 1 ? 's' : ''} matching this search
            </span>
          </div>
          {onSwitchToTests && (
            <button
              type="button"
              onClick={onSwitchToTests}
              className="text-[#155E9A] hover:text-[#0f4470] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap self-end sm:self-auto text-xs active:scale-[0.98] transition-transform"
            >
              <span>View Individual Tests ({matchingTestsCount})</span>
              <span>➔</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile Sideways Swipe Indicator */}
      {filteredPanels.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-2 px-1 md:hidden">
          <span>Showing {filteredPanels.length} test panels</span>
          <span className="inline-flex items-center gap-1 text-[#155E9A] font-bold">
            <span>Swipe sideways</span>
            <span>➔</span>
          </span>
        </div>
      )}

      {/* Panels Track: Sideways on Mobile, Responsive Grid on Desktop */}
      {filteredPanels.length === 0 ? (
        matchingTestsCount > 0 ? (
          <div role="status" className="rounded-[24px] border border-blue-200/80 bg-blue-50/40 p-6 sm:p-8 text-center shadow-sm max-w-xl mx-auto space-y-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-[#155E9A] mx-auto flex items-center justify-center font-bold text-base">
              🔬
            </div>
            <h3 className="text-base font-bold text-[#102A43]">No test panels match &quot;{searchQuery}&quot;</h3>
            <p className="text-xs sm:text-sm text-slate-600">
              However, we found <strong>{matchingTestsCount}</strong> matching individual lab test{matchingTestsCount > 1 ? 's' : ''}!
            </p>
            {onSwitchToTests && (
              <button
                type="button"
                onClick={onSwitchToTests}
                className="action-button btn-primary squircle-btn apple-pressable min-h-11 px-5 rounded-[14px] font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md text-white"
              >
                <span>View {matchingTestsCount} Matching Individual Tests</span>
                <span>➔</span>
              </button>
            )}
          </div>
        ) : (
          <div role="status" aria-live="polite" className="rounded-[24px] border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-sm max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-[#155E9A] mx-auto flex items-center justify-center border border-blue-200/80">
              <Search className="w-5 h-5" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-[#102A43]">No test panels match &quot;{searchQuery}&quot;</h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Looking for a specific profile or investigation not listed? Ask our desk on WhatsApp for direct price confirmation or reset your filters.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <a
                href={whatsappHref(`Hello Sawariya Diagnostic, I searched for "${searchQuery}" and would like to confirm panel availability and price.`)}
                className="action-button btn-specular-emerald squircle-btn apple-pressable min-h-11 px-5 rounded-[16px] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 text-white shadow-sm hover:shadow active:scale-[0.96]"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Ask Desk on WhatsApp</span>
              </a>
              <Button type="button" variant="outline" onClick={handleClearFilters} className="action-button btn-outline squircle-btn apple-pressable min-h-11 px-5 rounded-[16px] font-bold text-xs sm:text-sm cursor-pointer">
                Clear filters
              </Button>
            </div>
          </div>
        )
      ) : (
        <div className="flex md:grid overflow-x-auto md:overflow-x-visible snap-x snap-mandatory md:snap-none gap-3.5 sm:gap-4 pb-4 pt-1 -mx-4 sm:-mx-6 md:mx-0 px-4 sm:px-6 md:px-0 scrollbar-none md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 scroll-smooth overscroll-x-contain">
          {filteredPanels.map((panel) => {
            const allSelected = isPanelAdded(panel);

            return (
              <div
                key={panel.id}
                id={`panel-${panel.id}`}
                data-panel-id={panel.id}
                data-price-inr={panel.transparentPrice}
                data-panel-department={panel.department}
                data-fasting-hours={panel.fastingHours}
                className={`w-[85vw] sm:w-[320px] md:w-auto max-w-full min-w-0 shrink-0 snap-center md:shrink peacock-test-card glass-card apple-squircle-card p-4 flex flex-col justify-between bg-white rounded-[22px] border scroll-mt-28 transition-all duration-300 overflow-hidden ${
                  highlightedPanelId === panel.id
                    ? 'ring-4 ring-[#0A6C82] shadow-[0_0_35px_rgba(10,108,130,0.35)] scale-[1.015] border-[#0A6C82]/60 bg-cyan-50/30'
                    : 'border-slate-200/90 shadow-[inset_0_1px_0_0_#FFFFFF,0_2px_8px_-2px_rgba(10,17,40,0.05)] hover:shadow-[inset_0_1px_0_0_#FFFFFF,0_8px_20px_-4px_rgba(10,108,130,0.14)]'
                } ${panel.spineClass}`}
              >
                <div className="space-y-2.5 min-w-0">
                  {/* Top Meta Bar: 1x Fasting + Department Pill (Zero TAT redundancy here) */}
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-[8px] border inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 border-slate-200/90">
                      <span className={`w-1.5 h-1.5 rounded-full ${panel.tubeColorClass}`} />
                      {panel.department}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 font-semibold text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {panel.fastingHours > 0 ? `${panel.fastingHours}h Fasting` : 'Non-Fasting'}
                    </span>
                  </div>

                  {/* Title & ShortCode Pill */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setDetailPanel(panel)}
                      className="text-left group/title w-full cursor-pointer focus:outline-none"
                      aria-label={`View details for ${panel.name}`}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap min-h-[2.5rem]">
                        <h3 className="text-sm sm:text-[15px] font-bold text-[#102A43] group-hover/title:text-[#155E9A] leading-snug transition-colors line-clamp-2" title={panel.name}>
                          {panel.name}
                        </h3>
                        {panel.shortCode && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] bg-slate-100 text-slate-700 text-[10px] font-bold tracking-tight border border-slate-200/80">
                            {panel.shortCode}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>

                  {/* Compact Parameters Scope */}
                  <div className="p-2 rounded-[12px] bg-slate-50 border border-slate-100 apple-squircle-inner">
                    <MetricDisplay size="sm" value={panel.parameters.length} label="Parameters included" />
                  </div>

                  {/* Clean Trigger Button to Full Clinical Detail Modal */}
                  <button
                    type="button"
                    onClick={() => setDetailPanel(panel)}
                    aria-label={`View clinical details for ${panel.name}`}
                    className="w-full py-1.5 px-2.5 rounded-[10px] bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200/60 text-xs font-bold text-[#155E9A] flex items-center justify-between transition-colors cursor-pointer active:scale-[0.98]"
                  >
                    <span>View Details &amp; Clinical Advice</span>
                    <span>➔</span>
                  </button>
                </div>

                {/* Price, Single TAT Tag, and Action Button */}
                <div className="pt-2.5 mt-3 border-t border-slate-100 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-xl sm:text-2xl font-black text-[#102A43] tracking-tight tabular-nums">
                      {formatInr(panel.transparentPrice)}
                    </span>
                    <span className="badge-neutral-clinical inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{panel.turnaroundEstimate}</span>
                    </span>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleTogglePanel(panel)}
                    className={`squircle-btn apple-pressable h-auto min-h-11 w-full min-w-0 rounded-[14px] px-2 text-xs font-bold active:scale-[0.96] cursor-pointer shadow-md ${
                      allSelected ? 'btn-specular-emerald text-white' : 'action-isolated-primary'
                    }`}
                  >
                    {allSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5 mr-1.5 shrink-0 stroke-[2.5]" />
                        <span>Panel Added</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                        <span>Add Complete Panel</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rich Clinical Panel Detail Modal */}
      {detailPanel && (
        <ClinicalPanelDetailModal
          panel={detailPanel}
          isOpen={Boolean(detailPanel)}
          onClose={() => setDetailPanel(null)}
        />
      )}
    </div>
  );
}
