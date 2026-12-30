import { useDeferredValue, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { whatsappHref } from '@/config/site';
import {
  BRANCH_EXPANSION_NOTICE,
  CATCHMENT_LOCATIONS,
  CENTRAL_LAB_HUB,
  CORRIDOR_TABS,
  MAJOR_CITIES,
  OUTSTATION_COLLECTION_POLICY,
  checkCoverageMatch,
  type CatchmentLocation,
  type CorridorId,
  type CoverageCity,
} from '@/data/serviceCoverage';
import { formatInr } from '@/lib/utils';
import { useRequisition } from '@/components/requisition/requisition-store';

export interface CoverageCheckerProps {
  variant?: 'dark' | 'light';
  embedded?: boolean;
  defaultExpanded?: boolean;
  initialQuery?: string;
  onActionNavigate?: () => void;
}

const INITIAL_VISIBLE_VILLAGES = 12;
const VISIBLE_VILLAGES_STEP = 36;

export function CoverageChecker({
  variant = 'light',
  embedded = false,
  defaultExpanded = false,
  initialQuery = '',
  onActionNavigate,
}: CoverageCheckerProps) {
  const isDark = variant === 'dark';
  const { selectedPanels, selectedTests } = useRequisition();
  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query);
  const [selectedCorridor, setSelectedCorridor] = useState<'all' | CorridorId>('all');
  const [selectedVillage, setSelectedVillage] = useState<CatchmentLocation | null>(null);
  const [selectedCity, setSelectedCity] = useState<CoverageCity | null>(null);
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(defaultExpanded);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_VILLAGES);

  const subtotalInr = useMemo(
    () =>
      selectedPanels.reduce((sum, panel) => sum + panel.transparentPrice, 0) +
      selectedTests.reduce((sum, test) => sum + test.price, 0),
    [selectedPanels, selectedTests],
  );

  const hasSelection = selectedPanels.length + selectedTests.length > 0;

  const activeQuery = useMemo(() => {
    if (deferredQuery.trim()) return deferredQuery;
    if (selectedVillage) return selectedVillage.name;
    if (selectedCity) return selectedCity.name;
    return '';
  }, [deferredQuery, selectedVillage, selectedCity]);

  const matchResult = useMemo(
    () => checkCoverageMatch(activeQuery, hasSelection ? subtotalInr : undefined),
    [activeQuery, hasSelection, subtotalInr],
  );

  const corridorCounts = useMemo(() => {
    const counts: Record<string, number> = { all: CATCHMENT_LOCATIONS.length };
    for (const loc of CATCHMENT_LOCATIONS) {
      counts[loc.corridor] = (counts[loc.corridor] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredLocations = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase();
    return CATCHMENT_LOCATIONS.filter((loc) => {
      const matchesCorridor = selectedCorridor === 'all' || loc.corridor === selectedCorridor;
      const matchesQuery =
        !normalized ||
        loc.name.toLowerCase().includes(normalized) ||
        loc.corridor.toLowerCase().includes(normalized);
      return matchesCorridor && matchesQuery;
    });
  }, [selectedCorridor, deferredQuery]);

  const visibleLocations = useMemo(
    () => filteredLocations.slice(0, visibleCount),
    [filteredLocations, visibleCount],
  );

  const isDirectoryVisible =
    isDirectoryOpen || deferredQuery.trim().length > 0 || selectedCorridor !== 'all';

  const showBranchNotice =
    Boolean(matchResult.branchNotice) ||
    selectedCorridor === 'Mahendragarh Corridor' ||
    selectedCorridor === 'Narnaul Corridor';

  const whatsappUrl = whatsappHref(matchResult.whatsappMessage);

  const surface = {
    card: embedded
      ? 'space-y-4 text-slate-900'
      : isDark
        ? 'glass-panel-dark rounded-2xl p-5 sm:p-6 space-y-4 border border-white/15 text-white'
        : 'rounded-2xl p-5 sm:p-6 space-y-4 bg-slate-50/70 border border-slate-200/80 text-slate-900',
    badgeEyebrow: isDark
      ? 'inline-flex items-center gap-1.5 text-xs font-bold text-teal-300 uppercase tracking-wider mb-1'
      : 'inline-flex items-center gap-1.5 text-xs font-bold text-[#1D5B9B] uppercase tracking-wider mb-1',
    heading: isDark
      ? 'text-base sm:text-lg md:text-xl font-bold text-white tracking-tight'
      : 'text-base sm:text-lg font-extrabold text-slate-900 tracking-tight',
    subtext: isDark
      ? 'text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl'
      : 'text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-[1.5]',
    inputWrap: embedded ? 'w-full relative' : 'w-full md:w-[340px] lg:w-[380px] relative shrink-0',
    input: isDark
      ? 'ui-control w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl bg-white/10 border border-white/25 text-base sm:text-sm text-white placeholder-slate-300 focus-visible:outline-none focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400/30 transition-colors'
      : 'ui-control w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl bg-white border border-slate-300 text-base sm:text-sm text-slate-900 placeholder-slate-500 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20 transition-colors shadow-2xs',
    clearBtn: isDark
      ? 'absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 min-h-11 min-w-11 flex items-center justify-center text-slate-300 hover:text-white rounded-full transition-colors cursor-pointer'
      : 'absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 min-h-11 min-w-11 flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-full transition-colors cursor-pointer',
    sectionLabel: isDark
      ? 'text-[11px] font-bold uppercase tracking-wider text-slate-300'
      : 'text-[11px] font-bold uppercase tracking-wider text-slate-600',
    tablist: isDark
      ? 'flex gap-1.5 p-1 rounded-xl bg-white/[0.05] border border-white/10 items-center overflow-x-auto scroll-smooth overscroll-x-contain touch-pan-x scrollbar-none'
      : 'flex gap-1.5 p-1 rounded-xl bg-white border border-slate-200/80 items-center overflow-x-auto scroll-smooth overscroll-x-contain touch-pan-x scrollbar-none',
    policyBox: isDark
      ? 'rounded-xl px-3.5 py-2.5 bg-cyan-950/50 border border-teal-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2'
      : 'rounded-xl px-3.5 py-2.5 bg-blue-50/80 border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2',
  };

  return (
    <div
      className={surface.card}
      data-coverage-checker="true"
      data-outstation-min-inr={String(OUTSTATION_COLLECTION_POLICY.minimumOrderInr)}
    >
      {/* Header & Instant Search */}
      <div className={embedded ? '' : 'flex flex-col md:flex-row md:items-center justify-between gap-3.5'}>
        {!embedded && (
          <div>
            <div className={surface.badgeEyebrow}>
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Service Coverage &amp; Routes</span>
            </div>
            <h3 className={surface.heading}>
              Check Doorstep Home Collection in Your Village or City
            </h3>
            <p className={surface.subtext}>
              Central 24×7 hub in {CENTRAL_LAB_HUB.locality} with morning routes across <span className="whitespace-nowrap">185+</span> towns &amp; villages, plus <span className="whitespace-nowrap tabular-nums">₹1,000+</span> outstation visits across Haryana, Delhi &amp; Rajasthan.
            </p>
          </div>
        )}

        <div className={surface.inputWrap}>
          <Search
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-teal-300' : 'text-[#1D5B9B]'}`}
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedVillage(null);
              setSelectedCity(null);
              setVisibleCount(INITIAL_VISIBLE_VILLAGES);
            }}
            placeholder="Search village, town, or city..."
            aria-label="Search city, village, or state for home sample collection"
            className={surface.input}
          />
          {query && (
            <button
              type="button"
              data-ui-size="icon"
              onClick={() => {
                setQuery('');
                setSelectedVillage(null);
                setSelectedCity(null);
                setVisibleCount(INITIAL_VISIBLE_VILLAGES);
              }}
              aria-label="Clear coverage search"
              className={surface.clearBtn}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Outstation & Local Rule Strip */}
      <div className={surface.policyBox} data-outstation-policy="true">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border-0 ${
              isDark
                ? 'bg-teal-400/20 text-teal-200'
                : 'bg-[#1D5B9B] text-white'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>Haryana • Delhi • Rajasthan</span>
          </span>
          <p className={`text-xs ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            Dadri hub: no minimum · Outstation extended home collection on <strong className="whitespace-nowrap tabular-nums">{formatInr(OUTSTATION_COLLECTION_POLICY.minimumOrderInr)}+</strong> orders
          </p>
        </div>

        <div className="shrink-0">
          {hasSelection ? (
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-lg border-0 tabular-nums inline-block ${
                subtotalInr >= OUTSTATION_COLLECTION_POLICY.minimumOrderInr
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'bg-emerald-50 text-emerald-800'
                  : isDark
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-amber-50 text-amber-900'
              }`}
            >
              {subtotalInr >= OUTSTATION_COLLECTION_POLICY.minimumOrderInr
                ? `Selected: ${formatInr(subtotalInr)} • Qualifies`
                : `Selected: ${formatInr(subtotalInr)} • Add ${formatInr(OUTSTATION_COLLECTION_POLICY.minimumOrderInr - subtotalInr)} for outstation`}
            </span>
          ) : (
            <span className={`text-[11px] font-semibold ${isDark ? 'text-teal-200' : 'text-[#1D5B9B]'}`}>
              Type your location above or pick a hub below
            </span>
          )}
        </div>
      </div>

      {/* Live Match Result Banner */}
      {activeQuery.trim().length > 0 && (
        <div
          role="status"
          aria-live="polite"
          data-coverage-match-banner="true"
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-all ${
            isDark
              ? 'bg-slate-900/90 border-teal-400/45 text-white'
              : 'bg-white border-blue-200 text-slate-900 shadow-xs'
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {matchResult.matched ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${isDark ? 'text-teal-300' : 'text-emerald-700'}`} />
              ) : (
                <Info className={`w-4 h-4 shrink-0 ${isDark ? 'text-amber-300' : 'text-amber-700'}`} />
              )}
              <span className="font-extrabold text-sm">
                {matchResult.matched
                  ? `${matchResult.label} — ${matchResult.corridor}`
                  : 'Not listed by name'}
              </span>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border-0 ${
                  matchResult.minOrderInr > 0
                    ? isDark
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-amber-50 text-amber-900'
                    : isDark
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {matchResult.minOrderInr > 0
                  ? `Outstation Min. ${formatInr(matchResult.minOrderInr)}+`
                  : 'Local Hub Catchment'}
              </span>
            </div>

            <p className={`text-xs flex items-center gap-1.5 flex-wrap ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              <Clock className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span>
                Collection Window: <strong className="tabular-nums">{matchResult.routeWindow}</strong>
              </span>
            </p>
            <p className={`text-xs leading-[1.5] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {matchResult.guidance}
            </p>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onActionNavigate}
              className="ui-button action-button squircle-btn apple-pressable min-h-11 px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white shrink-0 shadow-xs transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>
                {matchResult.matched
                  ? `Request in ${matchResult.label}`
                  : 'Confirm on WhatsApp'}
              </span>
            </a>
          )}
        </div>
      )}

      {/* Honest Mahendragarh & Narnaul Branch-in-Preparation Notice */}
      {showBranchNotice && (
        <div
          role="note"
          data-branch-expansion-notice="true"
          className={`p-3.5 rounded-xl border-0 flex items-start gap-2.5 text-xs ${
            isDark
              ? 'bg-amber-500/15 text-amber-100'
              : 'bg-amber-50 text-amber-950'
          }`}
        >
          <Building2 className={`w-4 h-4 mt-0.5 shrink-0 ${isDark ? 'text-amber-300' : 'text-amber-800'}`} />
          <div className="space-y-0.5">
            <p className="font-bold">{BRANCH_EXPANSION_NOTICE.title}</p>
            <p className={isDark ? 'text-amber-100/90 leading-relaxed' : 'text-amber-900 leading-[1.5]'}>
              {BRANCH_EXPANSION_NOTICE.note}
            </p>
          </div>
        </div>
      )}

      {/* Compact Single-Row Major Cities Quick Tap */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className={surface.sectionLabel}>Major Hubs &amp; Cities</span>
          <span className={`text-[11px] hidden sm:inline ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Tap any city for collection timing
          </span>
        </div>
        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none touch-pan-x">
          {MAJOR_CITIES.map((city) => {
            const isSelected = selectedCity?.id === city.id || matchResult.matchedCity?.id === city.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    setSelectedCity(null);
                    setQuery('');
                  } else {
                    setSelectedCity(city);
                    setSelectedVillage(null);
                    setQuery(city.name);
                  }
                }}
                data-coverage-city={city.id}
                className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 border shrink-0 whitespace-nowrap active:scale-[0.97] ${
                  isSelected
                    ? isDark
                      ? 'bg-teal-400 text-slate-950 border-teal-300 shadow-xs'
                      : 'bg-[#1D5B9B] text-white border-[#1D5B9B] shadow-xs'
                    : isDark
                      ? 'bg-white/10 text-slate-100 border-white/15 hover:bg-white/15'
                      : 'bg-white text-slate-800 border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? '' : isDark ? 'text-teal-300' : 'text-[#1D5B9B]'}`} />
                <span>{city.name}</span>
                {city.isCentralHub && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold border-0 ${
                      isSelected
                        ? 'bg-[#0F3F73] text-white'
                        : isDark
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    24×7 Hub
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Route Directory Header & Single-Row Corridor Tabs */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className={surface.sectionLabel}>
            Browse {CATCHMENT_LOCATIONS.length}+ Towns &amp; Villages by Route
          </span>
          <button
            type="button"
            aria-expanded={isDirectoryVisible}
            aria-controls="coverage-directory-grid"
            onClick={() => {
              if (isDirectoryVisible) {
                setIsDirectoryOpen(false);
                setSelectedCorridor('all');
                setVisibleCount(INITIAL_VISIBLE_VILLAGES);
              } else {
                setIsDirectoryOpen(true);
              }
            }}
            className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isDark
                ? 'bg-white/10 text-teal-200 hover:bg-white/15'
                : 'bg-white border border-slate-200/90 text-[#1D5B9B] hover:bg-blue-50/60'
            }`}
          >
            <span>{isDirectoryVisible ? 'Hide village list' : `Show all ${CATCHMENT_LOCATIONS.length} villages`}</span>
            {isDirectoryVisible ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Filter catchment towns and villages by corridor"
          className={surface.tablist}
        >
          {CORRIDOR_TABS.map((tab) => {
            const isActive =
              tab.id === 'all'
                ? selectedCorridor === 'all' && isDirectoryVisible
                : selectedCorridor === tab.id;
            const count = corridorCounts[tab.id] || 0;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="coverage-directory-grid"
                id={`coverage-tab-${tab.id.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                onClick={(e) => {
                  if (tab.id === 'all') {
                    const nextOpen = !(selectedCorridor === 'all' && isDirectoryOpen);
                    setSelectedCorridor('all');
                    setIsDirectoryOpen(nextOpen);
                    setVisibleCount(INITIAL_VISIBLE_VILLAGES);
                  } else {
                    setSelectedCorridor(tab.id);
                    setIsDirectoryOpen(true);
                    setVisibleCount(INITIAL_VISIBLE_VILLAGES);
                    if (selectedVillage && selectedVillage.corridor !== tab.id) {
                      setSelectedVillage(null);
                    }
                  }
                  (e.currentTarget as HTMLElement).scrollIntoView({
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                    inline: 'nearest',
                    block: 'nearest',
                  });
                }}
                className={`min-h-11 px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 active:scale-[0.97] ${
                  isActive
                    ? isDark
                      ? 'bg-teal-400 text-slate-950 font-bold shadow-xs'
                      : 'bg-[#1D5B9B] text-white font-bold shadow-xs'
                    : isDark
                      ? 'bg-transparent text-slate-200 hover:text-white hover:bg-white/10 font-medium'
                      : 'bg-transparent text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-medium'
                }`}
              >
                <span className="shrink-0 whitespace-nowrap">{tab.label}</span>
                <span
                  className={`text-[10.5px] px-1.5 py-0.5 rounded-full font-bold shrink-0 whitespace-nowrap tabular-nums ${
                    isActive
                      ? isDark
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-[#0F3F73] text-white'
                      : isDark
                        ? 'bg-white/10 text-slate-200'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Village & Town Directory (Hidden by default until user searches, chooses a route, or toggles Show All) */}
      {isDirectoryVisible && (
        <div
          id="coverage-directory-grid"
          role="region"
          aria-label="Town and village home collection routes"
          className="space-y-3 pt-1"
        >
          {filteredLocations.length === 0 ? (
            matchResult.matched ? (
              <div
                className={`w-full py-4 px-4 text-center space-y-2.5 rounded-xl border ${
                  isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'
                }`}
              >
                <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Showing {matchResult.kind === 'state' ? 'statewide' : 'regional hub'} coverage details for <strong>{matchResult.label}</strong> above.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {selectedCorridor !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCorridor('all')}
                      className={`min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold border-0 transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-teal-500/20 text-teal-200 hover:bg-teal-500/30'
                          : 'bg-blue-50 text-[#1D5B9B] hover:bg-blue-100'
                      }`}
                    >
                      Search all {CATCHMENT_LOCATIONS.length} locations
                    </button>
                  )}
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSelectedCity(null);
                        setSelectedVillage(null);
                      }}
                      className={`min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                          : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      Browse all {CATCHMENT_LOCATIONS.length} towns &amp; villages
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`w-full py-5 px-4 text-center space-y-3 rounded-xl border ${
                  isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'
                }`}
              >
                <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  &quot;{query}&quot; is not listed under {selectedCorridor === 'all' ? 'the quick directory' : selectedCorridor}. Orders of {formatInr(OUTSTATION_COLLECTION_POLICY.minimumOrderInr)}+ qualify for extended home collection across Haryana, Delhi &amp; Rajasthan.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {selectedCorridor !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCorridor('all')}
                      className={`min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold border-0 transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-teal-500/20 text-teal-200 hover:bg-teal-500/30'
                          : 'bg-blue-50 text-[#1D5B9B] hover:bg-blue-100'
                      }`}
                    >
                      Search all {CATCHMENT_LOCATIONS.length} locations
                    </button>
                  )}
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className={`min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                          : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      Clear search
                    </button>
                  )}
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ui-button action-button squircle-btn apple-pressable min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Confirm route on WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            )
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {visibleLocations.map((loc) => {
                  const isSelected = selectedVillage?.name === loc.name && selectedVillage?.corridor === loc.corridor;
                  return (
                    <button
                      key={`${loc.corridor}-${loc.name}`}
                      type="button"
                      data-coverage-place={loc.name}
                      data-coverage-corridor={loc.corridor}
                      data-outstation-min-inr={loc.minOrderInr > 0 ? String(loc.minOrderInr) : undefined}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedVillage(null);
                        } else {
                          setSelectedVillage(loc);
                          setSelectedCity(null);
                          setQuery('');
                        }
                      }}
                      className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer inline-flex items-center gap-1.5 border active:scale-[0.96] shrink-0 whitespace-nowrap ${
                        isSelected
                          ? isDark
                            ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-xs'
                            : 'bg-emerald-50 text-emerald-900 border-emerald-600 font-semibold shadow-xs'
                          : isDark
                            ? 'bg-white/5 text-slate-200 border-white/10 hover:border-white/25 hover:text-white'
                            : 'bg-white text-slate-800 border-slate-200/90 hover:border-blue-300 hover:text-[#1D5B9B]'
                      }`}
                    >
                      <MapPin className={`w-3 h-3 shrink-0 ${isSelected ? 'text-emerald-700' : isDark ? 'text-teal-300' : 'text-[#1D5B9B]'}`} />
                      <span>{loc.name}</span>
                      {loc.minOrderInr > 0 && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border-0 tabular-nums ${
                            isDark ? 'bg-white/10 text-amber-200' : 'bg-amber-50 text-amber-900'
                          }`}
                        >
                          ₹1k+
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {filteredLocations.length > INITIAL_VISIBLE_VILLAGES && (
                <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    {visibleLocations.length < filteredLocations.length && (
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => Math.min(filteredLocations.length, prev + VISIBLE_VILLAGES_STEP))}
                        className={`min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.96] ${
                          isDark
                            ? 'bg-white/10 hover:bg-white/15 text-teal-300 border-teal-500/30'
                            : 'bg-white hover:bg-blue-50 text-[#1D5B9B] border-blue-200'
                        }`}
                      >
                        <span>
                          Show {Math.min(VISIBLE_VILLAGES_STEP, filteredLocations.length - visibleLocations.length)} more ({filteredLocations.length - visibleLocations.length} remaining)
                        </span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {visibleCount > INITIAL_VISIBLE_VILLAGES && (
                      <button
                        type="button"
                        onClick={() => setVisibleCount(INITIAL_VISIBLE_VILLAGES)}
                        className={`min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.96] ${
                          isDark
                            ? 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/15'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <span>Show fewer</span>
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <span className={`text-[11px] inline-flex items-center gap-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>₹1k+ indicates extended corridor ₹1,000+ minimum</span>
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
