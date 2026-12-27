import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { medicalTests, testsById } from '../../src/data/publishedCatalog';
import {
  clinicalPanels,
  getConstituentTestsForPanel,
  getPanelsForTest,
  panelsById,
  panelsByTestId,
} from '../../src/data/clinicalPanelManifest';

const root = resolve(process.cwd());
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('O(1) catalog and panel lookup maps', () => {
  it('maps every published test in testsById identically to medicalTests.find()', () => {
    expect(testsById).toBeInstanceOf(Map);
    expect(testsById.size).toBe(medicalTests.length);

    for (const test of medicalTests) {
      expect(testsById.get(test.id)).toBe(medicalTests.find((candidate) => candidate.id === test.id));
      expect(testsById.get(test.id.toLowerCase())).toBe(test);
    }
    expect(testsById.get('non-existent-test')).toBeUndefined();
  });

  it('maps every clinical panel in panelsById identically to clinicalPanels.find()', () => {
    expect(panelsById).toBeInstanceOf(Map);
    expect(panelsById.size).toBe(clinicalPanels.length);

    for (const panel of clinicalPanels) {
      expect(panelsById.get(panel.id)).toBe(clinicalPanels.find((candidate) => candidate.id === panel.id));
    }
    expect(panelsById.get('non-existent-panel')).toBeUndefined();
  });

  it('matches original panel membership in panelsByTestId and getPanelsForTest for every test', () => {
    expect(panelsByTestId).toBeInstanceOf(Map);

    for (const test of medicalTests) {
      const normalized = test.id.toLowerCase();
      const expected = clinicalPanels.filter((panel) =>
        panel.constituentTestIds.some((id) => id.toLowerCase() === normalized),
      );
      const fromMap = panelsByTestId.get(normalized) ?? [];
      const fromHelper = getPanelsForTest(test.id);
      const fromUpper = getPanelsForTest(test.id.toUpperCase());

      expect(fromMap.map((p) => p.id)).toEqual(expected.map((p) => p.id));
      expect(fromHelper.map((p) => p.id)).toEqual(expected.map((p) => p.id));
      expect(fromUpper.map((p) => p.id)).toEqual(expected.map((p) => p.id));
    }

    expect(getPanelsForTest('non-existent-test')).toEqual([]);
    expect(panelsByTestId.get('non-existent-test')).toBeUndefined();
  });

  it('resolves constituent tests through panelsById cleanly', () => {
    for (const panel of clinicalPanels) {
      const expectedIds = new Set(panel.constituentTestIds.map((id) => id.toLowerCase()));
      const expected = medicalTests.filter((test) => expectedIds.has(test.id.toLowerCase()));
      expect(getConstituentTestsForPanel(panel.id, medicalTests).map((t) => t.id)).toEqual(
        expected.map((t) => t.id),
      );
    }
    expect(getConstituentTestsForPanel('unknown-panel', medicalTests)).toEqual([]);
  });
});

describe('search, pagination, and render performance contracts', () => {
  it('clamps pagination synchronously without useEffect', () => {
    const source = read('src/lib/use-pagination.ts');
    expect(source).toContain('Math.min(Math.max(1, page), totalPages)');
    expect(source).not.toContain('useEffect');
  });

  it('lazily initializes the Fuse search engine inside searchSemanticCatalog', () => {
    const source = read('src/lib/search-fuse.ts');
    expect(source).toContain('function getDefaultSearchEngine()');
    expect(source).toContain('testsById.get(item.id.toLowerCase())');
    expect(source).not.toContain('const defaultSearchEngine = createSearchEngine(');
  });

  it('uses deferred search and O(1) panel lookup in Hero', () => {
    const source = read('src/components/Hero.tsx');
    expect(source).toContain('useDeferredValue(searchQuery)');
    expect(source).toContain('panelsById.get(panelId)');
    expect(source).toContain('min-h-[100dvh]');
  });

  it('keeps CoverageChecker search deferred and village chips batched', () => {
    const source = read('src/components/coverage/CoverageChecker.tsx');
    expect(source).toContain('useDeferredValue(query)');
    expect(source).toContain('filteredLocations.slice(0, visibleCount)');
    expect(source).toContain('VISIBLE_VILLAGES_STEP');
  });

  it('memoizes panel filtering and provides empty-state recovery in ClinicalPanelSection', () => {
    const source = read('src/components/catalog/ClinicalPanelSection.tsx');
    expect(source).toContain('const filteredPanels = useMemo(');
    expect(source).toContain('filteredPanels.length > 0 && (');
    expect(source).toContain('Clear filters');
    expect(source).toContain('prefers-reduced-motion: reduce');
  });

  it('uses O(1) lookups and resets page on external search events in TestCatalog', () => {
    const source = read('src/components/TestCatalog.tsx');
    expect(source).toContain('testsById.get(');
    expect(source).toContain('resetPageRef.current()');
    expect(source).toContain('prefers-reduced-motion: reduce');
    expect(source).toContain('onClearFilters={clearFilters}');
  });
});
