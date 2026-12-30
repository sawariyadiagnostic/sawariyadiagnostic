'use client';

import { useState, useEffect, useRef, useDeferredValue } from 'react';
import { Search, CheckCircle2, Clock, ArrowRight, ShieldCheck, Camera, Layers, TestTube, Sparkles, ChevronRight, X, Plus, Check, MapPin } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Navbar } from './layout/Navbar';
import { MobileMenu } from './layout/MobileMenu';
import { ReportDownloadModal } from './ui/ReportDownloadModal';
import { ClinicalPanelDetailModal } from './catalog/ClinicalPanelDetailModal';
import { whatsappHref } from '@/config/site';
import { dispatchCatalogSearch } from '@/lib/catalog-events';
import { clinicalPanels, panelsById, type ClinicalPanel } from '@/data/clinicalPanelManifest';
import { testsById } from '@/data/publishedCatalog';
import { useRequisition } from './requisition/requisition-store';
import type { SemanticSearchResult } from '@/lib/search-fuse';
import { formatInr } from '@/lib/utils';

type SearchFuseModule = typeof import('@/lib/search-fuse');
const HERO_FEATURED_PANEL_IDS = ['panel-hemogram', 'panel-thyroid', 'panel-diabetes'] as const;

function formatReportTurnaround(raw: string): string {
  const cleaned = raw
    .replace(/^TAT:\s*/i, '')
    .replace(/\bHours\b/gi, 'hrs')
    .replace(/\bHour\b/gi, 'hr')
    .trim();
  return /^Report in\b/i.test(cleaned) ? cleaned : `Report in ${cleaned}`;
}

function getPanelSummaryLabel(panel: ClinicalPanel): string {
  if (panel.id === 'panel-thyroid' && panel.shortCode) {
    return panel.shortCode;
  }
  if (panel.id === 'panel-diabetes' && panel.parameters.length > 2) {
    return `FBS, HbA1c + ${panel.parameters.length - 2}`;
  }
  return `${panel.parameters.length} parameters`;
}

function getPanelFastingLabel(panel: ClinicalPanel): string | null {
  if (!panel.fastingHours || panel.fastingHours <= 0) return null;
  if (/preferred/i.test(panel.fastingNote)) return 'Fasting preferred';
  return 'Fasting required';
}

