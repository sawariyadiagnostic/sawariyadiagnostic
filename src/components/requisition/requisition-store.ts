import { createContext, useContext } from 'react';
import { clinicalPanels, type ClinicalPanel } from '../../data/clinicalPanelManifest';
import { medicalTests, type MedicalTest } from '../../data/publishedCatalog';

export const publishedTestIds = new Set(medicalTests.map((test) => test.id));
export const publishedPanelIds = new Set(clinicalPanels.map((panel) => panel.id));
export const testsById = new Map(medicalTests.map((test) => [test.id, test]));
export const panelsById = new Map(clinicalPanels.map((panel) => [panel.id, panel]));

export function requisitionReducer(ids: string[], action: { type: 'toggle' | 'clear'; testId?: string }) {
  if (action.type === 'clear') return [];
  if (!action.testId || !publishedTestIds.has(action.testId)) return ids;
  return ids.includes(action.testId) ? ids.filter((id) => id !== action.testId) : [...ids, action.testId];
}

export interface RequisitionSelectionState {
  testIds: string[];
  panelIds: string[];
  panelAddOnIds?: Record<string, string[]>;
  panelMarkerIds?: Record<string, string[]>;
}

export type RequisitionSelectionAction =
  | { type: 'toggleTest'; testId?: string }
  | { type: 'togglePanel'; panelId?: string }
  | { type: 'toggleAddOn'; panelId?: string; addOnId?: string }
  | { type: 'toggleMarker'; panelId?: string; testId?: string }
  | { type: 'setMarkers'; panelId?: string; testIds?: string[] }
  | { type: 'clear' };

export function getSelectedPanelMarkerIds(
  panelId: string,
  panelMarkerIds?: Record<string, string[]>,
): string[] {
  const builder = panelsById.get(panelId)?.markerBuilder;
  if (!builder) return [];
  if (panelMarkerIds && Object.prototype.hasOwnProperty.call(panelMarkerIds, panelId)) {
    const valid = new Set(builder.options.map((o) => o.testId));
    return (panelMarkerIds[panelId] ?? []).filter((id) => valid.has(id));
  }
  return [...builder.defaultOptionIds];
}

export function getEffectivePanelPrice(
  panelId: string,
  panelAddOnIds?: Record<string, string[]>,
  panelMarkerIds?: Record<string, string[]>,
): number {
  const panel = panelsById.get(panelId);
  if (!panel) return 0;
  if (panel.markerBuilder) {
    const totalCount = 1 + getSelectedPanelMarkerIds(panelId, panelMarkerIds).length;
    const tiered = panel.markerBuilder.priceByTotalCount[totalCount];
    if (typeof tiered === 'number') return tiered;
  }
  const addOnsSum = getSelectedPanelAddOns(panelId, panelAddOnIds).reduce(
    (sum, addOn) => sum + addOn.price,
    0,
  );
  return panel.transparentPrice + addOnsSum;
}

export function formatPanelMarkerSummary(
  panelId: string,
  panelMarkerIds?: Record<string, string[]>,
): string | null {
  const builder = panelsById.get(panelId)?.markerBuilder;
  if (!builder) return null;
  const chosenIds = new Set(getSelectedPanelMarkerIds(panelId, panelMarkerIds));
  const chosenLabels = builder.options
    .filter((o) => chosenIds.has(o.testId))
    .map((o) => o.shortLabel);
  return chosenLabels.length ? `TSH + ${chosenLabels.join(', ')}` : 'TSH only';
}

function findCoveringPanelAddOn(panelIds: string[], testId: string) {
  const target = testId.toLowerCase();
  for (const panelId of panelIds) {
    const panel = panelsById.get(panelId);
    const addOn = panel?.addOns?.find((entry) =>
      entry.coveredTestIds.some((id) => id.toLowerCase() === target),
    );
    if (panel && addOn) return { panel, addOn };
  }
  return null;
}

export function getSelectedPanelAddOns(
  panelId: string,
  panelAddOnIds?: Record<string, string[]>,
) {
  const panel = panelsById.get(panelId);
  const selectedIds = new Set(panelAddOnIds?.[panelId] ?? []);
  return panel?.addOns?.filter((addOn) => selectedIds.has(addOn.id)) ?? [];
}

