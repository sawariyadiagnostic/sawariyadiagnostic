import { useCallback, useMemo, useReducer, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { formatInr } from '@/lib/utils';
import {
  RequisitionContext,
  calculateSelectionSubtotal,
  getEffectivePanelPrice,
  getSelectedPanelMarkerIds,
  panelsById,
  requisitionSelectionReducer,
  summarizeBundleConsolidation,
  testsById,
  type BundleConsolidationNotice,
} from './requisition-store';

export function RequisitionProvider({ children }: { children: ReactNode }) {
  const [selection, dispatch] = useReducer(requisitionSelectionReducer, {
    testIds: [],
    panelIds: [],
    panelAddOnIds: {},
    panelMarkerIds: {},
  });
  const [isOpen, setOpen] = useState(false);
  const [consolidationNotice, setConsolidationNotice] = useState<BundleConsolidationNotice | null>(null);

  const toggleTest = useCallback((testId: string) => {
    const panelWithAddOn = selection.panelIds
      .map((panelId) => panelsById.get(panelId))
      .find((panel) =>
        panel?.addOns?.some((addOn) => addOn.coveredTestIds.includes(testId)),
      );
    if (panelWithAddOn) {
      const addOn = panelWithAddOn.addOns?.find((entry) => entry.coveredTestIds.includes(testId));
      const standalone = testsById.get(testId);
      if (addOn && standalone && !selection.panelAddOnIds?.[panelWithAddOn.id]?.includes(addOn.id)) {
        const savings = standalone.price - addOn.price;
        toast.success(
          `Added ${addOn.name} to ${panelWithAddOn.name} for ${formatInr(addOn.price)} (${formatInr(panelWithAddOn.transparentPrice + addOn.price)} total)${savings > 0 ? ` — you save ${formatInr(savings)} vs. ${formatInr(standalone.price)} separately.` : '.'}`,
        );
      }
    }
    dispatch({ type: 'toggleTest', testId });
  }, [selection.panelAddOnIds, selection.panelIds]);

  const toggleAddOn = useCallback((panelId: string, addOnId: string) => {
    dispatch({ type: 'toggleAddOn', panelId, addOnId });
  }, []);

  const toggleMarker = useCallback((panelId: string, testId: string) => {
    dispatch({ type: 'toggleMarker', panelId, testId });
  }, []);

  const setMarkers = useCallback((panelId: string, testIds: string[]) => {
    dispatch({ type: 'setMarkers', panelId, testIds });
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
    const addOnMap = selection.panelAddOnIds ?? {};
    const markerMap = selection.panelMarkerIds ?? {};
    const selectedPanels = selection.panelIds.flatMap((id) => {
      const panel = panelsById.get(id);
      return panel ? [panel] : [];
    });
    const subtotalInr = calculateSelectionSubtotal(selection);
    return {
      selectedTests: selection.testIds.flatMap((id) => {
        const item = testsById.get(id);
        return item ? [item] : [];
      }),
      selectedPanels,
      panelAddOnIds: addOnMap,
      panelMarkerIds: markerMap,
      subtotalInr,
      isSelected: (testId: string) => selectedTestSet.has(testId),
      isPanelSelected: (panelId: string) => selectedPanelSet.has(panelId),
      isAddOnSelected: (panelId: string, addOnId: string) =>
        Boolean(addOnMap[panelId]?.includes(addOnId)),
      getSelectedMarkers: (panelId: string) => getSelectedPanelMarkerIds(panelId, markerMap),
      getPanelEffectivePrice: (panelId: string) =>
        getEffectivePanelPrice(panelId, addOnMap, markerMap),
      getCoveringPanel: (testId: string) =>
        selectedPanels.find((panel) =>
          panel.constituentTestIds.some((id) => id.toLowerCase() === testId.toLowerCase()),
        ),
      toggleTest,
      togglePanel,
      toggleAddOn,
      toggleMarker,
      setMarkers,
      clearRequest,
      isOpen,
      setOpen,
      consolidationNotice,
      dismissConsolidationNotice,
    };
  }, [
    isOpen,
    selection,
    toggleTest,
    togglePanel,
    toggleAddOn,
    toggleMarker,
    setMarkers,
    clearRequest,
    consolidationNotice,
    dismissConsolidationNotice,
  ]);

  return <RequisitionContext.Provider value={value}>{children}</RequisitionContext.Provider>;
}