export function Hero() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [activeDetailPanel, setActiveDetailPanel] = useState<ClinicalPanel | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [semanticResults, setSemanticResults] = useState<SemanticSearchResult[]>([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchModuleRef = useRef<Promise<SearchFuseModule> | null>(null);
  const { isPanelSelected, togglePanel, selectedPanels, selectedTests, clearRequest } = useRequisition();

  const selectedCount = selectedPanels.length + selectedTests.length;
  const selectedTotal =
    selectedPanels.reduce((sum, panel) => sum + panel.transparentPrice, 0) +
    selectedTests.reduce((sum, test) => sum + test.price, 0);

  const loadSearchModule = () => {
    if (!searchModuleRef.current) {
      searchModuleRef.current = import('@/lib/search-fuse');
    }
    return searchModuleRef.current;
  };

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Compute live semantic suggestions dynamically on demand
  useEffect(() => {
    const trimmed = deferredSearchQuery.trim();
    if (!trimmed) {
      setSemanticResults([]);
      return;
    }
    let cancelled = false;
    loadSearchModule().then(({ searchSemanticCatalog }) => {
      if (!cancelled) {
        setSemanticResults(searchSemanticCatalog(trimmed, 6));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [deferredSearchQuery]);

  const showSuggestions = isSearchFocused && searchQuery.trim().length >= 1;
  const isSearchPending = deferredSearchQuery.trim() !== searchQuery.trim();
  const activeOptionItem =
    showSuggestions && activeSuggestionIndex >= 0 && activeSuggestionIndex < semanticResults.length
      ? semanticResults[activeSuggestionIndex]
      : null;
  const activeOptionId = activeOptionItem
    ? `hero-search-option-${activeOptionItem.type}-${activeOptionItem.id}`
    : undefined;

  useEffect(() => {
    setActiveSuggestionIndex(-1);
  }, [semanticResults]);

  useEffect(() => {
    if (!showSuggestions || !activeOptionId) return;
    document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' });
  }, [showSuggestions, activeOptionId]);

  // Close suggestions when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
        setActiveSuggestionIndex(-1);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSearchFocused(false);
        setActiveSuggestionIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectResult = (result: SemanticSearchResult) => {
    setSearchQuery('');
    setIsSearchFocused(false);
    setActiveSuggestionIndex(-1);
    if (typeof window !== 'undefined') {
      dispatchCatalogSearch({
        query: result.type === 'panel' ? '' : result.name,
        tab: result.tab,
        panelId: result.type === 'panel' ? result.id : undefined,
        testId: result.type === 'test' ? result.id : undefined,
        openModal: result.type === 'test',
      });
      scrollToSection('tests');
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchFocused(false);
    setActiveSuggestionIndex(-1);
    if (typeof window !== 'undefined') {
      const q = searchQuery.trim();
      if (!q) return;

      const matchedPanel = clinicalPanels.find(
        (p) =>
          p.name.toLowerCase().includes(q.toLowerCase()) ||
          p.hindiName.toLowerCase().includes(q.toLowerCase()) ||
          p.keywords.some((k) => k.toLowerCase() === q.toLowerCase())
      );
      let bestTab: 'panels' | 'tests' = 'panels';
      if (!matchedPanel) {
        const { detectBestCatalogTab } = await loadSearchModule();
        bestTab = detectBestCatalogTab(q);
      }

      dispatchCatalogSearch({
        query: q,
        tab: bestTab,
        panelId: matchedPanel?.id,
      });
      scrollToSection('tests');
    }
  };

  interface QuickSearchTag {
    label: string;
    query: string;
    tab: 'panels' | 'tests';
    panelId?: string;
    color: string;
  }

  const handleQuickTagClick = (tag: QuickSearchTag) => {
    setSearchQuery(tag.query);
    setIsSearchFocused(false);
    if (typeof window !== 'undefined') {
      dispatchCatalogSearch({
        query: tag.query,
        tab: tag.tab,
        panelId: tag.panelId,
      });
      scrollToSection('tests');
    }
  };

  const scrollToSection = (sectionId: string) => {
    const wasMenuOpen = isMobileMenuOpen;
    setIsMobileMenuOpen(false);
    const cleanId = sectionId.replace(/^#/, '');

    const performScroll = () => {
      const section = document.getElementById(cleanId);
      if (section) {
        const header = document.querySelector('header');
        const headerOffset = header ? header.getBoundingClientRect().height : 80;
        const elementPosition = section.getBoundingClientRect().top + window.pageYOffset;
        const targetScroll = Math.max(0, elementPosition - headerOffset - 12);

        window.scrollTo({
          top: targetScroll,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
      }
    };

    if (wasMenuOpen) {
      setTimeout(performScroll, 180);
    } else {
      performScroll();
    }
  };

  const openHomeBookingForm = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sawariya:open-booking'));
    }
    const target = document.getElementById('home-booking-panel');
    if (target) {
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    } else {
      scrollToSection('home-collection');
      setTimeout(() => {
        document.getElementById('home-booking-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 240);
    }
  };

  const handleOpenReportModal = () => {
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
      setTimeout(() => setIsReportModalOpen(true), 200);
    } else {
      setIsReportModalOpen(true);
    }
  };

  const cbcPrice = testsById.get('web-001')?.price;
  const thyroidPrice = panelsById.get('panel-thyroid')?.transparentPrice;
  const diabetesPrice = panelsById.get('panel-diabetes')?.transparentPrice;
  const lipidPrice = panelsById.get('panel-lipid')?.transparentPrice;
  const lftPrice = panelsById.get('panel-lft')?.transparentPrice;

  const quickSearchTags: QuickSearchTag[] = [
    {
      label: cbcPrice ? `CBC · ${formatInr(cbcPrice)}` : 'CBC',
      query: 'cbc',
      tab: 'tests',
      color: 'peacock-pill-inactive hover:border-[#0A6C82]',
    },
    {
      label: thyroidPrice ? `Thyroid · ${formatInr(thyroidPrice)}` : 'Thyroid',
      query: 'thyroid',
      tab: 'panels',
      panelId: 'panel-thyroid',
      color: 'peacock-pill-inactive hover:border-[#0A6C82]',
    },
    {
      label: diabetesPrice ? `Diabetes · ${formatInr(diabetesPrice)}` : 'Diabetes',
      query: 'diabetes',
      tab: 'panels',
      panelId: 'panel-diabetes',
      color: 'peacock-pill-inactive hover:border-[#0A6C82]',
    },
    {
      label: lipidPrice ? `Lipid · ${formatInr(lipidPrice)}` : 'Lipid',
      query: 'lipid',
      tab: 'panels',
      panelId: 'panel-lipid',
      color: 'peacock-pill-inactive hover:border-[#0A6C82]',
    },
    {
      label: lftPrice ? `LFT · ${formatInr(lftPrice)}` : 'LFT',
      query: 'lft',
      tab: 'panels',
      panelId: 'panel-lft',
      color: 'peacock-pill-inactive hover:border-[#0A6C82]',
    },
  ];

  const whatsappPrescriptionUrl = whatsappHref("Hello Sawariya Diagnostic, I would like to share a photo of my doctor's prescription slip to ask about test pricing and home collection.");

  return (
    <div className="relative min-h-screen min-h-[100dvh] w-full overflow-x-clip bg-[var(--surface-canvas)]">
      {/* Liquid Organic Mesh Gradient Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 mix-blend-multiply">
        <div className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-[#155E9A]/5 blur-[100px] mix-blend-multiply" />
        <div className="absolute top-[20%] right-[-10%] w-[50vw] h-[50vw] bg-[#C62828]/4 blur-[100px] mix-blend-multiply" style={{ animationDelay: '-6s' }} />
        <div className="absolute bottom-[-20%] left-[20%] w-[70vw] h-[70vw] bg-[#7A4B2A]/4 blur-[120px] mix-blend-multiply" style={{ animationDelay: '-12s' }} />
      </div>

      {/* Modular Navbar */}
      <Navbar 
        isScrolled={isScrolled}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        scrollToSection={scrollToSection}
      />

      {/* Modular Mobile Menu Drawer */}
      <MobileMenu 
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        scrollToSection={scrollToSection}
        onOpenReportModal={handleOpenReportModal}
      />

      {/* Controlled Report Assistance Modal */}
      <ReportDownloadModal
        open={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
      />

      {/* Hero Content Area */}
      <div className="relative z-10 pt-4 sm:pt-7 md:pt-9 pb-12 sm:pb-16 w-full max-w-7xl mx-auto px-0 md:px-6 lg:px-8">
        <div className="w-full rounded-none md:rounded-2xl border-x-0 md:border border-slate-200/80 bg-white/95 shadow-[0_8px_30px_rgb(15,23,42,0.05)] px-4 py-5 sm:px-6 sm:py-6 md:p-8 lg:p-9 relative overflow-hidden">
          
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-9 items-center relative z-10">
            
            {/* Left Column - Main Value Proposition (7 cols) */}
            <div className="lg:col-span-7 w-full min-w-0 space-y-4 sm:space-y-5 animate-slide-in-left">
              
              {/* Eyebrow Badge (Borderless live indicator pill) */}
              <div className="inline-flex items-center gap-2 bg-slate-100/90 border-0 px-3 sm:px-3.5 py-1.5 rounded-full max-w-full tabular-nums">
                <span className="flex h-2 w-2 relative flex-shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="min-w-0 text-[11px] sm:text-xs font-semibold tracking-tight text-slate-800 leading-tight sm:whitespace-nowrap">
                  24×7 In-House Lab • Opp. R.S. Sangwan Hospital
                </span>
              </div>

              {/* Display Headline */}
              <div className="space-y-2.5 sm:space-y-3">
                <h1 className="text-[clamp(1.75rem,1.1rem+2.25vw,2.75rem)] font-black text-slate-900 tracking-[-0.025em] leading-[1.08] break-words">
                  Blood &amp; Lab Tests
                  <br />
                  <span className="text-[#1D5B9B]">Tested On-Site</span> in{' '}
                  <span className="whitespace-nowrap">Charkhi Dadri.</span>
                </h1>
                <p className="text-sm sm:text-base text-slate-600 max-w-xl font-normal leading-[1.6]">
                  No outstation sample shipping. Published in-house prices, doorstep collection from <span className="tabular-nums">7 AM</span> across Dadri &amp; <span className="tabular-nums">185+</span> villages, and doctor-verified reports in <span className="whitespace-nowrap tabular-nums">2–12 hours</span>.
                </p>
              </div>

              {/* Search Bar */}
              <div ref={searchContainerRef} className="space-y-2.5 w-full max-w-xl relative">
                <form onSubmit={handleSearch} className="relative">
                  <div className="relative flex items-center rounded-2xl border border-slate-300/90 bg-white p-1 sm:p-1.5 shadow-2xs transition-shadow focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
                    <Search className="w-4 h-4 text-slate-600 ml-2.5 sm:ml-3 flex-shrink-0" />
                    <Input
                      type="text"
                      placeholder="Search CBC, Thyroid, Lipid..."
                      aria-label="Search tests, panels, or health conditions"
                      name="catalog-search"
                      autoComplete="off"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={showSuggestions}
                      aria-controls={showSuggestions ? 'hero-search-listbox' : undefined}
                      aria-activedescendant={activeOptionId}
                      value={searchQuery}
                      onFocus={() => {
                        setIsSearchFocused(true);
                        void loadSearchModule();
                      }}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsSearchFocused(true);
                        setActiveSuggestionIndex(-1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setIsSearchFocused(false);
                          setActiveSuggestionIndex(-1);
                          return;
                        }
                        if (e.key === 'ArrowDown' && semanticResults.length > 0) {
                          e.preventDefault();
                          setIsSearchFocused(true);
                          setActiveSuggestionIndex((prev) => (prev + 1) % semanticResults.length);
                          return;
                        }
                        if (e.key === 'ArrowUp' && semanticResults.length > 0) {
                          e.preventDefault();
                          setIsSearchFocused(true);
                          setActiveSuggestionIndex((prev) => (prev <= 0 ? semanticResults.length - 1 : prev - 1));
                          return;
                        }
                        if (e.key === 'Enter' && activeOptionItem) {
                          e.preventDefault();
                          handleSelectResult(activeOptionItem);
                        }
                      }}
                      className="ui-control border-0 shadow-none focus-visible:ring-0 text-[var(--text-primary)] font-semibold text-xs sm:text-sm bg-transparent px-2 sm:px-2.5 h-auto w-full min-w-0"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        data-ui-size="icon"
                        onClick={() => {
                          setSearchQuery('');
                          setIsSearchFocused(false);
                          setActiveSuggestionIndex(-1);
                        }}
                        aria-label="Clear search"
                        className="h-11 w-11 min-h-11 min-w-11 mr-1 flex items-center justify-center text-slate-500 hover:text-slate-700 rounded-full cursor-pointer transition-colors"
                        title="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="submit"
                      className="ui-button squircle-btn apple-pressable inline-flex items-center justify-center rounded-[12px] sm:rounded-[14px] px-3.5 sm:px-5 min-h-11 sm:min-h-12 h-auto text-xs sm:text-sm font-bold flex-shrink-0 bg-slate-900 text-white hover:bg-slate-800 border-0 shadow-xs active:scale-[0.96] cursor-pointer transition-colors"
                    >
                      <Search className="w-3.5 h-3.5 mr-1.5 hidden sm:inline shrink-0" />
                      <span className="hidden sm:inline whitespace-nowrap">Check Price</span>
                      <span className="sm:hidden whitespace-nowrap">Find</span>
                    </button>
                  </div>

                  {/* Floating Semantic Dropdown */}
                  {showSuggestions && (
                    <div
                      id="hero-search-listbox"
                      role="listbox"
                      aria-label="Semantic search suggestions"
                      className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 bg-white/95 backdrop-blur-2xl rounded-[22px] border border-slate-200/90 shadow-[0_16px_40px_-8px_rgba(16,42,67,0.18)] p-2 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[380px] overflow-y-auto"
                    >
                      <div className="px-3 py-1.5 flex items-center justify-between text-[10.5px] font-bold text-slate-600 uppercase tracking-wider border-b border-slate-100">
                        <span className="flex items-center gap-1.5 text-[#1D5B9B]">
                          <Sparkles className="w-3.5 h-3.5 text-[#1D5B9B]" />
                          Available on our lab list
                        </span>
                        <span className="tabular-nums">{semanticResults.length} {semanticResults.length === 1 ? 'match' : 'matches'}</span>
                      </div>

                      {semanticResults.length === 0 ? (
                        <div className="p-4 text-center space-y-1">
                          {isSearchPending ? (
                            <p className="text-xs font-medium text-slate-600">Searching lab catalog…</p>
                          ) : (
                            <>
                              <p className="text-xs font-bold text-slate-800">No direct match for &quot;{searchQuery}&quot;</p>
                              <p className="text-[11px] text-slate-600">
                                Press Enter to view all results or{' '}
                                <a
                                  href={whatsappHref(`Hello Sawariya Diagnostic, I searched for "${searchQuery.trim()}" and would like to ask the desk about test availability and price.`)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onMouseDown={(e) => e.preventDefault()}
                                  className="font-bold text-emerald-700 underline hover:text-emerald-800"
                                >
                                  ask the desk on WhatsApp
                                </a>
                                .
                              </p>
                            </>
                          )}
                        </div>
                      ) : (
                        semanticResults.map((item, index) => {
                          const isPanel = item.type === 'panel';
                          const isActive = index === activeSuggestionIndex;
                          const optionId = `hero-search-option-${item.type}-${item.id}`;
                          return (
                            <button
                              key={`${item.type}-${item.id}`}
                              id={optionId}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              onMouseEnter={() => setActiveSuggestionIndex(index)}
                              onClick={() => handleSelectResult(item)}
                              className={`w-full text-left p-2.5 rounded-[14px] flex items-center justify-between gap-2.5 transition-all cursor-pointer group active:scale-[0.98] ${
                                isActive ? 'bg-blue-50/90 ring-1 ring-[#1D5B9B]/30' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5 border-0 ${
                                  isPanel ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-[#1D5B9B]'
                                }`}>
                                  {isPanel ? <Layers className="w-4 h-4" /> : <TestTube className="w-4 h-4" />}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1D5B9B] transition-colors truncate">
                                      {item.name}
                                    </span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border-0 shrink-0 ${
                                      isPanel ? 'bg-amber-50 text-amber-900' : 'bg-blue-50 text-[#1D5B9B]'
                                    }`}>
                                      {isPanel ? 'Health Profile' : 'Individual Test'}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 truncate mt-0.5">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0 flex items-center gap-2">
                                <div>
                                  <span className="text-xs font-black text-slate-900 block tabular-nums">
                                    {formatInr(item.price)}
                                  </span>
                                  {item.matchReason && (
                                    <span className="text-[10px] font-semibold text-[#1D5B9B] block">
                                      {item.matchReason}
                                    </span>
                                  )}
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-[#1D5B9B] group-hover:translate-x-0.5 transition-all shrink-0" />
                              </div>
                            </button>
                          );
                        })
                      )}

                      {/* Footer row */}
                      <div className="p-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                        <span>Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-800 border border-slate-200">Enter</kbd> to search full catalog</span>
                        <button
                          type="button"
                          onClick={handleSearch}
                          className="text-[#1D5B9B] hover:underline font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                        >
                          <span>View all results</span>
                          <span>➔</span>
                        </button>
                      </div>
                    </div>
                  )}
                </form>

                {/* Popular price-anchored quick chips: horizontal scroll with right-edge fade on mobile, single row on tablet/desktop */}
                <div className="relative w-full max-w-full">
                  <div className="flex items-center gap-1.5 overflow-x-auto md:overflow-x-auto lg:overflow-visible md:flex-nowrap pb-1 pt-0.5 pr-9 md:pr-0 w-full max-w-full scrollbar-none text-xs">
                    <span className="font-bold text-slate-600 mr-0.5 text-[11px] uppercase tracking-wider whitespace-nowrap shrink-0">Popular:</span>
                    {quickSearchTags.map((tag) => (
                      <button
                        key={tag.label}
                        type="button"
                        onClick={() => handleQuickTagClick(tag)}
                        aria-label={`Search ${tag.label}`}
                        className="ui-control-button squircle-btn apple-pressable h-auto min-h-11 px-2.5 rounded-xl border border-slate-200/90 bg-white hover:border-blue-600 hover:bg-blue-50/50 text-[11px] font-semibold text-slate-800 hover:text-[#1D5B9B] transition-surface duration-200 active:scale-[0.96] cursor-pointer inline-flex items-center whitespace-nowrap shrink-0 tabular-nums"
                      >
                        {tag.label}
                      </button>
                    ))}
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-0 bottom-1 w-10 bg-gradient-to-l from-white/95 via-white/80 to-transparent md:hidden"
                  />
                </div>
              </div>

              {/* Strict 2-CTA Hierarchy + Risk-Reversal Copy + Inline Coverage Link */}
              <div className="space-y-2.5 pt-1 w-full max-w-xl">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full">
                  <Button
                    id="hero-primary-cta"
                    size="xl"
                    className="btn-primary squircle-btn apple-pressable w-full sm:w-auto action-button min-h-12 h-auto px-5 sm:px-6 text-xs sm:text-sm font-bold rounded-[14px] shadow-sm hover:shadow-md active:scale-[0.96] min-w-0"
                    onClick={openHomeBookingForm}
                  >
                    <span className="whitespace-nowrap">Book Home Collection</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 shrink-0" />
                  </Button>

                  {whatsappPrescriptionUrl && (
                    <a
                      href={whatsappPrescriptionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Send prescription for quote on WhatsApp"
                      className="ui-button squircle-btn apple-pressable w-full sm:w-auto min-h-12 h-auto px-4 sm:px-5 py-3 text-xs sm:text-sm font-bold rounded-[14px] inline-flex items-center justify-center gap-2 border-2 border-emerald-700 bg-white text-emerald-700 hover:bg-emerald-50 hover:border-emerald-800 hover:text-emerald-800 active:scale-[0.96] transition-colors cursor-pointer min-w-0"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span className="whitespace-nowrap">Send Prescription for Quote</span>
                    </a>
                  )}
                </div>

                <p className="text-xs text-slate-600 font-medium leading-[1.6]">
                  Pay after collection (Cash / UPI) • Sealed single-use vacutainers • OTP-verified online report download
                </p>
                <p className="text-[11px] text-slate-600 leading-[1.5]">
                  Prescription photos sent on WhatsApp are used solely for test quoting and deleted within 30 days.
                </p>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-coverage'))}
                  className="inline-flex items-center gap-1.5 min-h-11 py-1 -my-1 text-xs sm:text-sm font-semibold text-[#1D5B9B] hover:text-blue-800 hover:underline underline-offset-4 transition-colors cursor-pointer group text-left tabular-nums"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Check doorstep coverage across Dadri &amp; 185+ villages</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>

              {/* Cohesive Clinical Blue/Slate Trust Micro-Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-3.5 border-t border-slate-100 w-full max-w-xl">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center border-0 flex-shrink-0">
                    <Clock className="w-4 h-4 text-[#1D5B9B]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-xs sm:text-sm leading-snug whitespace-nowrap tabular-nums">Reports in 2–12 hrs</p>
                    <p className="text-[11px] text-slate-600 leading-snug whitespace-nowrap tabular-nums">Routine CBC in 2–4 hrs</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center border-0 flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-slate-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-xs sm:text-sm leading-snug whitespace-nowrap">Loharu Rd Hub</p>
                    <p className="text-[11px] text-slate-600 leading-snug whitespace-nowrap tabular-nums">Lab open 24×7</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-coverage'))}
                  aria-label="Check home collection service areas across Charkhi Dadri, NCR, and villages"
                  className="min-h-11 w-full flex items-center gap-2 sm:gap-2.5 min-w-0 text-left rounded-xl p-1 -m-1 hover:bg-blue-50/70 transition-colors cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-50 group-hover:bg-blue-100/80 flex items-center justify-center border-0 flex-shrink-0 transition-colors">
                    <ShieldCheck className="w-4 h-4 text-[#1D5B9B]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 group-hover:text-[#1D5B9B] text-xs sm:text-sm leading-snug whitespace-nowrap transition-colors">Doorstep Care</p>
                    <p className="text-[11px] text-slate-600 leading-snug whitespace-nowrap tabular-nums">Dadri &amp; 185+ places</p>
                  </div>
                </button>
              </div>

            </div>

            {/* Interactive Featured Clinical Panels Quick-Pick */}
            <div className="lg:col-span-5 relative flex items-center justify-center mt-6 lg:mt-0 w-full min-w-0">
              <div className="relative w-full max-w-2xl lg:max-w-[460px] mx-auto min-w-0">
                <section
                  aria-labelledby="most-booked-tests-heading"
                  className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgb(15,23,42,0.05)] p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div className="min-w-0">
                      <h2
                        id="most-booked-tests-heading"
                        className="text-base sm:text-lg font-bold tracking-[-0.02em] text-slate-900 leading-tight"
                      >
                        Most Booked Tests
                      </h2>
                      <p className="text-xs font-medium text-slate-600 mt-0.5">
                        Published in-house rates
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50/90 border-0 px-2.5 py-1 text-xs font-medium text-[#1D5B9B] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                      Transparent Pricing
                    </span>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {HERO_FEATURED_PANEL_IDS.map((panelId) => {
                      const panel = panelsById.get(panelId);
                      if (!panel) return null;
                      const added = isPanelSelected(panel.id);
                      const displayName =
                        panel.id === 'panel-hemogram' && panel.shortCode
                          ? `${panel.name} (${panel.shortCode})`
                          : panel.name;
                      const summaryLabel = getPanelSummaryLabel(panel);
                      const fastingLabel = getPanelFastingLabel(panel);
                      return (
                        <li
                          key={panel.id}
                          className="py-3.5 px-2 -mx-2 rounded-xl hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveDetailPanel(panel)}
                            className="text-left group cursor-pointer flex-1 min-w-0 min-h-[44px] py-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                          >
                            <span className="block text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-[#1D5B9B] transition-colors">
                              {displayName}
                            </span>
                            <span className="mt-1 flex flex-col sm:flex-row sm:items-center sm:gap-1.5 text-[13px] font-medium text-slate-600 tabular-nums">
                              <span>{summaryLabel}</span>
                              <span className="hidden sm:inline text-slate-500" aria-hidden="true">•</span>
                              <span className="whitespace-nowrap">{formatReportTurnaround(panel.turnaroundEstimate)}</span>
                            </span>
                            {fastingLabel && (
                              <span className="inline-flex items-center mt-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border-0 px-2 py-0.5 rounded">
                                {fastingLabel}
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                            <div className="tabular-nums text-right min-w-[68px] shrink-0">
                              <span className="text-[0.85em] font-medium text-slate-600 mr-0.5" aria-hidden="true">₹</span>
                              <span className="text-[17px] font-bold text-slate-900">
                                {panel.transparentPrice.toLocaleString('en-IN')}
                              </span>
                              <span className="sr-only">{panel.transparentPrice} rupees</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => togglePanel(panel.id)}
                              aria-pressed={added}
                              aria-label={
                                added
                                  ? `Remove ${displayName} from booking`
                                  : `Add ${displayName}, ${panel.transparentPrice} rupees`
                              }
                              className={`squircle-btn apple-pressable inline-flex items-center justify-center gap-1 min-w-[88px] min-h-[44px] sm:min-h-[38px] px-3 rounded-lg text-sm font-semibold transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                                added
                                  ? 'border border-emerald-700 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                                  : 'border border-slate-300 bg-white text-slate-800 hover:border-[#1D5B9B] hover:text-[#1D5B9B] hover:bg-blue-50/50'
                              }`}
                            >
                              {added ? (
                                <>
                                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span>Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-3 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                    {selectedCount === 0 ? (
                      <>
                        <p className="text-xs font-medium text-slate-600 leading-snug" aria-live="polite">
                          No hidden visit fees <span className="text-slate-500" aria-hidden="true">•</span> OTP-verified report download
                        </p>
                        <button
                          type="button"
                          onClick={() => scrollToSection('tests')}
                          className="inline-flex items-center gap-1 min-h-[44px] px-1 text-sm font-semibold text-[#1D5B9B] hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                        >
                          <span>All 12 panels</span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="min-w-0 flex flex-col gap-0.5" aria-live="polite">
                          <span className="text-sm font-semibold text-slate-900 tabular-nums leading-tight">
                            {selectedCount} {selectedCount === 1 ? 'test' : 'tests'} · {formatInr(selectedTotal)}
                          </span>
                          <div className="flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => scrollToSection('tests')}
                              className="font-medium text-[#1D5B9B] hover:text-blue-800 hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                            >
                              All panels
                            </button>
                            <span className="text-slate-500" aria-hidden="true">•</span>
                            <button
                              type="button"
                              onClick={clearRequest}
                              className="font-medium text-slate-600 hover:text-slate-900 hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={openHomeBookingForm}
                          className="squircle-btn apple-pressable inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] px-3.5 py-2 text-sm font-semibold text-white shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2"
                        >
                          <span>Book Selected</span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </section>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Panel Parameter Breakdown Modal */}
      <ClinicalPanelDetailModal
        panel={activeDetailPanel}
        isOpen={activeDetailPanel !== null}
        onClose={() => setActiveDetailPanel(null)}
      />
    </div>
  );
}
