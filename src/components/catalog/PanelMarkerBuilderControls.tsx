import { Check, Lock } from 'lucide-react';
import type { ClinicalPanelMarkerBuilder } from '@/data/clinicalPanelManifest';
import { formatInr } from '@/lib/utils';

interface PanelMarkerBuilderControlsProps {
  panelId: string;
  builder: ClinicalPanelMarkerBuilder;
  selectedOptionIds: string[];
  onToggleOption: (panelId: string, testId: string) => void;
  onApplyPreset: (panelId: string, optionIds: string[]) => void;
}

export function PanelMarkerBuilderControls({
  panelId,
  builder,
  selectedOptionIds,
  onToggleOption,
  onApplyPreset,
}: PanelMarkerBuilderControlsProps) {
  const selectedSet = new Set(selectedOptionIds);
  const totalCount = 1 + selectedSet.size;
  const currentPrice = builder.priceByTotalCount[totalCount] ?? 0;

  return (
    <div className="space-y-2.5 pt-2 border-t border-slate-100">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Customize Markers ({totalCount} selected)
        </span>
        <span className="text-xs font-bold text-[#1D5B9B] tabular-nums">
          {formatInr(currentPrice)}
        </span>
      </div>

      {/* Quick Presets */}
      <div className="grid grid-cols-2 gap-1.5">
        {builder.presets.map((preset) => {
          const isMatch =
            preset.optionIds.length === selectedSet.size &&
            preset.optionIds.every((id) => selectedSet.has(id));
          const presetPrice = builder.priceByTotalCount[1 + preset.optionIds.length];
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(panelId, preset.optionIds)}
              aria-pressed={isMatch}
              className={`min-h-[44px] px-2 py-1.5 rounded-lg text-[11px] leading-tight font-semibold border transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isMatch
                  ? 'border-[#1D5B9B] bg-blue-50 text-[#1D5B9B]'
                  : 'border-slate-200 bg-white text-slate-700 [@media(hover:hover)]:hover:border-slate-300'
              }`}
            >
              <span className="block">{preset.label}</span>
              <span className="block font-bold mt-0.5">{formatInr(presetPrice)}</span>
            </button>
          );
        })}
      </div>

      {/* Fixed + Toggleable Markers (role=checkbox buttons; no <input>) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold min-h-[44px]">
          <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
          <span>{builder.fixedLabel}</span>
        </div>

        {builder.options.map((opt) => {
          const checked = selectedSet.has(opt.testId);
          return (
            <button
              key={opt.testId}
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => onToggleOption(panelId, opt.testId)}
              className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-semibold text-left min-h-[44px] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                checked
                  ? 'border-[#1D5B9B] bg-blue-50/70 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-700 [@media(hover:hover)]:hover:border-slate-300'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  checked ? 'border-[#1D5B9B] bg-[#1D5B9B] text-white' : 'border-slate-300 bg-white'
                }`}
              >
                {checked && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-600 tabular-nums">
        Tier pricing: 1 = ₹300 · 2 = ₹500 · 3 = ₹540 · 4 = ₹650 · All 5 = ₹700
      </p>
    </div>
  );
}
