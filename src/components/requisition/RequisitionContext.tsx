import { useCallback, useMemo, useReducer, useState, type ReactNode } from 'react';
import {
  RequisitionContext,
  panelsById,
  requisitionSelectionReducer,
  testsById,
} from './requisition-store';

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
