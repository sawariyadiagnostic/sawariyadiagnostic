import { useDeferredValue, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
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
  initialQuery?: string;
  onActionNavigate?: () => void;
}

const INITIAL_VISIBLE_VILLAGES = 18;
const VISIBLE_VILLAGES_STEP = 36;

export function CoverageChecker({
  variant = 'dark',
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

  const showBranchNotice =
    Boolean(matchResult.branchNotice) ||
    selectedCorridor === 'Mahendragarh Corridor' ||
    selectedCorridor === 'Narnaul Corridor';

  const whatsappUrl = whatsappHref(matchResult.whatsappMessage);

  const surface = {
    card: isDark
      ? 'glass-panel-dark rounded-[24px] p-5 sm:p-7 space-y-5 border border-white/15 text-white'
      : 'rounded-[20px] p-4 sm:p-5 space-y-4 bg-slate-50/70 border border-slate-200/90 text-[#102A43]',
    badgeEyebrow: isDark
      ? 'inline-flex items-center gap-1.5 text-xs font-bold text-teal-300 uppercase tracking-wider mb-1'
      : 'inline-flex items-center gap-1.5 text-xs font-bold text-[#155E9A] uppercase tracking-wider mb-1',
    heading: isDark
      ? 'text-base sm:text-lg md:text-xl font-bold text-white tracking-tight'
      : 'text-base sm:text-lg font-extrabold text-[#102A43] tracking-tight',
    subtext: isDark ? 'text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl' : 'text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl',
    inputWrap: isDark
      ? 'w-full md:w-80 relative shrink-0'
      : 'w-full relative',
    input: isDark
      ? 'ui-control w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl bg-white/10 border border-white/25 text-base sm:text-sm text-white placeholder-slate-300 focus-visible:outline-none focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400/30 transition-colors'
      : 'ui-control w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl bg-white border border-slate-300 text-base sm:text-sm text-slate-900 placeholder-slate-500 focus-visible:outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20 transition-colors shadow-2xs',
    clearBtn: isDark
      ? 'absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 min-h-11 min-w-11 flex items-center justify-center text-slate-300 hover:text-white rounded-full transition-colors cursor-pointer'
      : 'absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 min-h-11 min-w-11 flex items-center justify-center text-slate-500 hover:text-[#102A43] rounded-full transition-colors cursor-pointer',
    sectionLabel: isDark ? 'text-[11px] font-bold uppercase tracking-wider text-slate-300' : 'text-[11px] font-bold uppercase tracking-wider text-slate-600',
    tablist: isDark
      ? 'flex gap-2 p-1.5 rounded-[18px] bg-white/[0.05] border border-white/10 items-center flex-wrap overflow-x-auto scroll-smooth overscroll-x-contain touch-pan-x scrollbar-none'
      : 'flex gap-2 p-1.5 rounded-[18px] bg-white border border-slate-200/90 items-center flex-wrap overflow-x-auto scroll-smooth overscroll-x-contain touch-pan-x scrollbar-none',
    policyBox: isDark
      ? 'rounded-[16px] p-3.5 bg-cyan-950/50 border border-teal-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3'
      : 'rounded-[16px] p-3.5 bg-blue-50/80 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
  };

  return (
    <div
      className={surface.card}
      data-coverage-checker="true"
      data-outstation-min-inr={String(OUTSTATION_COLLECTION_POLICY.minimumOrderInr)}
    >
      {/* Header & Instant Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div>
          <div className={surface.badgeEyebrow}>
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>Service Coverage &amp; Corridors</span>
          </div>
          <h3 className={surface.heading}>
            Home Sample Collection Across Charkhi Dadri, NCR &amp; 185+ Towns &amp; Villages
          </h3>
          <p className={surface.subtext}>
            Central 24×7 hub at {CENTRAL_LAB_HUB.locality} with daily morning phlebotomy across Dadri, Badhra, Jhojhu Kalan, Bond Kalan, Loharu, Mahendragarh &amp; Narnaul corridors — plus extended ₹1,000+ home collection across Haryana, Delhi &amp; Rajasthan.
          </p>
        </div>

        <div className={surface.inputWrap}>
          <Search
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-teal-300' : 'text-[#155E9A]'}`}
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
            placeholder="Check city, village, or state (e.g. Gurugram, Narnaul, Bahal)…"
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

      {/* Outstation ₹1,000+ Policy & Cart Awareness Banner */}
      <div className={surface.policyBox} data-outstation-policy="true">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                isDark
                  ? 'bg-teal-400/20 text-teal-200 border-teal-400/40'
                  : 'bg-[#155E9A] text-white border-[#155E9A]'
              }`}
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Haryana • Delhi • Rajasthan</span>
            </span>
            <span className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#102A43]'}`}>
              Extended Home Collection on Orders {formatInr(OUTSTATION_COLLECTION_POLICY.minimumOrderInr)}+
            </span>
          </div>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            {OUTSTATION_COLLECTION_POLICY.note}
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-start sm:items-end gap-1">
          {hasSelection ? (
            <span
              className={`text-xs font-bold px-3 py-1.5 rounded-[12px] border tabular-nums ${
                subtotalInr >= OUTSTATION_COLLECTION_POLICY.minimumOrderInr
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                    : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : isDark
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                    : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
            >
              {subtotalInr >= OUTSTATION_COLLECTION_POLICY.minimumOrderInr
                ? `Request: ${formatInr(subtotalInr)} • Qualifies for ₹1,000+ outstation`
                : `Request: ${formatInr(subtotalInr)} • Add ${formatInr(OUTSTATION_COLLECTION_POLICY.minimumOrderInr - subtotalInr)} for ₹1,000+ outstation`}
            </span>
          ) : (
            <span className={`text-[11px] font-semibold ${isDark ? 'text-teal-200' : 'text-[#155E9A]'}`}>
              Local Charkhi Dadri catchment: no outstation minimum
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
          className={`p-4 rounded-[18px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-all ${
            isDark
              ? 'bg-gradient-to-r from-teal-950/80 to-slate-900/90 border-teal-400/45 text-white'
              : 'bg-white border-[#155E9A]/35 text-[#102A43] shadow-sm'
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {matchResult.matched ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${isDark ? 'text-teal-300' : 'text-[#04724D]'}`} />
              ) : (
                <Info className={`w-4 h-4 shrink-0 ${isDark ? 'text-amber-300' : 'text-[#B45309]'}`} />
              )}
              <span className="font-extrabold text-sm">
                {matchResult.matched
                  ? `${matchResult.label} — ${matchResult.corridor}`
                  : 'Not listed by name'}
              </span>
              <span
                className={`text-[10.5px] px-2.5 py-0.5 rounded-full font-bold border ${
                  matchResult.minOrderInr > 0
                    ? isDark
                      ? 'bg-amber-400/20 text-amber-200 border-amber-400/40'
                      : 'bg-amber-50 text-amber-900 border-amber-300'
                    : isDark
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-300'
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
                Collection Window: <strong>{matchResult.routeWindow}</strong>
              </span>
            </p>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {matchResult.guidance}
            </p>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onActionNavigate}
              className="ui-button action-button btn-secondary squircle-btn apple-pressable min-h-11 px-4 py-2.5 rounded-[14px] font-bold text-xs inline-flex items-center justify-center gap-2 text-white shrink-0 shadow-sm"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>
                {matchResult.matched
                  ? `Request collection in ${matchResult.label}`
                  : 'Confirm locality on WhatsApp'}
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
          className={`p-3.5 rounded-[16px] border flex items-start gap-2.5 text-xs ${
            isDark
              ? 'bg-amber-500/15 border-amber-400/40 text-amber-100'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <Building2 className={`w-4 h-4 mt-0.5 shrink-0 ${isDark ? 'text-amber-300' : 'text-amber-800'}`} />
          <div className="space-y-0.5">
            <p className="font-bold">{BRANCH_EXPANSION_NOTICE.title}</p>
            <p className={isDark ? 'text-amber-100/90 leading-relaxed' : 'text-amber-900 leading-relaxed'}>
              {BRANCH_EXPANSION_NOTICE.note}
            </p>
          </div>
        </div>
      )}

      {/* Major Cities Quick Pills */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className={surface.sectionLabel}>Major Cities &amp; Regional Hubs</span>
          <span className={`text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Tap any city to view collection window &amp; guidance
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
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
                className={`min-h-11 min-w-11 px-3.5 py-2 rounded-[13px] text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border active:scale-[0.97] ${
                  isSelected
                    ? isDark
                      ? 'bg-teal-400 text-slate-950 border-teal-300 shadow-sm'
                      : 'bg-[#155E9A] text-white border-[#155E9A] shadow-sm'
                    : isDark
                      ? 'bg-white/10 text-slate-100 border-white/15 hover:bg-white/15 hover:border-white/30'
                      : 'bg-white text-[#102A43] border-slate-200 hover:border-[#155E9A] hover:bg-blue-50/50'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? '' : isDark ? 'text-teal-300' : 'text-[#155E9A]'}`} />
                <span>{city.name}</span>
                {city.isCentralHub && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                      isSelected
                        ? 'bg-slate-950/15 text-current'
                        : isDark
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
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

      {/* Corridor Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter catchment towns and villages by corridor"
        className={surface.tablist}
      >
        {CORRIDOR_TABS.map((tab) => {
          const isActive = selectedCorridor === tab.id;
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
                setSelectedCorridor(tab.id);
                setVisibleCount(INITIAL_VISIBLE_VILLAGES);
                if (selectedVillage && tab.id !== 'all' && selectedVillage.corridor !== tab.id) {
                  setSelectedVillage(null);
                }
                (e.currentTarget as HTMLElement).scrollIntoView({
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                  inline: 'nearest',
                  block: 'nearest',
                });
              }}
              className={`min-h-11 min-w-11 px-3.5 py-2 rounded-[14px] text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-2 active:scale-[0.97] ${
                isActive
                  ? isDark
                    ? 'bg-teal-400 text-slate-950 font-extrabold shadow-[0_2px_12px_rgba(45,212,191,0.28)] border border-teal-300'
                    : 'bg-[#102A43] text-white font-extrabold border border-[#102A43] shadow-sm'
                  : isDark
                    ? 'bg-white/5 text-slate-200 hover:text-white hover:bg-white/10 border border-white/10 font-semibold'
                    : 'bg-slate-50 text-slate-700 hover:text-[#102A43] hover:bg-slate-100 border border-slate-200 font-semibold'
              }`}
            >
              <span className="shrink-0 whitespace-nowrap">{tab.label}</span>
              <span
                className={`text-[10.5px] px-2 py-0.5 rounded-full font-bold shrink-0 whitespace-nowrap ${
                  isActive
                    ? isDark
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-white/20 text-white'
                    : isDark
                      ? 'bg-white/10 text-slate-200'
                      : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable Village & Town Directory */}
      <div
        id="coverage-directory-grid"
        role="region"
        aria-label="Town and village home collection routes"
        className="space-y-3"
      >
        {filteredLocations.length === 0 ? (
          matchResult.matched ? (
            <div
              className={`w-full py-4 px-4 text-center space-y-2.5 rounded-[16px] border ${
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
                    className={`min-h-11 min-w-11 px-3.5 py-2 rounded-[12px] text-xs font-bold border transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-teal-500/20 text-teal-200 border-teal-500/30 hover:bg-teal-500/30'
                        : 'bg-blue-50 text-[#155E9A] border-blue-200 hover:bg-blue-100'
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
                    className={`min-h-11 min-w-11 px-3.5 py-2 rounded-[12px] text-xs font-bold border transition-colors cursor-pointer ${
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
              className={`w-full py-6 px-4 text-center space-y-3 rounded-[16px] border ${
                isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                &quot;{query}&quot; is not listed under {selectedCorridor === 'all' ? 'the quick directory' : selectedCorridor}. Remember: orders of {formatInr(OUTSTATION_COLLECTION_POLICY.minimumOrderInr)}+ qualify for home collection requests anywhere in Haryana, Delhi &amp; Rajasthan.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {selectedCorridor !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCorridor('all')}
                    className={`min-h-11 min-w-11 px-3.5 py-2 rounded-[12px] text-xs font-bold border transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-teal-500/20 text-teal-200 border-teal-500/30 hover:bg-teal-500/30'
                        : 'bg-blue-50 text-[#155E9A] border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    Search all {CATCHMENT_LOCATIONS.length} locations
                  </button>
                )}
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className={`min-h-11 min-w-11 px-3.5 py-2 rounded-[12px] text-xs font-bold border transition-colors cursor-pointer ${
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
                    className="ui-button action-button btn-secondary squircle-btn apple-pressable min-h-11 px-4 py-2 rounded-[12px] text-xs font-bold text-white inline-flex items-center gap-1.5"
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
            <div className="flex flex-wrap gap-2">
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
                    className={`min-h-11 min-w-11 px-3 py-2 rounded-[12px] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 border active:scale-[0.96] shrink-0 whitespace-nowrap ${
                      isSelected
                        ? isDark
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-sm'
                          : 'bg-emerald-50 text-emerald-950 border-emerald-500 shadow-sm'
                        : isDark
                          ? 'bg-white/5 text-slate-200 border-white/10 hover:border-white/25 hover:text-white'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-[#155E9A] hover:text-[#155E9A]'
                    }`}
                  >
                    <MapPin className={`w-3 h-3 shrink-0 ${isDark ? 'text-teal-300' : 'text-[#155E9A]'}`} />
                    <span>{loc.name}</span>
                    {loc.minOrderInr > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          isDark ? 'bg-white/10 text-amber-200' : 'bg-amber-50 text-amber-900 border border-amber-200'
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
                      className={`min-h-11 min-w-11 px-4 py-2 rounded-[12px] text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.96] ${
                        isDark
                          ? 'bg-white/10 hover:bg-white/15 text-teal-300 border-teal-500/30'
                          : 'bg-white hover:bg-blue-50 text-[#155E9A] border-blue-200'
                      }`}
                    >
                      <span>
                        Show {Math.min(VISIBLE_VILLAGES_STEP, filteredLocations.length - visibleLocations.length)} more ({filteredLocations.length - visibleLocations.length} remaining)
                      </span>
                      <span>▾</span>
                    </button>
                  )}
                  {visibleCount > INITIAL_VISIBLE_VILLAGES && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount(INITIAL_VISIBLE_VILLAGES)}
                      className={`min-h-11 min-w-11 px-4 py-2 rounded-[12px] text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.96] ${
                        isDark
                          ? 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/15'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span>Show fewer locations</span>
                      <span>▴</span>
                    </button>
                  )}
                </div>

                <span className={`text-[11px] inline-flex items-center gap-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>₹1k+ tag indicates extended corridor ₹1,000+ minimum</span>
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
