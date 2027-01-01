'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { FlaskConical, Layers, MessageSquare, Search, TestTube } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { TestCard } from './ui/TestCard';
import { TestDetailModal } from './catalog/TestDetailModal';
import { medicalTests as publishedTests, testsById, type MedicalTest } from '@/data/publishedCatalog';
import { buildSearchIndex, createSearchEngine, expandSearchTerms } from '@/lib/search-fuse';
import { consumePendingCatalogSearch, type CatalogSearchDetail } from '@/lib/catalog-events';
import { usePagination } from '@/lib/use-pagination';
import { useRequisition } from './requisition/requisition-store';
import { BatchPaginationBar } from './BatchPaginationBar';
import { ClinicalPanelSection } from './catalog/ClinicalPanelSection';
import { clinicalPanels, matchesPanelCategory, matchesPanelSearch } from '@/data/clinicalPanelManifest';
import { whatsappHref } from '@/config/site';
import { formatInr } from '@/lib/utils';

const TESTS_PER_PAGE = 12;

const getScrollBehavior = (): ScrollBehavior =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';

interface MasterPill {
  id: string;
  label: string;
  query: string;
  panelCategory: string;
}

const MASTER_PILLS: MasterPill[] = [
  { id: 'all', label: 'All', query: '', panelCategory: 'all' },
  { id: 'cbc-blood', label: 'CBC & Blood', query: 'cbc', panelCategory: 'cbc-blood' },
  { id: 'sugar-diabetes', label: 'Sugar & Diabetes', query: 'sugar', panelCategory: 'sugar-diabetes' },
  { id: 'thyroid-hormones', label: 'Thyroid & Hormones', query: 'thyroid', panelCategory: 'thyroid-hormones' },
  { id: 'liver-lft', label: 'Liver (LFT)', query: 'liver', panelCategory: 'liver-lft' },
  { id: 'kidney-kft', label: 'Kidney (KFT)', query: 'kidney', panelCategory: 'kidney-kft' },
  { id: 'cholesterol-heart', label: 'Heart & Cholesterol', query: 'lipid', panelCategory: 'cholesterol-heart' },
  { id: 'vitamins-fatigue', label: 'Vitamins & Fatigue', query: 'vitamin', panelCategory: 'vitamins-fatigue' },
];

