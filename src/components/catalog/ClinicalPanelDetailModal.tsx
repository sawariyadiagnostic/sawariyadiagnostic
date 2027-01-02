import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Check,
  Plus,
  HelpCircle,
  Clock,
  Coffee,
  Droplets,
  Sparkles,
  Syringe,
  Pill,
} from 'lucide-react';
import type { ClinicalPanel } from '@/data/clinicalPanelManifest';
import { useRequisition } from '../requisition/requisition-store';
import { formatInr } from '@/lib/utils';
import { PanelMarkerBuilderControls } from './PanelMarkerBuilderControls';

interface ClinicalPanelDetailModalProps {
  panel: ClinicalPanel | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ClinicalPanelDetailModal({
  panel,
  isOpen,
  onClose,
}: ClinicalPanelDetailModalProps) {
  const {
    isPanelSelected,
    isAddOnSelected,
    getSelectedMarkers,
    getPanelEffectivePrice,
    toggleAddOn,
    toggleMarker,
    setMarkers,
    togglePanel,
  } = useRequisition();

  if (!panel) return null;

  const allSelected = isPanelSelected(panel.id);
  const effectivePrice = getPanelEffectivePrice(panel.id);

  const handleTogglePanel = () => {
    togglePanel(panel.id);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] max-w-[min(760px,calc(100vw-2rem))] max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)] min-h-0 p-0 overflow-hidden bg-white/95 backdrop-blur-2xl border border-white/60 shadow-[0_32px_80px_rgba(0,0,0,0.25)] ui-panel apple-squircle-modal rounded-[28px] flex flex-col">
        {/* Compact Header: High Density, Sleek & Fully Informative */}
        <div className="bg-gradient-to-r from-[#102A43] via-[#155E9A] to-[#155E9A] px-4 py-3 sm:px-6 sm:py-3.5 text-white relative overflow-hidden flex-shrink-0">
          <div className="relative z-10 space-y-1.5 pr-12 sm:pr-14">
            {/* Top row: Name & ShortCode + Price */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <DialogTitle className="text-base sm:text-lg font-black text-white tracking-tight leading-snug">
                  {panel.name}
                </DialogTitle>
                {panel.shortCode && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] bg-white/15 text-blue-100 text-[10px] font-bold border border-white/20">
                    {panel.shortCode}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1.5 shrink-0">
                <span className="font-heading text-lg sm:text-2xl font-black text-white tracking-tight tabular-nums">
                  {formatInr(effectivePrice)}
                </span>
              </div>
            </div>

            <DialogDescription className="sr-only">
              {panel.name} clinical panel parameters, turnaround time, and pre-test advice
            </DialogDescription>

            {/* Bottom row: Badges strip */}
            <div className="flex items-center gap-1.5 flex-wrap text-[10px] sm:text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-emerald-500/25 text-emerald-100 border border-emerald-400/40">
                <Clock className="w-3 h-3 text-emerald-300" />
                <span>{panel.turnaroundEstimate}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-white/10 text-blue-100 border border-white/20">
                <span>{panel.fastingHours > 0 ? `${panel.fastingHours}h Fasting` : 'Non-Fasting'}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-white/10 text-blue-100 border border-white/20">
                <span className={`w-1.5 h-1.5 rounded-full ${panel.tubeColorClass}`} />
                <span>1 Prick Draw</span>
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50">
          {/* Doctor Question & Answer Box */}
          <div className="p-4 rounded-[18px] bg-white border border-slate-200 shadow-2xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-sm text-[#155E9A]">
              <HelpCircle className="w-4 h-4 shrink-0 text-[#155E9A]" />
              <span>{panel.doctorQuestion}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-normal">
              {panel.doctorAnswer}
            </p>
            {panel.clinicalPearl && (
              <div className="pt-2 mt-2 border-t border-slate-100 text-xs text-slate-500 flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span><strong>Clinical Pearl:</strong> {panel.clinicalPearl}</span>
              </div>
            )}
          </div>

          {/* Included Analytes Checklist */}
          <div className="p-4 rounded-[18px] bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Included Parameters ({panel.parameters.length})
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {panel.vacutainerTube}
              </span>
            </div>

            {!panel.markerBuilder && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {panel.parameters.map((param) => (
                  <div
                    key={param}
                    className="flex items-center gap-2 p-2 rounded-[10px] bg-slate-50 border border-slate-100 text-slate-700 font-medium"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                    <span className="truncate">{param}</span>
                  </div>
                ))}
              </div>
            )}

            {panel.markerBuilder && (
              <PanelMarkerBuilderControls
                panelId={panel.id}
                builder={panel.markerBuilder}
                selectedOptionIds={getSelectedMarkers(panel.id)}
                onToggleOption={toggleMarker}
                onApplyPreset={setMarkers}
              />
            )}

            {panel.addOns && panel.addOns.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Optional Add-On
                </span>
                {panel.addOns.map((addOn) => {
                  const checked = isAddOnSelected(panel.id, addOn.id);
                  return (
                    <label
                      key={addOn.id}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors min-h-[44px] ${
                        checked
                          ? 'border-[#1D5B9B] bg-blue-50/60'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddOn(panel.id, addOn.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#1D5B9B] shrink-0"
                      />
                      <span className="min-w-0 flex-1 text-xs space-y-0.5">
                        <span className="font-bold text-slate-900 block">{addOn.shortLabel}</span>
                        <span className="text-[11px] text-slate-600 block">
                          {addOn.parameters.join(', ')}
                        </span>
                        {addOn.note && (
                          <span className="text-[11px] font-semibold text-emerald-700 block">
                            {addOn.note}
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-bold text-[#1D5B9B] tabular-nums shrink-0">
                        +{formatInr(addOn.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {panel.costToCompleteTip && (
              <div className="p-3 rounded-[12px] bg-amber-50/90 border border-amber-200 text-xs text-amber-900 font-medium flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{panel.costToCompleteTip.message}</span>
              </div>
            )}
          </div>

          {/* Pre-Analytical Fasting & Medication Guidelines */}
          <div className="p-4 rounded-[18px] bg-white border border-slate-200 shadow-2xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                Fasting &amp; Pre-Collection Guidelines
              </span>
              {(panel.fastingHours > 0 || !panel.chaiAllowed) && (
                <a
                  href="./preparation-guide.html"
                  className="text-[11px] font-bold text-[#1D5B9B] hover:underline"
                >
                  Fasting &amp; chai rules →
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-start gap-2 p-2.5 rounded-[12px] bg-slate-50 border border-slate-100">
                <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">
                    {panel.fastingHours > 0 ? `${panel.fastingHours}h Fasting Required` : 'No Fasting Required'}
                  </strong>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {panel.fastingNote || 'Sample can be collected at any convenient time.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2.5 rounded-[12px] bg-slate-50 border border-slate-100">
                <Droplets className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">
                    {panel.waterAllowed ? 'Plain Water: Allowed' : 'Water Restrictions Apply'}
                  </strong>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Well-hydrated veins facilitate smooth single-prick collection.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2.5 rounded-[12px] bg-slate-50 border border-slate-100">
                <Coffee className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">
                    {panel.chaiAllowed ? 'Morning Chai: Permitted' : 'Morning Chai/Milk: Hold'}
                  </strong>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Have morning tea right after sample collection.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2.5 rounded-[12px] bg-slate-50 border border-slate-100">
                <Pill className="w-4 h-4 text-[#1D5B9B] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">Prescription Medicines</strong>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Never stop or delay morning insulin, diabetes, BP, or thyroid medicines without consulting your prescribing doctor.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 flex-shrink-0">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <a
              href={`./${panel.id}.html`}
              className="text-xs font-bold text-[#1D5B9B] hover:underline inline-flex items-center min-h-11 whitespace-nowrap"
            >
              Full Page &amp; Areas →
            </a>
            <div className="text-xs text-slate-600 font-medium tabular-nums">
              <span className="font-bold text-[#102A43]">
                {panel.markerBuilder ? 1 + getSelectedMarkers(panel.id).length : panel.parameters.length}
              </span>{' '}
              {panel.markerBuilder ? 'markers' : 'parameters'}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="action-button btn-outline squircle-btn min-h-11 rounded-[14px] font-bold text-xs flex-1 sm:flex-initial whitespace-nowrap"
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={() => {
                handleTogglePanel();
                onClose();
              }}
              className={`squircle-btn apple-pressable min-h-11 rounded-[14px] font-bold text-xs px-5 shadow-md flex-1 sm:flex-initial whitespace-nowrap ${
                allSelected ? 'btn-specular-emerald text-white' : 'action-isolated-primary'
              }`}
            >
              {allSelected ? (
                <>
                  <Check className="h-4 w-4 mr-1.5 stroke-[2.5]" />
                  <span>Panel Added</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-1.5" />
                  <span>Add Complete Panel</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