export function calculateSelectionSubtotal(state: RequisitionSelectionState): number {
  const panelsTotal = state.panelIds.reduce(
    (sum, panelId) => sum + getEffectivePanelPrice(panelId, state.panelAddOnIds, state.panelMarkerIds),
    0,
  );
  const testsTotal = state.testIds.reduce((sum, testId) => {
    const test = testsById.get(testId);
    return sum + (test ? test.price : 0);
  }, 0);
  return panelsTotal + testsTotal;
}

function enableAddOn(
  addOnMap: Record<string, string[]>,
  panelId: string,
  addOnId: string,
): Record<string, string[]> {
  const existing = addOnMap[panelId] ?? [];
  if (existing.includes(addOnId)) return addOnMap;
  return { ...addOnMap, [panelId]: [...existing, addOnId] };
}

function removePanelAddOns(
  addOnMap: Record<string, string[]>,
  panelId: string,
): Record<string, string[]> {
  if (!(panelId in addOnMap)) return addOnMap;
  const next = { ...addOnMap };
  delete next[panelId];
  return next;
}

function findCoveringMarkerBuilder(panelIds: string[], testId: string) {
  for (const panelId of panelIds) {
    const panel = panelsById.get(panelId);
    const builder = panel?.markerBuilder;
    if (!panel || !builder) continue;
    if (builder.fixedTestId === testId || builder.options.some((o) => o.testId === testId)) {
      return { panel, builder };
    }
  }
  return null;
}

