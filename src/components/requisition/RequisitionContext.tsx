import { useCallback, useMemo, useReducer, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { formatInr } from '@/lib/utils';
import {
  RequisitionContext,
  panelsById,
  requisitionSelectionReducer,
  summarizeBundleConsolidation,
  testsById,
  type BundleConsolidationNotice,
} from './requisition-store';

export function RequisitionProvider({ children }: { children: ReactNode }) {
  const [selection, dispatch] = useReducer(requisitionSelectionReducer, { testIds: [], panelIds: [] });
  const [isOpen, setOpen] = useState(false);
  const [consolidationNotice, setConsolidationNotice] = useState<BundleConsolidationNotice | null>(null);

  const toggleTest = useCallback((testId: string) => {
    dispatch({ type: 'toggleTest', testId });
  }, []);

  const dismissConsolidationNotice = useCallback(() => {
    setConsolidationNotice(null);
  }, []);

  const togglePanel = useCallback(
    (panelId: string) => {
      const isAlreadySelected = selection.panelIds.includes(panelId);

      if (!isAlreadySelected) {
        const notice = summarizeBundleConsolidation(panelId, selection.testIds);
        if (notice) {
          setConsolidationNotice(notice);
          const count = notice.replacedTestNames.length;
          const countLabel = count === 1 ? '1 included test' : `${count} included tests`;
          if (notice.savingsInr > 0) {
            toast.success(
              `${notice.panelName} (${formatInr(notice.panelPrice)}) replaced ${countLabel} (${formatInr(notice.replacedTotal)}) — you save ${formatInr(notice.savingsInr)}.`,
            );
          } else if (notice.savingsInr === 0) {
            toast.success(
              `${notice.panelName} (${formatInr(notice.panelPrice)}) consolidated ${countLabel} with no duplicate charge.`,
            );
          } else {
            toast.success(
              `${notice.panelName} (${formatInr(notice.panelPrice)}) replaced ${countLabel} (${formatInr(notice.replacedTotal)}) so you aren’t billed twice.`,
            );
          }
        }
      } else if (consolidationNotice?.panelId === panelId) {
        setConsolidationNotice(null);
      }

      dispatch({ type: 'togglePanel', panelId });
    },
    [consolidationNotice?.panelId, selection.panelIds, selection.testIds],
  );

  const clearRequest = useCallback(() => {
    setConsolidationNotice(null);
    dispatch({ type: 'clear' });
  }, []);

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
      consolidationNotice,
      dismissConsolidationNotice,
    };
  }, [
    isOpen,
    selection.testIds,
    selection.panelIds,
    toggleTest,
    togglePanel,
    clearRequest,
    consolidationNotice,
    dismissConsolidationNotice,
  ]);

  return <RequisitionContext.Provider value={value}>{children}</RequisitionContext.Provider>;
}
