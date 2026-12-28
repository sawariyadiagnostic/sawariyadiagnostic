'use client';

import { useState, useEffect, useRef, useDeferredValue } from 'react';
import { Search, CheckCircle2, Clock, ArrowRight, ShieldCheck, Camera, Layers, TestTube, Sparkles, ChevronRight, X, Plus, Check, MapPin } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Navbar } from './layout/Navbar';
import { MobileMenu } from './layout/MobileMenu';
import { ReportDownloadModal } from './ui/ReportDownloadModal';
import { Logo } from './ui/Logo';
import { whatsappHref } from '@/config/site';
import { dispatchCatalogSearch } from '@/lib/catalog-events';
import { clinicalPanels, panelsById } from '@/data/clinicalPanelManifest';
import { useRequisition } from './requisition/RequisitionContext';
import type { SemanticSearchResult } from '@/lib/search-fuse';
import { formatInr } from '@/lib/utils';

type SearchFuseModule = typeof import('@/lib/search-fuse');
const HERO_FEATURED_PANEL_IDS = ['panel-hemogram', 'panel-thyroid', 'panel-diabetes'] as const;

export function Hero() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [semanticResults, setSemanticResults] = useState<SemanticSearchResult[]>([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchModuleRef = useRef<Promise<SearchFuseModule> | null>(null);
  const { isPanelSelected, togglePanel } = useRequisition();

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

  const handleOpenReportModal = () => {
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
      setTimeout(() => setIsReportModalOpen(true), 200);
    } else {
      setIsReportModalOpen(true);
    }
  };

  const quickSearchTags: QuickSearchTag[] = [
    { label: 'CBC Blood Count', query: 'cbc', tab: 'panels', panelId: 'panel-hemogram', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
    { label: 'Thyroid (T3 T4 TSH)', query: 'thyroid', tab: 'panels', panelId: 'panel-thyroid', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
    { label: 'Vitamin D3 & B12', query: 'vitamin', tab: 'tests', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
    { label: 'Lipid (Cholesterol)', query: 'lipid', tab: 'panels', panelId: 'panel-lipid', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
    { label: 'HbA1c Diabetes', query: 'hba1c', tab: 'panels', panelId: 'panel-diabetes', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
    { label: 'Liver (LFT)', query: 'lft', tab: 'panels', panelId: 'panel-lft', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
    { label: 'Kidney (KFT)', query: 'kft', tab: 'panels', panelId: 'panel-kft', color: 'peacock-pill-inactive hover:border-[#0A6C82]' },
  ];

  const whatsappPrescriptionUrl = whatsappHref("Hello Sawariya Diagnostic, I would like to share a photo of my doctor's prescription slip to ask about test pricing and home collection.");

  return (
    <div className="relative min-h-screen min-h-[100dvh] w-full overflow-hidden bg-[var(--surface-canvas)]">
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
      <div className="relative z-10 pt-[clamp(7.5rem,6.5rem+3vw,8.5rem)] pb-[clamp(2rem,1.5rem+2.5vw,3.5rem)] fluid-container">
        <div className="w-full glass-card ui-panel p-[clamp(1rem,3vw,2.25rem)] border border-white/60 relative overflow-hidden">
          
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-center relative z-10">
            
            {/* Left Column - Main Value Proposition (7 cols) */}
            <div className="lg:col-span-7 w-full min-w-0 space-y-4 sm:space-y-5 animate-slide-in-left">
              
              {/* Apple Pill Badge */}
              <div className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-md border border-white/40 px-3.5 py-1.5 rounded-[16px] sm:rounded-full shadow-[0_2px_12px_rgba(0,0,0,0.04)] max-w-full">
                <span className="flex h-2 w-2 relative flex-shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C62828] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#155E9A]"></span>
                </span>
                <span className="min-w-0 text-[10.5px] sm:text-[11.5px] md:text-xs font-bold tracking-tight text-slate-800 text-wrap leading-tight">
                  Home collection: 07:00 AM–07:00 PM <span className="text-slate-400">•</span> <span className="text-[#7A4B2A]">Lab open 24*7</span>
                </span>
              </div>

              {/* Display Headline */}
              <div className="space-y-2 sm:space-y-3">
                <h1 className="text-[clamp(1.85rem,1.25rem+3vw,3.35rem)] font-black text-[#1D1D1F] tracking-tight leading-[1.08] break-words">
                  Precision Pathology.
                  <br />
                  <span className="bg-clip-text text-transparent bg-[image:var(--brand-spectrum)]">
                    Trusted Diagnostics in Charkhi Dadri.
                  </span>
                </h1>
                <p className="text-sm sm:text-base md:text-lg text-slate-700 max-w-xl font-medium leading-relaxed">
                  Transparent test pricing, home sample collection across Charkhi Dadri &amp; 185+ towns &amp; villages (07:00 AM–07:00 PM), and reports verified within 12 hours.
                </p>
              </div>

              {/* Clean Apple-Optimized Search Bar inside Glass */}
              <div ref={searchContainerRef} className="space-y-2.5 w-full max-w-xl relative">
                <form onSubmit={handleSearch} className="relative">
                  <div className="peacock-search-input relative flex items-center rounded-[20px] sm:rounded-[24px] p-1 sm:p-1.5 duration-300">
                    <Search className="w-4 h-4 text-[#0A6C82] ml-2.5 sm:ml-3 flex-shrink-0" />
                    <Input
                      type="text"
                      placeholder="Ask about an individual test…"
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
                    <Button 
                      type="submit" 
                      className="action-button btn-peacock-iris squircle-btn apple-pressable rounded-[16px] sm:rounded-[18px] px-3 sm:px-6 min-h-11 sm:min-h-12 h-auto text-xs sm:text-sm font-bold flex-shrink-0 active:scale-[0.96] cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5 mr-1 hidden sm:inline" />
                      <span className="hidden min-[380px]:inline">Ask the lab</span>
                      <span className="min-[380px]:hidden">Ask</span>
                    </Button>
                  </div>

                  {/* Floating Semantic Dropdown */}
                  {showSuggestions && (
                    <div
                      id="hero-search-listbox"
                      role="listbox"
                      aria-label="Semantic search suggestions"
                      className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 bg-white/95 backdrop-blur-2xl rounded-[22px] border border-slate-200/90 shadow-[0_16px_40px_-8px_rgba(16,42,67,0.18)] p-2 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[380px] overflow-y-auto"
                    >
                      <div className="px-3 py-1.5 flex items-center justify-between text-[10.5px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                        <span className="flex items-center gap-1.5 text-[#0A6C82]">
                          <Sparkles className="w-3.5 h-3.5 text-[#0A6C82]" />
                          Available on our lab list
                        </span>
                        <span>{semanticResults.length} {semanticResults.length === 1 ? 'match' : 'matches'}</span>
                      </div>

                      {semanticResults.length === 0 ? (
                        <div className="p-4 text-center space-y-1">
                          {isSearchPending ? (
                            <p className="text-xs font-medium text-slate-500">Searching lab catalog…</p>
                          ) : (
                            <>
                              <p className="text-xs font-bold text-slate-700">No direct match for &quot;{searchQuery}&quot;</p>
                              <p className="text-[11px] text-slate-500">
                                Press Enter to view all results or{' '}
                                <a
                                  href={whatsappHref(`Hello Sawariya Diagnostic, I searched for "${searchQuery.trim()}" and would like to ask the desk about test availability and price.`)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onMouseDown={(e) => e.preventDefault()}
                                  className="font-bold text-[#04724D] underline hover:text-[#035439]"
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
                                isActive ? 'bg-cyan-50/90 ring-1 ring-[#0A6C82]/30' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5 ${
                                  isPanel ? 'bg-amber-50 text-amber-800 border border-amber-200/80' : 'bg-cyan-50 text-[#0A6C82] border border-cyan-200/80'
                                }`}>
                                  {isPanel ? <Layers className="w-4 h-4" /> : <TestTube className="w-4 h-4" />}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs sm:text-sm font-bold text-[#102A43] group-hover:text-[#0A6C82] transition-colors truncate">
                                      {item.name}
                                    </span>
                                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border shrink-0 ${
                                      isPanel ? 'bg-amber-100/70 text-amber-900 border-amber-200' : 'bg-teal-50 text-teal-800 border-teal-200'
                                    }`}>
                                      {isPanel ? 'Health Profile' : 'Individual Test'}
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] text-slate-500 truncate mt-0.5">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0 flex items-center gap-2">
                                <div>
                                  <span className="text-xs font-black text-[#102A43] block">
                                    {formatInr(item.price)}
                                  </span>
                                  {item.matchReason && (
                                    <span className="text-[9px] font-semibold text-[#0A6C82] block">
                                      {item.matchReason}
                                    </span>
                                  )}
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0A6C82] group-hover:translate-x-0.5 transition-all shrink-0" />
                              </div>
                            </button>
                          );
                        })
                      )}

                      {/* Footer row */}
                      <div className="p-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-700 border">Enter</kbd> to search full catalog</span>
                        <button
                          type="button"
                          onClick={handleSearch}
                          className="text-[#155E9A] hover:underline font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                        >
                          <span>View all results</span>
                          <span>➔</span>
                        </button>
                      </div>
                    </div>
                  )}
                </form>

                {/* Quick search suggestion pills: horizontal scroll on mobile, wrapped on desktop */}
                <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-1 pt-0.5 w-full max-w-full scrollbar-none text-xs">
                  <span className="font-bold text-slate-500 mr-1 text-[11px] uppercase tracking-wider whitespace-nowrap flex-shrink-0">Ask about:</span>
                  {quickSearchTags.map((tag) => (
                    <button
                      key={tag.label}
                      type="button"
                      onClick={() => handleQuickTagClick(tag)}
                      aria-label={`Ask about ${tag.label}`}
                      className={`ui-control-button squircle-btn apple-pressable h-auto min-h-11 px-3 rounded-[14px] ${tag.color} shadow-[inset_0_1px_0_0_#FFFFFF,0_2px_8px_rgba(0,0,0,0.04)] text-[10.5px] sm:text-[11px] font-bold text-slate-700 hover:text-[#0A6C82] transition-surface duration-200 active:scale-[0.96] cursor-pointer inline-flex items-center whitespace-nowrap flex-shrink-0`}
                    >
                      {tag.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons: Primary & Secondary */}
              {/* Action Buttons: Primary, Secondary & Instant Prescription Photo */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3.5 pt-1 w-full max-w-xl flex-wrap">
                <Button
                  size="xl"
                  className="btn-primary squircle-btn apple-pressable w-full sm:w-auto action-button min-h-12 h-auto px-5 sm:px-7 text-xs sm:text-sm font-bold rounded-[16px] shadow-md hover:shadow-lg active:scale-[0.96] min-w-0"
                  onClick={() => scrollToSection('home-collection')}
                >
                  <span>Request home collection</span>
                  <ArrowRight className="w-4 h-4 ml-1.5 shrink-0" />
                </Button>

                <Button
                  size="xl"
                  variant="outline"
                  className="btn-outline squircle-btn apple-pressable w-full sm:w-auto action-button min-h-12 h-auto px-5 sm:px-7 text-xs sm:text-sm font-bold rounded-[16px] active:scale-[0.96] min-w-0"
                  onClick={() => scrollToSection('tests')}
                >
                  <span>Ask about individual tests</span>
                </Button>

                {whatsappPrescriptionUrl && (
                  <Button
                    asChild
                    size="xl"
                    className="btn-secondary squircle-btn apple-pressable w-full sm:w-auto action-button min-h-12 h-auto px-4 sm:px-5 text-xs sm:text-sm font-bold text-white rounded-[16px] active:scale-[0.96] min-w-0 shadow-sm"
                  >
                    <a
                      href={whatsappPrescriptionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Send doctor prescription photo on WhatsApp"
                    >
                      <Camera className="w-4 h-4 mr-1.5 shrink-0" />
                      <span>Send prescription photo</span>
                    </a>
                  </Button>
                )}

                <Button
                  type="button"
                  size="xl"
                  variant="outline"
                  onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-coverage'))}
                  className="btn-outline squircle-btn apple-pressable w-full sm:w-auto action-button min-h-11 h-auto px-4 sm:px-5 text-xs sm:text-sm font-bold rounded-[16px] active:scale-[0.96] min-w-0"
                >
                  <MapPin className="w-4 h-4 mr-1.5 text-[#155E9A] shrink-0" />
                  <span>Check Your Village / City</span>
                </Button>
              </div>

              {/* Apple Health Trust Micro-Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-3.5 border-t border-black/[0.06] w-full max-w-xl">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[12px] bg-blue-50 flex items-center justify-center border border-blue-200/80 flex-shrink-0">
                    <Clock className="w-4 h-4 text-blue-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">Reports within 12 hrs</p>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 leading-snug">Routine CBC in 2–4 hrs</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[12px] bg-green-50 flex items-center justify-center border border-green-200/80 flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">Loharu Rd Hub</p>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 leading-snug">Lab open 24*7</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-coverage'))}
                  aria-label="Check home collection service areas across Charkhi Dadri, NCR, and villages"
                  className="min-h-11 w-full flex items-center gap-2 sm:gap-2.5 min-w-0 text-left rounded-[12px] p-1 -m-1 hover:bg-blue-50/70 transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[12px] bg-[#F8FAFC] group-hover:bg-blue-100/70 flex items-center justify-center border border-slate-200 flex-shrink-0 transition-colors">
                    <ShieldCheck className="w-4 h-4 text-[#7A4B2A]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 group-hover:text-[#155E9A] text-xs sm:text-sm leading-snug transition-colors">Doorstep Care</p>
                    <p className="text-[10px] sm:text-[11px] text-slate-600 leading-snug">Dadri &amp; 185+ places</p>
                  </div>
                </button>
              </div>

            </div>

            {/* Interactive Featured Clinical Panels Quick-Pick */}
            <div className="lg:col-span-5 relative flex items-center justify-center mt-6 lg:mt-0 w-full min-w-0">
              <div className="relative w-full max-w-full sm:max-w-[440px] mx-auto min-w-0">
                <div className="absolute -inset-1.5 bg-gradient-to-tr from-[#155E9A]/20 via-[#C62828]/15 to-[#C62828]/15 rounded-[34px] blur-2xl opacity-70 pointer-events-none" />

                <div className="relative bg-white/95 backdrop-blur-2xl rounded-[22px] sm:rounded-[27px] border border-slate-200/80 shadow-[0_20px_50px_rgba(0,0,0,0.08)] p-4 sm:p-5 space-y-3 overflow-hidden">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="min-w-0">
                      <Logo variant="horizontal" size="xs" showTagline={true} />
                      <p className="text-[10.5px] text-slate-600 mt-0.5 font-semibold">Charkhi Dadri Central Hub</p>
                    </div>
                    <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-blue-200 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-blue-700 shrink-0" /> Transparent Pricing
                    </span>
                  </div>

                  <div className="space-y-2">
                    {HERO_FEATURED_PANEL_IDS.map((panelId) => {
                      const panel = panelsById.get(panelId);
                      if (!panel) return null;
                      const added = isPanelSelected(panel.id);
                      return (
                        <div
                          key={panel.id}
                          className="apple-squircle-inner rounded-[16px] bg-slate-50/90 border border-slate-200/80 p-3 flex items-center justify-between gap-3 transition-colors hover:border-[#155E9A]/40"
                        >
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => {
                                dispatchCatalogSearch({ query: '', tab: 'panels', panelId: panel.id });
                                scrollToSection('tests');
                              }}
                              className="text-left group cursor-pointer block w-full min-w-0"
                            >
                              <span className="font-bold text-[#102A43] group-hover:text-[#155E9A] text-xs sm:text-sm block truncate transition-colors">
                                {panel.name}
                              </span>
                            </button>
                            <div className="flex items-center gap-2 text-[11px] text-slate-600 mt-0.5 flex-wrap">
                              <span className="font-semibold text-slate-700">{panel.parameters.length} parameters</span>
                              <span className="text-slate-300">•</span>
                              <span>{panel.turnaroundEstimate}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-heading text-sm sm:text-base font-black text-[#102A43] tabular-nums">
                              {formatInr(panel.transparentPrice)}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => togglePanel(panel.id)}
                              aria-label={added ? `Remove ${panel.name} from request` : `Add ${panel.name} to request`}
                              className={`squircle-btn apple-pressable min-h-11 min-w-11 px-3 rounded-[12px] text-xs font-bold cursor-pointer ${
                                added ? 'btn-specular-emerald text-white' : 'action-isolated-primary'
                              }`}
                            >
                              {added ? (
                                <>
                                  <Check className="w-3.5 h-3.5 mr-1 shrink-0" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5 mr-1 shrink-0" />
                                  <span>Add</span>
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-700 shrink-0" />
                      <span>Reports verified within 12 hours.</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => scrollToSection('tests')}
                      className="text-[#155E9A] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer min-h-11 px-1"
                    >
                      <span>All 12 panels</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
