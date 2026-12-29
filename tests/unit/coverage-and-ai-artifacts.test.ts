import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clinicalPanels } from '../../src/data/clinicalPanelManifest';
import { medicalTests } from '../../src/data/publishedCatalog';
import {
  BRANCH_EXPANSION_NOTICE,
  CATCHMENT_LOCATIONS,
  CENTRAL_LAB_HUB,
  MAJOR_CITIES,
  OUTSTATION_COLLECTION_POLICY,
  checkCoverageMatch,
} from '../../src/data/serviceCoverage';

const root = resolve(process.cwd());
const FORBIDDEN_LEAK_RE =
  /provenance|source_file|b2b|wholesale|floor_?price|floorPrice|margin|profit|review_ledgers|original_text|blockersPreserved|commercialRisksPreserved/i;

describe('service coverage canonical data & matching', () => {
  it('defines the central hub, outstation ₹1,000+ policy, and honest branch notice', () => {
    expect(CENTRAL_LAB_HUB.locality).toBe('Charkhi Dadri');
    expect(CENTRAL_LAB_HUB.postalCode).toBe('127306');
    expect(CENTRAL_LAB_HUB.labHours).toContain('24×7');
    expect(CENTRAL_LAB_HUB.homeCollectionHours).toBe('07:00 AM–07:00 PM');

    expect(OUTSTATION_COLLECTION_POLICY.minimumOrderInr).toBe(1000);
    expect(OUTSTATION_COLLECTION_POLICY.states).toEqual(['Haryana', 'Delhi', 'Rajasthan']);

    expect(BRANCH_EXPANSION_NOTICE.status).toBe('in_preparation');
    expect(BRANCH_EXPANSION_NOTICE.inPersonVisitOpen).toBe(false);
    expect(BRANCH_EXPANSION_NOTICE.homeCollectionAvailable).toBe(true);
    expect(BRANCH_EXPANSION_NOTICE.corridors).toEqual(['Mahendragarh', 'Narnaul']);
  });

  it('includes all 10 major cities and all 180+ catchment locations across corridors', () => {
    const cityNames = MAJOR_CITIES.map((c) => c.name);
    for (const expected of [
      'Charkhi Dadri',
      'Delhi',
      'Gurugram',
      'Bhiwani',
      'Rewari',
      'Jhajjar',
      'Mahendragarh',
      'Rohtak',
      'Narnaul',
      'Loharu',
    ]) {
      expect(cityNames).toContain(expected);
    }

    const locationNames = new Set(CATCHMENT_LOCATIONS.map((l) => l.name));
    for (const sampleLocation of [
      'Badhra',
      'Jhojhu Kalan',
      'Bond Kalan',
      'Rawaldhi',
      'Samaspur',
      'Loharu',
      'Bahal',
      'Dhigawa Jattan',
      'Mahendragarh',
      'Satnali',
      'Kanina',
      'Narnaul',
      'Ateli',
      'Nangal Chaudhary',
    ]) {
      expect(locationNames.has(sampleLocation), `${sampleLocation} should be in CATCHMENT_LOCATIONS`).toBe(true);
    }
    expect(CATCHMENT_LOCATIONS.length).toBeGreaterThanOrEqual(180);
  });

  it('resolves city synonyms, villages, states, and ₹1,000+ subtotal eligibility', () => {
    const gurgaonBelow = checkCoverageMatch('Gurgaon', 450);
    expect(gurgaonBelow.matched).toBe(true);
    expect(gurgaonBelow.label).toBe('Gurugram');
    expect(gurgaonBelow.minOrderInr).toBe(1000);
    expect(gurgaonBelow.meetsMinimum).toBe(false);
    expect(gurgaonBelow.remainingInr).toBe(550);

    const gurgaonAbove = checkCoverageMatch('Gurgaon', 1200);
    expect(gurgaonAbove.meetsMinimum).toBe(true);
    expect(gurgaonAbove.remainingInr).toBe(0);

    const dadri = checkCoverageMatch('Charkhi Dadri', 250);
    expect(dadri.matched).toBe(true);
    expect(dadri.kind).toBe('hub');
    expect(dadri.minOrderInr).toBe(0);
    expect(dadri.isOutstation).toBe(false);
    expect(dadri.meetsMinimum).toBe(true);

    const bahal = checkCoverageMatch('Bahal', 1000);
    expect(bahal.matched).toBe(true);
    expect(bahal.corridor).toBe('Loharu Corridor');
    expect(bahal.meetsMinimum).toBe(true);

    const narnaul = checkCoverageMatch('Narnaul', 1000);
    expect(narnaul.matched).toBe(true);
    expect(narnaul.branchNotice).toEqual(BRANCH_EXPANSION_NOTICE);

    const satnali = checkCoverageMatch('Satnali', 800);
    expect(satnali.matched).toBe(true);
    expect(satnali.corridor).toBe('Mahendragarh Corridor');
    expect(satnali.branchNotice).toEqual(BRANCH_EXPANSION_NOTICE);
    expect(satnali.meetsMinimum).toBe(false);

    const rajasthan = checkCoverageMatch('Rajasthan', 1000);
    expect(rajasthan.matched).toBe(true);
    expect(rajasthan.kind).toBe('state');
    expect(rajasthan.state).toBe('Rajasthan');
    expect(rajasthan.meetsMinimum).toBe(true);
  });
});

