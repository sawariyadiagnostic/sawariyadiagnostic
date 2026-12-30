import { clinicalPanels, type ClinicalPanel } from './clinicalPanelManifest';
import { medicalTests, type MedicalTest } from './publishedCatalog';
import { CENTRAL_LAB_HUB } from './serviceCoverage';

export interface PanelPageSpec {
  slug: string;
  panel: ClinicalPanel;
  title: string;
  description: string;
  constituentTests: readonly MedicalTest[];
  constituentStandaloneSum: number;
  savingsInr: number;
  relatedSlugs: readonly string[];
}

const testsById = new Map(medicalTests.map((test) => [test.id.toLowerCase(), test]));

export function buildPanelSeoTitle(panel: ClinicalPanel): string {
  const shortLabel = panel.shortCode ? ` (${panel.shortCode})` : '';
  return `${panel.name}${shortLabel} Test Price, Parameters & Home Collection | Sawariya Diagnostic`;
}

export function buildPanelSeoDescription(panel: ClinicalPanel): string {
  const fastingClause = panel.fastingHours > 0 ? `${panel.fastingHours}h fasting` : 'no strict fasting';
  return `${panel.name} at ₹${panel.transparentPrice.toLocaleString('en-IN')} (${panel.parameters.length} parameters, ${fastingClause}, ${panel.turnaroundEstimate}). Single-prick home collection across Charkhi Dadri, Loharu, Mahendragarh, Narnaul & 185+ places via ${CENTRAL_LAB_HUB.name}.`;
}

export const PANEL_PAGES: readonly PanelPageSpec[] = clinicalPanels.map((panel, index) => {
  const constituentTests = panel.constituentTestIds.flatMap((id) => {
    const test = testsById.get(id.toLowerCase());
    return test ? [test] : [];
  });
  const constituentStandaloneSum = constituentTests.reduce((sum, test) => sum + test.price, 0);
  const savingsInr = Math.max(0, constituentStandaloneSum - panel.transparentPrice);

  const siblingPanels = clinicalPanels.filter((_, i) => i !== index);
  const sameDept = siblingPanels.filter((other) => other.department === panel.department);
  const otherDept = siblingPanels.filter((other) => other.department !== panel.department);
  const relatedSlugs = [...sameDept, ...otherDept].slice(0, 4).map((other) => other.id);

  return {
    slug: panel.id,
    panel,
    title: buildPanelSeoTitle(panel),
    description: buildPanelSeoDescription(panel),
    constituentTests,
    constituentStandaloneSum,
    savingsInr,
    relatedSlugs,
  };
});

export const PANEL_PAGES_BY_SLUG = new Map(
  PANEL_PAGES.map((page) => [page.slug, page]),
);