export function TestCatalog() {
  const [activeCatalogTab, setActiveCatalogTab] = useState<'panels' | 'tests'>('panels');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedPillId, setSelectedPillId] = useState('all');
  const [selectedTest, setSelectedTest] = useState<MedicalTest | null>(null);
  const tests = publishedTests;
  const { isSelected, toggleTest } = useRequisition();

  const openTest = useCallback((test: MedicalTest, updateHash = true) => {
    setSelectedTest(test);
    if (updateHash && window.location.hash !== `#/test/${test.id}`) {
      window.history.pushState({ catalogDetail: true }, '', `#/test/${test.id}`);
    }
  }, []);

  const closeTest = () => {
    setSelectedTest(null);
    if (window.history.state?.catalogDetail) window.history.back();
    else window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  };

  const [targetPanel, setTargetPanel] = useState<{ id: string; timestamp: number } | null>(null);
  const clearTargetPanel = useCallback(() => setTargetPanel(null), []);
  const testsTrackRef = useRef<HTMLDivElement>(null);
  const resetPageRef = useRef<() => void>(() => {});

  useEffect(() => {
    const openHashTest = () => {
      const match = window.location.hash.match(/^#\/test\/([^/]+)$/);
      const test = match && testsById.get(match[1].toLowerCase());
      if (test) {
        setSelectedTest(test);
        setActiveCatalogTab('tests');
      }
    };
    const applySearchDetail = (detail?: CatalogSearchDetail) => {
      if (!detail) return;
      const behavior = getScrollBehavior();
      if (detail.query !== undefined) {
        setSearchQuery(detail.query);
        setSelectedPillId('all');
      }
      resetPageRef.current();
      if (detail.tab) setActiveCatalogTab(detail.tab);

      if (detail.panelId) {
        setSelectedPillId('all');
        setTargetPanel({ id: detail.panelId, timestamp: Date.now() });
        const catalog = document.getElementById('tests');
        catalog?.scrollIntoView({ behavior, block: 'start' });
      } else if (detail.testId) {
        if (detail.openModal) {
          const targetTest = testsById.get(detail.testId.toLowerCase());
          if (targetTest) setSelectedTest(targetTest);
          const catalog = document.getElementById('tests');
          catalog?.scrollIntoView({ behavior, block: 'start' });
        } else {
          setTimeout(() => {
            const el = document.getElementById(`test-${detail.testId}`);
            if (el) {
              el.scrollIntoView({ behavior, block: 'center', inline: 'center' });
            } else {
              const catalog = document.getElementById('tests');
              catalog?.scrollIntoView({ behavior, block: 'start' });
            }
          }, 120);
        }
      } else {
        const catalog = document.getElementById('tests');
        catalog?.scrollIntoView({ behavior, block: 'start' });
      }
    };
    const handleSearch = (event: Event) => {
      applySearchDetail((event as CustomEvent<CatalogSearchDetail>).detail);
    };
    openHashTest();
    applySearchDetail(consumePendingCatalogSearch());
    window.addEventListener('hashchange', openHashTest);
    window.addEventListener('sawariya:search', handleSearch);
    return () => {
      window.removeEventListener('hashchange', openHashTest);
      window.removeEventListener('sawariya:search', handleSearch);
    };
  }, []);

  const activePill = useMemo(
    () => MASTER_PILLS.find((p) => p.id === selectedPillId) || MASTER_PILLS[0],
    [selectedPillId]
  );

  const activeEffectiveTestQuery = useMemo(() => {
    if (deferredSearchQuery.trim()) return deferredSearchQuery.trim();
    if (selectedPillId !== 'all') {
      return activePill.query;
    }
    return '';
  }, [deferredSearchQuery, selectedPillId, activePill.query]);

  const searchEngine = useMemo(() => createSearchEngine(buildSearchIndex(tests)), [tests]);
  const filteredTests = useMemo(
    () => searchEngine.search(activeEffectiveTestQuery).filter((item) => item.type === 'test'),
    [searchEngine, activeEffectiveTestQuery],
  );

  const matchingPanels = useMemo(() => {
    if (deferredSearchQuery.trim()) {
      const terms = expandSearchTerms(deferredSearchQuery);
      return clinicalPanels.filter((panel) => terms.some((term) => matchesPanelSearch(panel, term)));
    }
    if (selectedPillId !== 'all') {
      return clinicalPanels.filter((panel) => matchesPanelCategory(panel, activePill.panelCategory));
    }
    return clinicalPanels;
  }, [deferredSearchQuery, selectedPillId, activePill.panelCategory]);

  const matchingPanelsCount = matchingPanels.length;

  const { page: currentPage, setPage: setCurrentPage, resetPage, totalPages, start: pageStart, visibleItems: visibleTests } = usePagination(filteredTests, TESTS_PER_PAGE);
  resetPageRef.current = resetPage;

  const hasFilter = deferredSearchQuery.trim().length > 0 || selectedPillId !== 'all';
  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedPillId('all');
    resetPage();
  }, [resetPage]);

  const handlePillClick = (pill: MasterPill) => {
    if (selectedPillId === pill.id) {
      setSelectedPillId('all');
    } else {
      setSelectedPillId(pill.id);
    }
    setSearchQuery('');
    resetPage();
  };

  useEffect(() => {
    if (testsTrackRef.current) {
      testsTrackRef.current.scrollTo({ left: 0, behavior: getScrollBehavior() });
    }
  }, [currentPage, activeCatalogTab, selectedPillId, deferredSearchQuery]);

  return (
    <section id="tests" className="relative py-14 sm:py-16 lg:py-20 bg-slate-50/60 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8 space-y-2.5">
          <div className="inline-flex items-center gap-2 bg-blue-50/90 border-0 px-3.5 py-1 rounded-full">
            <TestTube className="w-4 h-4 text-[#1D5B9B]" />
            <span className="text-xs font-bold text-[#1D5B9B] uppercase tracking-wider">
              Diagnostic Test Catalog
            </span>
          </div>
          <h2 className="text-[clamp(1.75rem,1.2rem+2.5vw,2.75rem)] font-black text-slate-900 tracking-[-0.02em] leading-tight">
            Individual Tests. Transparent Pricing.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 font-normal leading-[1.6]">
            Standardized multi-test clinical panels and individual diagnostic tests with transparent pricing.
          </p>
        </div>

        {/* Apple Segmented Switch: Complete Health Panels vs Individual Tests */}
        <div className="max-w-lg mx-auto mb-6 p-1.5 bg-slate-200/75 rounded-2xl flex items-center gap-1 border-0">
          <button
            type="button"
            aria-label="Complete Health Panels"
            onClick={() => { setActiveCatalogTab('panels'); }}
            className={`flex-1 min-h-[44px] py-2 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-[0.97] flex items-center justify-center gap-1.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeCatalogTab === 'panels'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 sm:whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span><span className="hidden min-[400px]:inline">Complete </span>Health Panels</span>
            </span>
            <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold transition-colors shrink-0 tabular-nums ${
              matchingPanelsCount > 0 ? 'bg-blue-100 text-[#1D5B9B]' : 'bg-slate-200 text-slate-600'
            }`}>
              {matchingPanelsCount}
            </span>
          </button>
          <button
            type="button"
            aria-label="Individual Tests"
            onClick={() => { setActiveCatalogTab('tests'); }}
            className={`flex-1 min-h-[44px] py-2 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-[0.97] flex items-center justify-center gap-1.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeCatalogTab === 'tests'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 sm:whitespace-nowrap">
              <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span><span className="hidden min-[400px]:inline">Individual </span>Tests</span>
            </span>
            <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold transition-colors shrink-0 tabular-nums ${
              filteredTests.length > 0 ? 'bg-blue-100 text-[#1D5B9B]' : 'bg-slate-200 text-slate-600'
            }`}>
              {filteredTests.length}
            </span>
          </button>
        </div>

        {/* Unified Search Box & Shared Organ/System Pills */}
        <div className="max-w-4xl mx-auto mb-6 sm:mb-8 space-y-3">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1D5B9B]" />
              <Input
                type="text"
                placeholder="Search CBC, Thyroid, Sugar, LFT…"
                aria-label="Search tests, panels, or health conditions"
                name="catalog-search"
                autoComplete="off"
                value={searchQuery}
                onChange={(event) => { setSearchQuery(event.target.value); resetPage(); }}
                className="pl-10 pr-16 min-h-[44px] h-11 rounded-xl border border-slate-300/90 bg-slate-50/70 text-sm font-medium focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20 text-slate-900"
              />
              {searchQuery && (
                <button type="button" onClick={() => { setSearchQuery(''); resetPage(); }} className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] px-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer apple-pressable active:scale-[0.96]">
                  Clear
                </button>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto md:overflow-visible md:flex-wrap md:justify-center pb-1.5 pt-0.5 scrollbar-none items-center scroll-smooth overscroll-x-contain">
              {MASTER_PILLS.map((pill) => {
                const isActive = selectedPillId === pill.id && !searchQuery.trim();
                return (
                  <button
                    type="button"
                    key={pill.id}
                    onClick={() => handlePillClick(pill)}
                    className={`min-h-11 px-3.5 shrink-0 whitespace-nowrap squircle-btn apple-pressable rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'bg-[#1D5B9B] text-white border border-[#1D5B9B] shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-[#1D5B9B] hover:text-[#1D5B9B]'
                    }`}
                  >
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Rural Village Doorstep Phlebotomy Trust Banner (Borderless sub-surface) */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50/70 border-0 text-xs text-slate-600 tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                <span className="font-medium text-slate-700 text-xs leading-snug">
                  Home collection across <strong className="text-slate-900">185+ towns &amp; villages</strong>
                </span>
              </div>
              <a
                href="./service-areas.html"
                className="font-bold text-[#1D5B9B] hover:underline whitespace-nowrap text-xs shrink-0 inline-flex items-center gap-1 min-h-[44px] px-1"
              >
                <span>Check Routes</span>
                <span>➔</span>
              </a>
            </div>
          </div>
        </div>

        <div className="min-h-[320px]">
        {/* Tab 1: Complete Health Panels */}
        {activeCatalogTab === 'panels' && (
          <ClinicalPanelSection
            searchQuery={deferredSearchQuery}
            selectedCategory={activePill.panelCategory}
            targetPanel={targetPanel}
            onClearTargetPanel={clearTargetPanel}
            matchingTestsCount={filteredTests.length}
            onSwitchToTests={() => setActiveCatalogTab('tests')}
            onClearFilters={clearFilters}
          />
        )}

        {/* Tab 2: Individual Tests */}
        {activeCatalogTab === 'tests' && (
          <>
            {/* Cross-Section Companion Banner (Synchronized Live Search) */}
            {filteredTests.length > 0 && matchingPanelsCount > 0 && (deferredSearchQuery.trim().length > 0 || selectedPillId !== 'all') && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 mb-4 rounded-2xl bg-blue-50/80 border-0 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-[#1D5B9B] flex items-center justify-center shrink-0 font-bold text-[11px]">
                    📦
                  </span>
                  <span className="text-slate-700 font-medium tabular-nums">
                    💡 Comprehensive panel available: <strong className="text-slate-900">{matchingPanels[0]?.name}</strong> ({matchingPanels[0]?.parameters.length} parameters at {formatInr(matchingPanels[0]?.transparentPrice)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCatalogTab('panels')}
                  className="text-[#1D5B9B] hover:text-blue-800 font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap self-end sm:self-auto text-xs min-h-[44px] px-1 active:scale-[0.98] transition-transform"
                >
                  <span>View Panels ({matchingPanelsCount})</span>
                  <span>➔</span>
                </button>
              </div>
            )}

            {deferredSearchQuery && (
              <div role="status" aria-live="polite" className="text-xs text-slate-600 mb-4 px-1 font-medium tabular-nums">
                Found <strong className="text-slate-900">{filteredTests.length}</strong> tests matching &quot;{deferredSearchQuery}&quot;
              </div>
            )}

            {hasFilter && filteredTests.length === 0 ? (
              matchingPanelsCount > 0 ? (
                <div role="status" className="rounded-[24px] border border-blue-200/80 bg-blue-50/40 p-6 sm:p-8 text-center shadow-sm max-w-xl mx-auto space-y-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-[#155E9A] mx-auto flex items-center justify-center font-bold text-base">
                    📦
                  </div>
                  <h3 className="text-base font-bold text-[#102A43]">No individual tests match &quot;{deferredSearchQuery}&quot;</h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    However, we have <strong>{matchingPanelsCount}</strong> multi-test health panel{matchingPanelsCount > 1 ? 's' : ''} covering this condition!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveCatalogTab('panels')}
                    className="action-button btn-primary squircle-btn apple-pressable min-h-11 px-5 rounded-[14px] font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md text-white"
                  >
                    <span>View {matchingPanelsCount} Matching Health Panels</span>
                    <span>➔</span>
                  </button>
                </div>
              ) : (
                <div role="status" aria-live="polite" className="rounded-[24px] border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-sm max-w-xl mx-auto space-y-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 text-[#155E9A] mx-auto flex items-center justify-center border border-blue-200/80">
                    <Search className="w-5 h-5" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-base font-bold text-[#102A43] text-center">No tests match this search</h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed text-center">
                      Looking for a specific investigation not listed? Send your doctor&apos;s prescription slip on WhatsApp for direct price confirmation and doorstep pickup.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                    <a
                      href={whatsappHref(`Hello Sawariya Diagnostic, I searched for "${deferredSearchQuery}" and would like to confirm test availability and price.`)}
                      className="action-button btn-specular-emerald squircle-btn apple-pressable min-h-11 px-5 rounded-[16px] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 text-white shadow-sm hover:shadow active:scale-[0.96]"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Ask Desk on WhatsApp</span>
                    </a>
                    <Button type="button" variant="outline" onClick={clearFilters} className="action-button btn-outline squircle-btn apple-pressable min-h-11 px-5 rounded-[16px] font-bold text-xs sm:text-sm cursor-pointer">
                      Clear filters
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <>
                {/* Mobile Sideways Swipe Indicator */}
                <div className="flex items-center justify-between text-xs text-slate-600 font-semibold mb-2 px-1 md:hidden tabular-nums">
                  <span>
                    Showing {filteredTests.length > 0 ? pageStart + 1 : 0}–{Math.min(pageStart + visibleTests.length, filteredTests.length)} of {filteredTests.length} tests
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1D5B9B] font-bold">
                    <span>Swipe sideways</span>
                    <span>➔</span>
                  </span>
                </div>

                <div
                  ref={testsTrackRef}
                  className="fluid-grid-cards-sm flex md:grid overflow-x-auto md:overflow-x-visible snap-x snap-mandatory md:snap-none gap-3.5 sm:gap-4 pb-4 pt-1 -mx-4 sm:-mx-6 md:mx-0 px-4 sm:px-6 md:px-0 scrollbar-none md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 scroll-smooth overscroll-x-contain"
                >
                  {visibleTests.map((item) => {
                    const test = testsById.get(item.id.toLowerCase());
                    return test ? (
                      <TestCard
                        key={test.id}
                        test={test}
                        isSelected={isSelected(test.id)}
                        onToggleRequest={toggleTest}
                        onViewDetails={openTest}
                      />
                    ) : null;
                  })}
                  {currentPage < totalPages && (
                    <div className="w-[65vw] sm:w-[280px] md:hidden shrink-0 snap-center flex flex-col justify-center items-center text-center p-5 bg-gradient-to-b from-blue-50/70 to-indigo-50/50 rounded-[22px] border border-blue-200/80 space-y-3">
                      <div className="w-10 h-10 rounded-full bg-[#155E9A]/10 text-[#155E9A] flex items-center justify-center font-black text-sm">
                        {currentPage + 1}
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-900">
                          Next {Math.min(TESTS_PER_PAGE, filteredTests.length - currentPage * TESTS_PER_PAGE)} Tests
                        </p>
                        <p className="text-[11px] text-slate-500">Batch {currentPage + 1} of {totalPages}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentPage(currentPage + 1)}
                        className="py-2 px-3.5 rounded-[12px] bg-[#155E9A] text-white text-xs font-bold shadow-sm active:scale-[0.96] flex items-center gap-1.5 cursor-pointer hover:bg-[#104875] transition-colors"
                      >
                        <span>View Next Batch</span>
                        <span>➔</span>
                      </button>
                    </div>
                  )}
                </div>
                <BatchPaginationBar
                  currentPage={currentPage}
                  pageSize={TESTS_PER_PAGE}
                  totalItems={filteredTests.length}
                  onPageChange={setCurrentPage}
                />
              </>
            )}
          </>
        )}
        </div>
      </div>

      {selectedTest && <TestDetailModal item={selectedTest} isOpen={true} onClose={closeTest} />}
    </section>
  );
}