export function requisitionSelectionReducer(
  state: RequisitionSelectionState,
  action: RequisitionSelectionAction,
): RequisitionSelectionState {
  const addOnMap = state.panelAddOnIds ?? {};
  const markerMap = state.panelMarkerIds ?? {};
  if (action.type === 'clear') return { testIds: [], panelIds: [], panelAddOnIds: {}, panelMarkerIds: {} };

  if (action.type === 'toggleTest') {
    if (!action.testId || !publishedTestIds.has(action.testId)) return state;
    const matchedBuilder = findCoveringMarkerBuilder(state.panelIds, action.testId);
    if (matchedBuilder) {
      if (matchedBuilder.builder.fixedTestId === action.testId) return state;
      const current = getSelectedPanelMarkerIds(matchedBuilder.panel.id, markerMap);
      if (!current.includes(action.testId)) {
        return {
          ...state,
          panelMarkerIds: { ...markerMap, [matchedBuilder.panel.id]: [...current, action.testId] },
        };
      }
      return state;
    }
    const isCoveredBySelectedPanel = state.panelIds.some((panelId) =>
      panelsById.get(panelId)?.constituentTestIds.some((id) => id.toLowerCase() === action.testId?.toLowerCase()),
    );
    if (isCoveredBySelectedPanel && !state.testIds.includes(action.testId)) {
      return state;
    }
    const matchingAddOn = findCoveringPanelAddOn(state.panelIds, action.testId);
    if (matchingAddOn && !state.testIds.includes(action.testId)) {
      const nextAddOns = enableAddOn(addOnMap, matchingAddOn.panel.id, matchingAddOn.addOn.id);
      return { ...state, panelAddOnIds: nextAddOns };
    }
    return {
      ...state,
      panelAddOnIds: addOnMap,
      panelMarkerIds: markerMap,
      testIds: requisitionReducer(state.testIds, { type: 'toggle', testId: action.testId }),
    };
  }

  if (action.type === 'togglePanel') {
    if (!action.panelId || !publishedPanelIds.has(action.panelId)) return state;
    const isAlreadyAdded = state.panelIds.includes(action.panelId);
    if (isAlreadyAdded) {
      return {
        ...state,
        panelIds: state.panelIds.filter((id) => id !== action.panelId),
        panelAddOnIds: removePanelAddOns(addOnMap, action.panelId),
        panelMarkerIds: removePanelAddOns(markerMap, action.panelId),
      };
    }
    const panel = panelsById.get(action.panelId);
    const coveredTestIds = new Set(panel?.constituentTestIds ?? []);
    let nextAddOns = addOnMap;
    let nextMarkers = markerMap;
    const absorbed = new Set<string>();
    for (const addOn of panel?.addOns ?? []) {
      const hasStandalone = state.testIds.some((id) => addOn.coveredTestIds.includes(id));
      if (hasStandalone) {
        nextAddOns = enableAddOn(nextAddOns, action.panelId, addOn.id);
        addOn.coveredTestIds.forEach((id) => absorbed.add(id));
      }
    }
    if (panel?.markerBuilder) {
      const b = panel.markerBuilder;
      const optionSet = new Set(b.options.map((o) => o.testId));
      const standaloneOpts = state.testIds.filter((id) => optionSet.has(id));
      const hasFixedStandalone = state.testIds.includes(b.fixedTestId);
      if (standaloneOpts.length > 0 || hasFixedStandalone) {
        const chosen = standaloneOpts.length > 0 ? standaloneOpts : [...b.defaultOptionIds];
        nextMarkers = { ...nextMarkers, [action.panelId]: chosen };
        absorbed.add(b.fixedTestId);
        b.options.forEach((o) => {
          if (chosen.includes(o.testId)) absorbed.add(o.testId);
        });
      }
    }
    return {
      testIds: state.testIds.filter((id) => !coveredTestIds.has(id) && !absorbed.has(id)),
      panelIds: [...state.panelIds, action.panelId],
      panelAddOnIds: nextAddOns,
      panelMarkerIds: nextMarkers,
    };
  }

  if (action.type === 'toggleMarker') {
    if (!action.panelId || !action.testId) return state;
    const panel = panelsById.get(action.panelId);
    const builder = panel?.markerBuilder;
    if (!panel || !builder) return state;
    if (!builder.options.some((o) => o.testId === action.testId)) return state;
    const current = getSelectedPanelMarkerIds(panel.id, markerMap);
    const updated = current.includes(action.testId)
      ? current.filter((id) => id !== action.testId)
      : [...current, action.testId];
    return {
      ...state,
      testIds: state.testIds.filter((id) => id !== builder.fixedTestId && id !== action.testId),
      panelIds: state.panelIds.includes(panel.id) ? state.panelIds : [...state.panelIds, panel.id],
      panelMarkerIds: { ...markerMap, [panel.id]: updated },
    };
  }

  if (action.type === 'setMarkers') {
    if (!action.panelId) return state;
    const panel = panelsById.get(action.panelId);
    const builder = panel?.markerBuilder;
    if (!panel || !builder) return state;
    const valid = new Set(builder.options.map((o) => o.testId));
    const chosen = (action.testIds ?? []).filter((id) => valid.has(id));
    const chosenSet = new Set([builder.fixedTestId, ...chosen]);
    return {
      ...state,
      testIds: state.testIds.filter((id) => !chosenSet.has(id)),
      panelIds: state.panelIds.includes(panel.id) ? state.panelIds : [...state.panelIds, panel.id],
      panelMarkerIds: { ...markerMap, [panel.id]: chosen },
    };
  }

  if (action.type === 'toggleAddOn') {
    if (!action.panelId || !action.addOnId) return state;
    const panel = panelsById.get(action.panelId);
    const addOn = panel?.addOns?.find((entry) => entry.id === action.addOnId);
    if (!panel || !addOn) return state;
    const isPanelAdded = state.panelIds.includes(panel.id);
    const existing = addOnMap[panel.id] ?? [];
    if (isPanelAdded && existing.includes(addOn.id)) {
      const updated = existing.filter((id) => id !== addOn.id);
      return {
        ...state,
        panelAddOnIds: updated.length ? { ...addOnMap, [panel.id]: updated } : removePanelAddOns(addOnMap, panel.id),
      };
    }
    const coveredSet = new Set([...panel.constituentTestIds, ...addOn.coveredTestIds]);
    return {
      testIds: isPanelAdded ? state.testIds.filter((id) => !addOn.coveredTestIds.includes(id)) : state.testIds.filter((id) => !coveredSet.has(id)),
      panelIds: isPanelAdded ? state.panelIds : [...state.panelIds, panel.id],
      panelAddOnIds: enableAddOn(addOnMap, panel.id, addOn.id),
    };
  }

  return state;
}

export interface BundleConsolidationNotice {
  panelId: string;
  panelName: string;
  panelPrice: number;
  replacedTestNames: string[];
  replacedTotal: number;
  savingsInr: number;
}

export interface BundleUpgradeSuggestion {
  panel: ClinicalPanel;
  matchedTests: MedicalTest[];
  matchedTotal: number;
  savingsInr: number;
}