describe('generated AI discovery artifacts', () => {
  it('validates catalog.json & llms.txt prices, ordering links, and boundary safety', () => {
    const distCatalogPath = resolve(root, 'dist/catalog.json');
    const distLlmsPath = resolve(root, 'dist/llms.txt');
    const catalogPath = existsSync(distCatalogPath) ? distCatalogPath : resolve(root, 'public/catalog.json');
    const llmsPath = existsSync(distLlmsPath) ? distLlmsPath : resolve(root, 'public/llms.txt');
    const indexPath = resolve(root, 'index.html');

    expect(existsSync(catalogPath), 'catalog.json must exist in dist or public').toBe(true);
    expect(existsSync(llmsPath), 'llms.txt must exist in dist or public').toBe(true);

    const catalogRaw = readFileSync(catalogPath, 'utf8');
    const llmsRaw = readFileSync(llmsPath, 'utf8');
    const indexRaw = readFileSync(indexPath, 'utf8');

    expect(catalogRaw).not.toContain('"MedicalTest"');
    expect(llmsRaw).not.toContain('"MedicalTest"');
    expect(indexRaw).not.toContain('"MedicalTest"');

    expect(catalogRaw).not.toMatch(FORBIDDEN_LEAK_RE);
    expect(llmsRaw).not.toMatch(FORBIDDEN_LEAK_RE);

    const catalog = JSON.parse(catalogRaw) as {
      ordering: { whatsappBaseUrl: string; bookingUrl: string; confirmationPolicy: string };
      coverage: {
        outstationPolicy: { minimumOrderInr: number; states: string[] };
        branchExpansionNotice: { status: string; inPersonVisitOpen: boolean };
        majorCities: Array<{ name: string }>;
      };
      panels: Array<{ id: string; transparentPriceInr: number; whatsappOrderUrl: string }>;
      tests: Array<{ id: string; priceInr: number; shareUrl: string; whatsappOrderUrl: string }>;
    };

    expect(catalog.ordering.whatsappBaseUrl).toBe('https://wa.me/919991941207');
    expect(catalog.ordering.bookingUrl).toBe('https://sawariyadiagnostics.com/#home-collection');
    expect(catalog.coverage.outstationPolicy.minimumOrderInr).toBe(1000);
    expect(catalog.coverage.outstationPolicy.states).toEqual(['Haryana', 'Delhi', 'Rajasthan']);
    expect(catalog.coverage.branchExpansionNotice.status).toBe('in_preparation');
    expect(catalog.coverage.branchExpansionNotice.inPersonVisitOpen).toBe(false);

    expect(catalog.panels).toHaveLength(clinicalPanels.length);
    for (const panel of clinicalPanels) {
      const found = catalog.panels.find((p) => p.id === panel.id);
      expect(found, `Panel ${panel.id} missing in catalog.json`).toBeDefined();
      expect(found!.transparentPriceInr).toBe(panel.transparentPrice);
      expect(found!.whatsappOrderUrl).toContain('https://wa.me/919991941207?text=');
    }

    expect(catalog.tests).toHaveLength(medicalTests.length);
    for (const test of medicalTests) {
      const found = catalog.tests.find((t) => t.id === test.id);
      expect(found, `Test ${test.id} missing in catalog.json`).toBeDefined();
      expect(found!.priceInr).toBe(test.price);
      expect(found!.shareUrl).toBe(`https://sawariyadiagnostics.com/#/test/${encodeURIComponent(test.id)}`);
      expect(found!.whatsappOrderUrl).toContain('https://wa.me/919991941207?text=');
    }

    expect(llmsRaw).toContain('# Sawariya Diagnostic Lab');
    expect(llmsRaw).toContain('https://sawariyadiagnostics.com/catalog.json');
    expect(llmsRaw).toContain('https://wa.me/919991941207');
    expect(llmsRaw).toContain('https://sawariyadiagnostics.com/#home-collection');
    expect(llmsRaw).toContain('₹1,000');
    expect(llmsRaw).toContain('Mahendragarh');
    expect(llmsRaw).toContain('Narnaul');
  });
});
