import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { medicalTests } from '../../src/data/publishedCatalog';
import { clinicalPanels } from '../../src/data/clinicalPanelManifest';
import {
  calculateSelectionSubtotal,
  findBestBundleUpgrade,
  requisitionReducer,
  requisitionSelectionReducer,
  summarizeBundleConsolidation,
} from '../../src/components/requisition/requisition-store';

const contextSource = readFileSync(resolve(process.cwd(), 'src/components/requisition/RequisitionContext.tsx'), 'utf8');
const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const drawerSource = readFileSync(resolve(process.cwd(), 'src/components/requisition/RequisitionDrawer.tsx'), 'utf8');

describe('requisition selection', () => {
  it('keeps canonical catalog ids, ignores unpublished ids, and deduplicates toggles', () => {
    const first = medicalTests[0].id;
    const second = medicalTests[1].id;
    expect(requisitionReducer([], { type: 'toggle', testId: '__unpublished__' })).toEqual([]);
    expect(requisitionReducer([], { type: 'toggle', testId: first })).toEqual([first]);
    expect(requisitionReducer([first], { type: 'toggle', testId: first })).toEqual([]);
    expect(requisitionReducer([first], { type: 'toggle', testId: second })).toEqual([first, second]);
    expect(requisitionReducer([first, second], { type: 'clear' })).toEqual([]);
  });

  it('prices panels as bundles and removes overlapping constituent tests cleanly', () => {
    const hemogram = clinicalPanels.find((p) => p.id === 'panel-hemogram')!;
    const overlappingTestId = hemogram.constituentTestIds[0];
    const unrelatedTestId = 'web-050';
    const initial = { testIds: [overlappingTestId, unrelatedTestId], panelIds: [] };
    const afterPanelAdd = requisitionSelectionReducer(initial, { type: 'togglePanel', panelId: hemogram.id });
    expect(afterPanelAdd.panelIds).toEqual([hemogram.id]);
    expect(afterPanelAdd.testIds).toEqual([unrelatedTestId]);
    expect(hemogram.transparentPrice).toBe(300);

    const afterPanelRemove = requisitionSelectionReducer(afterPanelAdd, { type: 'togglePanel', panelId: hemogram.id });
    expect(afterPanelRemove.panelIds).toEqual([]);
  });

  it('prevents double-adding an individual test when its covering panel is already selected', () => {
    const hemogram = clinicalPanels.find((p) => p.id === 'panel-hemogram')!;
    const overlappingTestId = hemogram.constituentTestIds[0];
    const unrelatedTestId = 'web-050';

    const withPanel = requisitionSelectionReducer({ testIds: [], panelIds: [] }, { type: 'togglePanel', panelId: hemogram.id });
    const afterCoveredTestToggle = requisitionSelectionReducer(withPanel, { type: 'toggleTest', testId: overlappingTestId });
    expect(afterCoveredTestToggle.panelIds).toEqual([hemogram.id]);
    expect(afterCoveredTestToggle.testIds).toEqual([]);

    const afterUnrelatedTestToggle = requisitionSelectionReducer(afterCoveredTestToggle, { type: 'toggleTest', testId: unrelatedTestId });
    expect(afterUnrelatedTestToggle.testIds).toEqual([unrelatedTestId]);
  });

  it('summarizes overlapping test consolidation and recommends cheaper bundles accurately', () => {
    const hemogram = clinicalPanels.find((p) => p.id === 'panel-hemogram')!;
    const overlapping = [hemogram.constituentTestIds[0], hemogram.constituentTestIds[2]]; // web-001 (200) + web-003 (120) = 320
    const notice = summarizeBundleConsolidation(hemogram.id, overlapping);
    expect(notice).not.toBeNull();
    expect(notice!.panelName).toBe(hemogram.name);
    expect(notice!.panelPrice).toBe(300);
    expect(notice!.replacedTotal).toBe(320);
    expect(notice!.savingsInr).toBe(20);
    expect(notice!.replacedTestNames).toHaveLength(2);

    const selectedTests = overlapping.map((id) => medicalTests.find((t) => t.id === id)!);
    const upgrade = findBestBundleUpgrade(selectedTests, []);
    expect(upgrade).not.toBeNull();
    expect(upgrade!.panel.id).toBe(hemogram.id);
    expect(upgrade!.savingsInr).toBe(20);

    expect(findBestBundleUpgrade(selectedTests, [hemogram.id])).toBeNull();
    expect(findBestBundleUpgrade([selectedTests[0]], [])).toBeNull();
  });

  it('does not persist test selections or collect patient details', () => {
    expect(contextSource).not.toMatch(/localStorage|sessionStorage|patient.?name|address|phone|age|gender/i);
    expect(drawerSource).not.toMatch(/<input|<textarea|patientName|patientPhone|patientAddress/i);
    expect(drawerSource).toContain('rel="noopener noreferrer"');
    expect(drawerSource).toContain('No appointment is booked until the lab confirms.');
    expect(drawerSource).not.toMatch(/collection.?fee|free.?collection|estimated.?total/i);
  });

  it('consolidates KFT (₹500) + standalone Electrolytes (₹300) into ₹700 via the +₹200 add-on', () => {
    const kft = clinicalPanels.find((p) => p.id === 'panel-kft')!;
    const electrolytes = medicalTests.find((t) => t.id === 'web-075')!;
    expect(kft.transparentPrice).toBe(500);
    expect(electrolytes.price).toBe(300);
    expect(kft.parameters).toContain('eGFR');
    expect(kft.parameters).toContain('Serum Uric Acid');
    expect(kft.addOns?.[0].price).toBe(200);
    expect(kft.addOns?.[0].parameters).toContain('Ionized Calcium (iCa2+)');
    expect(kft.addOns?.[0].parameters.join(' ')).not.toMatch(/magnesium/i);

    // Standalone Electrolytes selected first, then KFT panel added -> auto-consolidates to ₹700
    const notice = summarizeBundleConsolidation('panel-kft', ['web-075']);
    expect(notice).not.toBeNull();
    expect(notice!.panelPrice).toBe(700);
    expect(notice!.savingsInr).toBe(100);
    const afterKft = requisitionSelectionReducer(
      { testIds: ['web-075'], panelIds: [], panelAddOnIds: {} },
      { type: 'togglePanel', panelId: 'panel-kft' },
    );
    expect(afterKft.testIds).toEqual([]);
    expect(afterKft.panelIds).toEqual(['panel-kft']);
    expect(afterKft.panelAddOnIds?.['panel-kft']).toEqual(['kft-electrolytes']);
    expect(calculateSelectionSubtotal(afterKft)).toBe(700);

    // KFT selected first, then standalone Electrolytes toggled -> activates add-on (+₹200 -> ₹700, never ₹800)
    const kftOnly = requisitionSelectionReducer(
      { testIds: [], panelIds: [], panelAddOnIds: {} },
      { type: 'togglePanel', panelId: 'panel-kft' },
    );
    expect(calculateSelectionSubtotal(kftOnly)).toBe(500);
    const withAddOn = requisitionSelectionReducer(kftOnly, { type: 'toggleTest', testId: 'web-075' });
    expect(withAddOn.testIds).toEqual([]);
    expect(withAddOn.panelAddOnIds?.['panel-kft']).toEqual(['kft-electrolytes']);
    expect(calculateSelectionSubtotal(withAddOn)).toBe(700);

    // Toggling the add-on directly turns it off back to ₹500
    const backToBase = requisitionSelectionReducer(withAddOn, {
      type: 'toggleAddOn',
      panelId: 'panel-kft',
      addOnId: 'kft-electrolytes',
    });
    expect(calculateSelectionSubtotal(backToBase)).toBe(500);
  });

  it('mounts the request state only on the public home/catalog shell', () => {
    expect(appSource).toContain('<RequisitionProvider>');
    expect(appSource).toContain('<RequisitionDrawer />');
  });
});