/** Summarizes which selected individual tests are replaced when a panel is added. */
export function summarizeBundleConsolidation(
  panelId: string,
  selectedTestIds: string[],
): BundleConsolidationNotice | null {
  const panel = panelsById.get(panelId);
  if (!panel || selectedTestIds.length === 0) return null;

  const coveredSet = new Set(panel.constituentTestIds.map((id) => id.toLowerCase()));
  const replacedTests = selectedTestIds.flatMap((id) => {
    if (!coveredSet.has(id.toLowerCase())) return [];
    const test = testsById.get(id);
    return test ? [test] : [];
  });

  const activatedAddOns = (panel.addOns ?? []).filter((addOn) =>
    selectedTestIds.some((id) => addOn.coveredTestIds.includes(id)),
  );
  const addOnReplacedTests = activatedAddOns.flatMap((addOn) =>
    addOn.coveredTestIds.flatMap((id) => {
      if (!selectedTestIds.includes(id)) return [];
      const test = testsById.get(id);
      return test ? [test] : [];
    }),
  );

  const allReplaced = [...replacedTests, ...addOnReplacedTests];
  if (allReplaced.length === 0) return null;

  const addOnTotal = activatedAddOns.reduce((sum, addOn) => sum + addOn.price, 0);
  const panelPrice = panel.transparentPrice + addOnTotal;
  const replacedTotal = allReplaced.reduce((sum, test) => sum + test.price, 0);
  const panelName = activatedAddOns.length
    ? `${panel.name} + ${activatedAddOns.map((a) => a.name).join(', ')}`
    : panel.name;
  const savingsInr = activatedAddOns.length && replacedTests.length === 0
    ? addOnReplacedTests.reduce((sum, test) => sum + test.price, 0) - addOnTotal
    : replacedTotal - panelPrice;

  return {
    panelId: panel.id,
    panelName,
    panelPrice,
    replacedTestNames: allReplaced.map((test) => test.name),
    replacedTotal,
    savingsInr,
  };
}

/** Finds an unselected panel that covers 2+ selected tests without increasing cost. */
export function findBestBundleUpgrade(
  selectedTests: MedicalTest[],
  selectedPanelIds: string[],
): BundleUpgradeSuggestion | null {
  if (selectedTests.length < 2) return null;
  const activePanels = new Set(selectedPanelIds);
  let best: BundleUpgradeSuggestion | null = null;

  for (const panel of panelsById.values()) {
    if (activePanels.has(panel.id)) continue;
    const coveredSet = new Set(panel.constituentTestIds.map((id) => id.toLowerCase()));
    const matchedTests = selectedTests.filter((test) => coveredSet.has(test.id.toLowerCase()));
    if (matchedTests.length < 2) continue;

    const matchedTotal = matchedTests.reduce((sum, test) => sum + test.price, 0);
    const savingsInr = matchedTotal - panel.transparentPrice;
    if (savingsInr < 0) continue;

    if (
      !best ||
      savingsInr > best.savingsInr ||
      (savingsInr === best.savingsInr && matchedTests.length > best.matchedTests.length)
    ) {
      best = { panel, matchedTests, matchedTotal, savingsInr };
    }
  }

  return best;
}

export interface RequisitionValue {
  selectedTests: MedicalTest[];
  selectedPanels: ClinicalPanel[];
  panelAddOnIds: Record<string, string[]>;
  panelMarkerIds: Record<string, string[]>;
  subtotalInr: number;
  isSelected: (testId: string) => boolean;
  isPanelSelected: (panelId: string) => boolean;
  isAddOnSelected: (panelId: string, addOnId: string) => boolean;
  getSelectedMarkers: (panelId: string) => string[];
  getPanelEffectivePrice: (panelId: string) => number;
  getCoveringPanel: (testId: string) => ClinicalPanel | undefined;
  toggleTest: (testId: string) => void;
  togglePanel: (panelId: string) => void;
  toggleAddOn: (panelId: string, addOnId: string) => void;
  toggleMarker: (panelId: string, testId: string) => void;
  setMarkers: (panelId: string, testIds: string[]) => void;
  clearRequest: () => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  consolidationNotice?: BundleConsolidationNotice | null;
  dismissConsolidationNotice?: () => void;
}

export const RequisitionContext = createContext<RequisitionValue | null>(null);

export function useRequisition() {
  const value = useContext(RequisitionContext);
  if (!value) throw new Error('useRequisition must be used inside RequisitionProvider');
  return value;
}
