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
}

export type RequisitionSelectionAction =
  | { type: 'toggleTest'; testId?: string }
  | { type: 'togglePanel'; panelId?: string }
  | { type: 'clear' };

export function requisitionSelectionReducer(
  state: RequisitionSelectionState,
  action: RequisitionSelectionAction,
): RequisitionSelectionState {
  if (action.type === 'clear') return { testIds: [], panelIds: [] };

  if (action.type === 'toggleTest') {
    if (!action.testId || !publishedTestIds.has(action.testId)) return state;
    const isCoveredBySelectedPanel = state.panelIds.some((panelId) =>
      panelsById.get(panelId)?.constituentTestIds.some((id) => id.toLowerCase() === action.testId?.toLowerCase()),
    );
    if (isCoveredBySelectedPanel && !state.testIds.includes(action.testId)) {
      return state;
    }
    return {
      ...state,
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
      };
    }
    const panel = panelsById.get(action.panelId);
    const coveredTestIds = new Set(panel?.constituentTestIds ?? []);
    return {
      testIds: state.testIds.filter((id) => !coveredTestIds.has(id)),
      panelIds: [...state.panelIds, action.panelId],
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
  if (replacedTests.length === 0) return null;

  const replacedTotal = replacedTests.reduce((sum, test) => sum + test.price, 0);
  return {
    panelId: panel.id,
    panelName: panel.name,
    panelPrice: panel.transparentPrice,
    replacedTestNames: replacedTests.map((test) => test.name),
    replacedTotal,
    savingsInr: replacedTotal - panel.transparentPrice,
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
  isSelected: (testId: string) => boolean;
  isPanelSelected: (panelId: string) => boolean;
  getCoveringPanel: (testId: string) => ClinicalPanel | undefined;
  toggleTest: (testId: string) => void;
  togglePanel: (panelId: string) => void;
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
