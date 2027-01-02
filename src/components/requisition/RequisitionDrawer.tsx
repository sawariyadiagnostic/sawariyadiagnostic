import { useMemo } from 'react';
import { Calendar, Camera, Check, CheckCircle2, ClipboardList, MapPin, MessageCircle, Sparkles, Syringe, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { MetricDisplay } from '@/components/ui/MetricDisplay';
import { siteConfig, whatsappHref } from '@/config/site';
import { OUTSTATION_COLLECTION_POLICY } from '@/data/serviceCoverage';
import { formatInr } from '@/lib/utils';
import { needsCitrateTube } from '@/utils/clinicalMetadata';
import {
  findBestBundleUpgrade,
  formatPanelMarkerSummary,
  getSelectedPanelAddOns,
  useRequisition,
} from './requisition-store';
import { PanelMarkerBuilderControls } from '../catalog/PanelMarkerBuilderControls';

export function RequisitionDrawer() {
  const {
    selectedTests,
    selectedPanels,
    panelAddOnIds,
    panelMarkerIds,
    subtotalInr,
    getSelectedMarkers,
    toggleAddOn,
    toggleMarker,
    setMarkers,
    getPanelEffectivePrice,
    clearRequest,
    toggleTest,
    togglePanel,
    isOpen,
    setOpen,
    consolidationNotice,
    dismissConsolidationNotice,
  } = useRequisition();
  const totalCount = selectedPanels.length + selectedTests.length;
  const bundleUpgradeTip = useMemo(
    () => findBestBundleUpgrade(selectedTests, selectedPanels.map((panel) => panel.id)),
    [selectedTests, selectedPanels],
  );
  const subtotal = subtotalInr;

  const vacutainerRequirements = useMemo(() => {
    let hasEdta = false;
    let hasSerum = false;
    let hasFluoride = false;
    let hasCitrate = false;
    let hasContainer = false;

    for (const panel of selectedPanels) {
      if (panel.tubeCategory === 'edta') hasEdta = true;
      else if (panel.tubeCategory === 'serum') hasSerum = true;
      else if (panel.tubeCategory === 'fluoride') {
        hasFluoride = true;
        if (panel.id === 'panel-diabetes') hasEdta = true;
      } else if (panel.tubeCategory === 'citrate') hasCitrate = true;
      else if (panel.tubeCategory === 'container') hasContainer = true;
    }

    for (const test of selectedTests) {
      const combined = `${test.name} ${test.category || ''}`.toLowerCase();
      if (combined.includes('urine') || combined.includes('stool')) {
        hasContainer = true;
      } else if (combined.includes('sugar') || combined.includes('glucose')) {
        hasFluoride = true;
      } else if (combined.includes('cbc') || combined.includes('esr') || combined.includes('platelet') || combined.includes('hemoglobin') || combined.includes('blood count') || combined.includes('hba1c')) {
        hasEdta = true;
      } else if (needsCitrateTube(combined)) {
        hasCitrate = true;
      } else {
        hasSerum = true;
      }
    }

    const bloodTubesCount = (hasEdta ? 1 : 0) + (hasSerum ? 1 : 0) + (hasFluoride ? 1 : 0) + (hasCitrate ? 1 : 0);
    return {
      hasEdta,
      hasSerum,
      hasFluoride,
      hasCitrate,
      hasContainer,
      bloodTubesCount,
    };
  }, [selectedPanels, selectedTests]);

  const outstationThreshold = OUTSTATION_COLLECTION_POLICY.minimumOrderInr;
  const isOutstationEligible = subtotal >= outstationThreshold;
  const outstationRemaining = Math.max(0, outstationThreshold - subtotal);
  const outstationProgress = Math.min(100, Math.round((subtotal / outstationThreshold) * 100));

  const requestLines = [
    ...selectedPanels.map((panel) => {
      const markerSummary = formatPanelMarkerSummary(panel.id, panelMarkerIds);
      const addOns = getSelectedPanelAddOns(panel.id, panelAddOnIds);
      const detailText = markerSummary
        ? ` (${markerSummary})`
        : addOns.length
          ? ` + ${addOns.map((a) => a.name).join(', ')}`
          : '';
      const shortText = !markerSummary && panel.shortCode ? ` (${panel.shortCode})` : '';
      return `${panel.name}${shortText}${detailText} — ${formatInr(getPanelEffectivePrice(panel.id))}`;
    }),
    ...selectedTests.map((test) => `${test.name} — ${formatInr(test.price)}`),
  ];

  const message = totalCount
    ? `*${siteConfig.name} — TEST QUERY*\n\n${requestLines.map((line, index) => `${index + 1}. ${line}`).join('\n')}\n\nPublished test-price subtotal: ${formatInr(subtotal)}\n\nI have a question about preparation instructions, availability, or collection charges before booking. No appointment is booked until the lab confirms.`
    : '';
  const whatsappUrl = whatsappHref(message);
  const prescriptionWhatsappUrl = whatsappHref("Hello Sawariya Diagnostic, I have a doctor's prescription slip and would like to share a photo to confirm test prices and book home collection.");

  const selectionSummaryText = useMemo(() => {
    const parts: string[] = [];
    if (selectedPanels.length > 0) parts.push(`${selectedPanels.length} clinical panel${selectedPanels.length === 1 ? '' : 's'}`);
    if (selectedTests.length > 0) parts.push(`${selectedTests.length} individual test${selectedTests.length === 1 ? '' : 's'}`);
    return parts.length > 0 ? `${parts.join(' + ')} selected` : 'No tests selected yet';
  }, [selectedPanels.length, selectedTests.length]);

  const scrollToTestsCatalog = () => {
    setOpen(false);
    setTimeout(() => {
      document.getElementById('tests')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 150);
  };

  const bookSelectedInLabSoftware = () => {
    setOpen(false);
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sawariya:open-booking'));
      }
      const target = document.getElementById('home-booking-panel') ?? document.getElementById('home-collection');
      target?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 180);
  };

  return <>
    {totalCount > 0 && <div className="hidden md:block fixed bottom-6 right-[92px] z-[105]">
      <Button type="button" onClick={() => setOpen(true)} aria-label={`Review test request, ${totalCount} selected`} className="action-isolated-primary squircle-btn apple-pressable min-h-12 h-auto px-4 py-2.5 rounded-[18px] shadow-2xl active:scale-[0.96] flex items-center gap-2.5">
        <ClipboardList className="h-4 w-4" />
        <span className="font-bold">Review request ({totalCount})</span>
        <span className="text-xs font-black tabular-nums bg-black/25 px-2 py-0.5 rounded-full">{formatInr(subtotal)}</span>
      </Button>
    </div>}

    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent
        aria-label="Test request"
        aria-modal="true"
        data-requisition-count={totalCount}
        data-requisition-subtotal-inr={subtotal}
        data-outstation-eligible={isOutstationEligible ? 'true' : 'false'}
        style={{ backgroundColor: 'var(--surface-white)' }}
        className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-lg flex-col overflow-hidden p-0 sm:max-h-[calc(100dvh-2rem)] apple-squircle-modal rounded-[28px]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#F8FAFC] px-5 py-4 sm:px-6">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#155E9A]"><ClipboardList className="h-3.5 w-3.5" /> Test request</div>
            <DialogTitle className="text-xl font-black text-[#102A43]">Review your selected tests</DialogTitle>
            <DialogDescription className="mt-1 text-xs text-slate-500">{selectionSummaryText}</DialogDescription>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-white p-5 sm:p-6">
          {totalCount > 0 ? <>
            {/* Vacutainer Tube Physics & Single Puncture Confirmation */}
            {vacutainerRequirements.bloodTubesCount > 0 && (
              <div className="mb-4 rounded-[16px] border border-slate-200/90 bg-slate-50/90 p-3.5 space-y-2 apple-squircle-inner">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#102A43] inline-flex items-center gap-1.5">
                    <Syringe className="w-3.5 h-3.5 text-amber-600" />
                    <span>Sample Tubes Needed:</span>
                  </span>
                  <span className="text-[10.5px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                    Combined into Fewer Tubes
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {vacutainerRequirements.hasEdta && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-900 border border-purple-200">
                      <span className="w-2 h-2 rounded-full vacutainer-dot-edta" />
                      Lavender EDTA
                    </span>
                  )}
                  {vacutainerRequirements.hasSerum && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                      <span className="w-2 h-2 rounded-full vacutainer-dot-serum" />
                      Gold SST (Serum)
                    </span>
                  )}
                  {vacutainerRequirements.hasFluoride && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 border border-slate-300">
                      <span className="w-2 h-2 rounded-full vacutainer-dot-fluoride" />
                      Grey Fluoride
                    </span>
                  )}
                  {vacutainerRequirements.hasCitrate && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200">
                      <span className="w-2 h-2 rounded-full bg-sky-500" />
                      Blue Citrate
                    </span>
                  )}
                  {vacutainerRequirements.hasContainer && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-800 border border-stone-200">
                      <span className="w-2 h-2 rounded-full bg-amber-700" />
                      Clean Container
                    </span>
                  )}
                </div>

                <p className="text-[10.5px] text-slate-500 leading-normal">
                  Multi-sample needles help avoid extra needle pricks where clinically suitable. Timed tests (like PPBS) or separate samples need their own draw.
                </p>
              </div>
            )}

            {consolidationNotice && (
              <div
                role="status"
                aria-live="polite"
                className="mb-3 rounded-[14px] border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-950 flex items-start justify-between gap-2 apple-squircle-inner"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold text-emerald-900">Bundle pricing applied</p>
                    <p className="leading-relaxed text-emerald-900/90 tabular-nums">
                      {consolidationNotice.savingsInr > 0
                        ? `${consolidationNotice.panelName} (${formatInr(consolidationNotice.panelPrice)}) replaced ${consolidationNotice.replacedTestNames.join(', ')} (${formatInr(consolidationNotice.replacedTotal)}) to prevent duplicate billing — saved ${formatInr(consolidationNotice.savingsInr)}.`
                        : consolidationNotice.savingsInr === 0
                          ? `${consolidationNotice.panelName} (${formatInr(consolidationNotice.panelPrice)}) consolidated ${consolidationNotice.replacedTestNames.join(', ')} with no duplicate charge.`
                          : `${consolidationNotice.panelName} (${formatInr(consolidationNotice.panelPrice)}) replaced ${consolidationNotice.replacedTestNames.join(', ')} (${formatInr(consolidationNotice.replacedTotal)}) so you aren’t billed twice.`}
                    </p>
                  </div>
                </div>
                {dismissConsolidationNotice && (
                  <button
                    type="button"
                    onClick={dismissConsolidationNotice}
                    aria-label="Dismiss bundle pricing note"
                    className="min-h-11 min-w-11 -m-1.5 inline-flex items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100/80 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <ul className="space-y-2" aria-label="Selected tests">
              {selectedPanels.map((panel) => {
                const activeAddOns = getSelectedPanelAddOns(panel.id, panelAddOnIds);
                const markerSummary = formatPanelMarkerSummary(panel.id, panelMarkerIds);
                const effectivePrice = getPanelEffectivePrice(panel.id);
                const activeCount = panel.markerBuilder
                  ? 1 + getSelectedMarkers(panel.id).length
                  : panel.parameters.length + activeAddOns.reduce((sum, a) => sum + a.parameters.length, 0);
                return <li key={panel.id} className="rounded-xl border border-slate-200/80 bg-blue-50/40 p-3 apple-squircle-inner space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-bold leading-snug text-slate-900">{panel.name}</h3>
                        {(markerSummary || panel.shortCode) && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100/80 text-[#1D5B9B]">
                            {markerSummary ?? panel.shortCode}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {activeCount} {panel.markerBuilder ? (activeCount === 1 ? 'marker' : 'markers') : 'parameters'} • {panel.turnaroundEstimate}
                      </p>
                      <button type="button" onClick={() => togglePanel(panel.id)} aria-label={`Remove ${panel.name} from request`} className="mt-1.5 min-h-11 px-2.5 py-1 text-xs font-bold text-[#B91C1C] hover:bg-red-50 rounded-lg squircle-btn apple-pressable active:scale-[0.96] cursor-pointer inline-flex items-center">Remove</button>
                    </div>
                    <strong className="shrink-0 text-sm text-slate-900 tabular-nums">{formatInr(effectivePrice)}</strong>
                  </div>
                  {panel.markerBuilder && (
                    <PanelMarkerBuilderControls
                      panelId={panel.id}
                      builder={panel.markerBuilder}
                      selectedOptionIds={getSelectedMarkers(panel.id)}
                      onToggleOption={toggleMarker}
                      onApplyPreset={setMarkers}
                    />
                  )}
                  {panel.addOns?.map((addOn) => {
                    const isChecked = activeAddOns.some((a) => a.id === addOn.id);
                    return (
                      <button
                        key={addOn.id}
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        onClick={() => toggleAddOn(panel.id, addOn.id)}
                        className={`flex w-full items-start gap-2.5 rounded-lg p-2.5 border text-left cursor-pointer min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          isChecked ? 'bg-white border-[#1D5B9B]' : 'bg-white border-slate-200/80 [@media(hover:hover)]:hover:border-slate-300'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            isChecked ? 'border-[#1D5B9B] bg-[#1D5B9B] text-white' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="min-w-0 flex-1 text-xs leading-snug">
                          <span className="font-semibold text-slate-900 block">{addOn.shortLabel}</span>
                          {addOn.note && <span className="text-[11px] text-slate-600 block mt-0.5">{addOn.note}</span>}
                        </span>
                        <span className="text-xs font-bold text-[#1D5B9B] tabular-nums shrink-0">+{formatInr(addOn.price)}</span>
                      </button>
                    );
                  })}
                </li>;
              })}

              {selectedTests.map((test) => <li key={test.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 apple-squircle-inner">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold leading-snug text-slate-900">{test.name}</h3>
                  <button type="button" onClick={() => toggleTest(test.id)} aria-label={`Remove ${test.name} from request`} className="mt-2 min-h-11 px-2.5 py-1 text-xs font-bold text-[#B91C1C] hover:bg-red-50 rounded-lg squircle-btn apple-pressable active:scale-[0.96] cursor-pointer inline-flex items-center">Remove</button>
                </div>
                <strong className="shrink-0 text-sm text-slate-900 tabular-nums">{formatInr(test.price)}</strong>
              </li>)}
            </ul>

            {bundleUpgradeTip && (
              <div className="mt-3 rounded-[14px] border border-blue-200/90 bg-blue-50/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 apple-squircle-inner">
                <div className="flex items-start gap-2 min-w-0 text-xs text-slate-800">
                  <Sparkles className="w-4 h-4 text-[#1D5B9B] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-snug tabular-nums">
                    <strong className="text-slate-900">
                      {bundleUpgradeTip.savingsInr > 0
                        ? `Bundle & save ${formatInr(bundleUpgradeTip.savingsInr)}:`
                        : 'Consolidate selected tests:'}
                    </strong>{' '}
                    Switch {bundleUpgradeTip.matchedTests.length} selected tests ({formatInr(bundleUpgradeTip.matchedTotal)}) to{' '}
                    <span className="font-semibold text-slate-900">{bundleUpgradeTip.panel.name}</span> ({formatInr(bundleUpgradeTip.panel.transparentPrice)}).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => togglePanel(bundleUpgradeTip.panel.id)}
                  className="min-h-11 shrink-0 rounded-[12px] border-blue-300 bg-white text-xs font-bold text-[#1D5B9B] hover:bg-blue-50 cursor-pointer"
                >
                  Switch to Panel
                </Button>
              </div>
            )}
            <div className="mt-5 rounded-[14px] border border-slate-200/90 bg-slate-50/90 p-3.5 flex items-center justify-between apple-squircle-inner">
              <MetricDisplay
                size="md"
                value={formatInr(subtotal)}
                label="Published test-price subtotal"
                sublabel="Final bill is confirmed at the lab desk."
              />
            </div>

            <div
              role="status"
              aria-live="polite"
              className={`mt-3 rounded-[14px] border p-3.5 space-y-2 apple-squircle-inner ${
                isOutstationEligible
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                  : 'border-blue-200/90 bg-blue-50/60 text-[#102A43]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 text-xs">
                <span className="font-bold inline-flex items-center gap-1.5">
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${isOutstationEligible ? 'text-emerald-700' : 'text-[#155E9A]'}`} />
                  <span>
                    {isOutstationEligible
                      ? 'Qualifies for Haryana, Delhi & Rajasthan extended home collection'
                      : `Add ${formatInr(outstationRemaining)} more for ₹1,000+ Haryana, Delhi & Rajasthan home collection`}
                  </span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden" aria-hidden="true">
                <div
                  className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                    isOutstationEligible ? 'bg-emerald-600' : 'bg-[#155E9A]'
                  }`}
                  style={{ transform: `scaleX(${outstationProgress / 100})` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                Local Charkhi Dadri catchment routes have no minimum; extended routes across Haryana, Delhi &amp; Rajasthan start at {formatInr(outstationThreshold)}+ subject to slot confirmation.
              </p>
              {!isOutstationEligible && (
                <button
                  type="button"
                  onClick={scrollToTestsCatalog}
                  className="mt-1 inline-flex items-center justify-center min-h-11 px-3.5 py-2 rounded-[12px] bg-white border border-blue-200 text-xs font-bold text-[#155E9A] hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  Add more tests to reach ₹1,000 →
                </button>
              )}
            </div>
            <div className="mt-3 rounded-[14px] border border-slate-200/80 bg-slate-50 p-3 space-y-2 text-xs apple-squircle-inner">
              {whatsappUrl && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-600 font-medium">Need help or have a test question?</span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Ask query on WhatsApp"
                    className="inline-flex items-center gap-1.5 min-h-11 px-2 font-bold text-emerald-700 hover:underline shrink-0 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Ask query on WhatsApp</span>
                  </a>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-2">
                <span className="text-slate-600 font-medium">Have a handwritten doctor&apos;s prescription slip?</span>
                <a href={prescriptionWhatsappUrl} target="_blank" rel="noopener noreferrer" className="min-h-11 inline-flex items-center px-2 font-bold text-emerald-700 hover:underline shrink-0 whitespace-nowrap">
                  Send photo
                </a>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">Continue below to submit your booking directly into our lab software — or use WhatsApp only for queries. No appointment is booked until the lab confirms.</p>
          </> : <div className="space-y-4">
            <div className="rounded-[16px] border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm text-slate-600 apple-squircle-inner">
              <p>No tests selected. Return to the catalog to choose tests.</p>
              <Button
                type="button"
                variant="outline"
                onClick={scrollToTestsCatalog}
                className="action-button btn-outline squircle-btn apple-pressable min-h-11 rounded-[14px] px-4 text-xs font-bold text-[#155E9A] border-blue-200 bg-white hover:bg-blue-50 active:scale-[0.96] cursor-pointer"
              >
                Browse tests
              </Button>
            </div>
            <div className="rounded-[16px] border border-emerald-200 bg-emerald-50/60 p-4 space-y-2 apple-squircle-inner">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <Camera className="w-4 h-4 text-emerald-700" />
                <span>Have a Doctor's Prescription Slip?</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Skip manual test searches. Share a photo of your doctor&apos;s slip on WhatsApp to confirm tests and pricing (photos are deleted from reception devices within 30 days).
              </p>
              <Button asChild className="btn-secondary squircle-btn apple-pressable min-h-11 w-full text-xs font-bold text-white rounded-[14px] active:scale-[0.96]">
                <a href={prescriptionWhatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Share doctor prescription on WhatsApp">
                  <Camera className="w-4 h-4 mr-1.5" />
                  <span>Send prescription photo on WhatsApp</span>
                </a>
              </Button>
            </div>
          </div>}
        </div>

        <footer className="flex flex-col gap-2 border-t border-slate-200 bg-white p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:flex-row sm:p-5">
          {totalCount > 0 && <Button type="button" variant="outline" onClick={clearRequest} className="action-button btn-outline squircle-btn apple-pressable min-h-11 rounded-[14px] font-bold"><Trash2 className="mr-2 h-4 w-4" /> Clear tests</Button>}
          {totalCount > 0 && (
            <Button
              type="button"
              onClick={bookSelectedInLabSoftware}
              className="btn-primary squircle-btn apple-pressable min-h-[48px] w-full px-4 font-bold text-white rounded-[16px] active:scale-[0.96] sm:min-w-0 sm:flex-1 sm:px-5 bg-[#B91C1C] hover:bg-[#991B1B]"
            >
              <Calendar className="mr-2 h-4 w-4 shrink-0" />
              <span>Book Home Visit (Lab Software)</span>
            </Button>
          )}
        </footer>
      </DialogContent>
    </Dialog>
  </>;
}
