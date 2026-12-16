import { createContext, useCallback, useContext, useMemo, useReducer, useState, type ReactNode } from 'react';
import { clinicalPanels, type ClinicalPanel } from '../../data/clinicalPanelManifest';
import { medicalTests, type MedicalTest } from '../../data/publishedCatalog';

const publishedTestIds = new Set(medicalTests.map((test) => test.id));
const publishedPanelIds = new Set(clinicalPanels.map((panel) => panel.id));
const testsById = new Map(medicalTests.map((test) => [test.id, test]));
const panelsById = new Map(clinicalPanels.map((panel) => [panel.id, panel]));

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

interface RequisitionValue {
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
}

const RequisitionContext = createContext<RequisitionValue | null>(null);

export function RequisitionProvider({ children }: { children: ReactNode }) {
  const [selection, dispatch] = useReducer(requisitionSelectionReducer, { testIds: [], panelIds: [] });
  const [isOpen, setOpen] = useState(false);
  const toggleTest = useCallback((testId: string) => dispatch({ type: 'toggleTest', testId }), []);
  const togglePanel = useCallback((panelId: string) => dispatch({ type: 'togglePanel', panelId }), []);
  const clearRequest = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(() => {
    const selectedTestSet = new Set(selection.testIds);
    const selectedPanelSet = new Set(selection.panelIds);
    const selectedPanels = selection.panelIds.flatMap((id) => {
      const panel = panelsById.get(id);
      return panel ? [panel] : [];
    });
    return {
      selectedTests: selection.testIds.flatMap((id) => {
        const item = testsById.get(id);
        return item ? [item] : [];
      }),
      selectedPanels,
      isSelected: (testId: string) => selectedTestSet.has(testId),
      isPanelSelected: (panelId: string) => selectedPanelSet.has(panelId),
      getCoveringPanel: (testId: string) =>
        selectedPanels.find((panel) =>
          panel.constituentTestIds.some((id) => id.toLowerCase() === testId.toLowerCase()),
        ),
      toggleTest,
      togglePanel,
      clearRequest,
      isOpen,
      setOpen,
    };
  }, [isOpen, selection.testIds, selection.panelIds, toggleTest, togglePanel, clearRequest]);

  return <RequisitionContext.Provider value={value}>{children}</RequisitionContext.Provider>;
}

export function useRequisition() {
  const value = useContext(RequisitionContext);
  if (!value) throw new Error('useRequisition must be used inside RequisitionProvider');
  return value;
}
