'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, MessageSquare, Plus, Search } from 'lucide-react';
import { clinicalPanels, matchesPanelCategory, matchesPanelSearch, type ClinicalPanel } from '@/data/clinicalPanelManifest';
import { expandSearchTerms } from '@/lib/search-fuse';
import { useRequisition } from '../requisition/requisition-store';
import { whatsappHref } from '@/config/site';
import { formatInr } from '@/lib/utils';
import { Button } from '../ui/button';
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 mb-4 rounded-2xl bg-blue-50/80 border-0 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-[#1D5B9B] flex items-center justify-center shrink-0 font-bold text-[11px]">
              🔬
            </span>
            <span className="text-slate-700 font-medium tabular-nums">
              Also found <strong className="text-slate-900">{matchingTestsCount}</strong> individual test{matchingTestsCount > 1 ? 's' : ''} matching this search
            </span>
          </div>
          {onSwitchToTests && (
            <button
              type="button"
              onClick={onSwitchToTests}
              className="text-[#1D5B9B] hover:text-blue-800 font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap self-end sm:self-auto text-xs min-h-[44px] px-1 active:scale-[0.98] transition-transform"
            >
              <span>View Individual Tests ({matchingTestsCount})</span>
              <span>➔</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile Sideways Swipe Indicator */}
      {filteredPanels.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-600 font-semibold mb-2 px-1 md:hidden tabular-nums">
          <span>Showing {filteredPanels.length} test panels</span>
          <span className="inline-flex items-center gap-1 text-[#1D5B9B] font-bold">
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
                className={`w-[85vw] sm:w-[320px] md:w-auto max-w-full min-w-0 shrink-0 snap-center md:shrink peacock-test-card apple-squircle-card p-4 sm:p-5 flex flex-col justify-between bg-white rounded-2xl border scroll-mt-28 transition-all duration-300 overflow-hidden ${
                  highlightedPanelId === panel.id
                    ? 'ring-2 ring-[#1D5B9B] shadow-[0_8px_30px_rgb(29,91,155,0.16)] border-[#1D5B9B] bg-blue-50/20'
                    : 'border-slate-200/80 shadow-[0_8px_30px_rgb(15,23,42,0.05)] hover:shadow-[0_10px_30px_rgb(15,23,42,0.08)]'
                } ${panel.spineClass}`}
              >
                <div className="space-y-2.5 min-w-0">
                  {/* Top Meta Bar: Borderless Dept + Clear Fasting Pill */}
                  <div className="flex items-center justify-between gap-2 text-xs pb-2 border-b border-slate-100">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg border-0 inline-flex items-center gap-1.5 bg-slate-100 text-slate-700">
                      <span className={`w-1.5 h-1.5 rounded-full ${panel.tubeColorClass}`} />
                      {panel.department}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border-0 tabular-nums ${
                      panel.fastingHours > 0 ? 'bg-amber-50 text-amber-800' : 'text-slate-600'
                    }`}>
                      <Clock className="w-3.5 h-3.5 text-current shrink-0" />
                      {panel.fastingHours > 0 ? `${panel.fastingHours}h Fasting` : 'Non-Fasting'}
                    </span>
                  </div>

                  {/* Title & ShortCode Pill */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setDetailPanel(panel)}
                      className="text-left group/title w-full cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                      aria-label={`View details for ${panel.name}`}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap min-h-[2.5rem]">
                        <h3 className="text-[15px] font-bold text-slate-900 group-hover/title:text-[#1D5B9B] leading-snug transition-colors line-clamp-2" title={panel.name}>
                          {panel.name}
                        </h3>
                        {panel.shortCode && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold tracking-tight border-0">
                            {panel.shortCode}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>

                  {/* Compact Parameters Metadata */}
                  <p className="text-xs font-semibold text-slate-600 tabular-nums">
                    {panel.parameters.length} parameters included
                    {panel.markerBuilder ? (
                      <span className="block text-[11px] font-medium text-[#1D5B9B] mt-0.5">
                        Customizable: TSH only ₹300 • Total/Free 3 ₹540 • All 5 ₹700
                      </span>
                    ) : panel.addOns?.length ? (
                      <span className="block text-[11px] font-medium text-[#1D5B9B] mt-0.5">
                        {panel.addOns.length === 1
                          ? `Optional: ${panel.addOns[0].shortLabel} (+₹${panel.addOns[0].price} → ₹${panel.transparentPrice + panel.addOns[0].price})`
                          : `Optional add-ons: ${panel.addOns.map((a) => `${a.name.replace(/\s*\([^)]*\)$/, '')} +₹${a.price}`).join(' · ')}`}
                      </span>
                    ) : null}
                  </p>

                  {/* Single Trigger Button to Full Clinical Detail Modal */}
                  <button
                    type="button"
                    onClick={() => setDetailPanel(panel)}
                    aria-label={`View clinical details for ${panel.name}`}
                    className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-blue-50/70 hover:bg-blue-100/70 border-0 text-xs font-bold text-[#1D5B9B] flex items-center justify-between transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <span>View Details &amp; Clinical Advice</span>
                    <span aria-hidden="true">➔</span>
                  </button>
                </div>

                {/* Price, Single TAT Tag, and Zero-CLS Action Button */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="tabular-nums leading-none">
                      <span className="text-[0.85em] font-medium text-slate-600 mr-0.5" aria-hidden="true">₹</span>
                      <span className="font-heading text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                        {panel.transparentPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="sr-only">{panel.transparentPrice} rupees</span>
                    </div>
                    <span className="badge-neutral-clinical inline-flex items-center gap-1 tabular-nums text-slate-600">
                      <Clock className="w-3 h-3 text-slate-600 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">{panel.turnaroundEstimate.replace(/^TAT:\s*/i, 'Report in ')}</span>
                    </span>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-pressed={allSelected}
                    onClick={() => handleTogglePanel(panel)}
                    className={`squircle-btn apple-pressable h-auto min-h-[44px] w-full min-w-0 rounded-xl px-3 text-xs sm:text-sm font-semibold active:scale-[0.96] cursor-pointer transition-colors ${
                      allSelected
                        ? 'border border-emerald-700 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 shadow-none'
                        : 'border border-slate-300 bg-white text-slate-800 hover:border-[#1D5B9B] hover:text-[#1D5B9B] hover:bg-blue-50/50 shadow-none'
                    }`}
                  >
                    {allSelected ? (
                      <>
                        <Check className="h-4 w-4 mr-1.5 shrink-0 stroke-[2.5]" />
                        <span>Panel Added</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-1.5 shrink-0" />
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
