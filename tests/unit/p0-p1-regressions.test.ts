import { describe, expect, it } from 'vitest';
import { services } from '../../src/data/website-content';
import { medicalTests } from '../../src/data/publishedCatalog';
import { clinicalPanels, matchesPanelSearch } from '../../src/data/clinicalPanelManifest';
import {
  buildSearchIndex,
  createSearchEngine,
  detectBestCatalogTab,
  expandSearchTerms,
  searchSemanticCatalog,
} from '../../src/lib/search-fuse';
import { checkCoverageMatch } from '../../src/data/serviceCoverage';

describe('P0/P1 regression contracts', () => {
  const engine = createSearchEngine(buildSearchIndex(medicalTests));

  it('returns at least 1 real match for every service card query and all 32 biomarker pills', () => {
    expect(services.list).toHaveLength(8);
    const totalPills = services.list.reduce((sum, service) => sum + service.biomarkers.length, 0);
    expect(totalPills).toBe(32);

    for (const service of services.list) {
      const queries = [service.searchQuery, ...service.biomarkers];
      for (const query of queries) {
        const tab = detectBestCatalogTab(query);
        const testHits = engine.search(query);
        const terms = expandSearchTerms(query);
        const panelHits = clinicalPanels.filter((panel) =>
          terms.some((term) => matchesPanelSearch(panel, term)),
        );
        const activeHits = tab === 'panels' ? panelHits.length : testHits.length;
        expect(activeHits, `Service "${service.title}" query "${query}" (tab=${tab}) should match >= 1 item`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('resolves Hindi and Hinglish queries inside createSearchEngine.search (Enter / Ask the lab)', () => {
    for (const query of ['बुखार', 'kamla', 'thirode', 'पीलिया', 'खून', 'bukhar']) {
      const hits = engine.search(query);
      expect(hits.length, `Expected createSearchEngine hits for "${query}"`).toBeGreaterThan(0);
    }
  });

  it('prevents 1-2 character searches from flooding unrelated synonym results', () => {
    expect(expandSearchTerms('c')).toEqual(['c']);
    expect(expandSearchTerms('in')).toEqual(['in']);
    expect(engine.search('c')).toEqual([]);

    const semanticC = searchSemanticCatalog('c');
    expect(semanticC.length).toBeLessThanOrEqual(2);
    expect(semanticC.some((item) => item.name.includes('Triglycerides') || item.name.includes('Lipid'))).toBe(false);

    const semanticIn = searchSemanticCatalog('in');
    expect(semanticIn.some((item) => item.name.includes('Ferritin') || item.name.includes('Bilirubin'))).toBe(false);
  });

  it('returns unlisted coverage state cleanly for unrecognized queries like "xyz"', () => {
    const result = checkCoverageMatch('xyz');
    expect(result.matched).toBe(false);
    expect(result.kind).toBe('unlisted');
    expect(result.type).toBe('unlisted');
    expect(result.guidance).toBe(
      'Not listed by name — available across Haryana, Delhi & Rajasthan on ₹1,000+ orders; confirm your locality on WhatsApp.',
    );
    expect(`${result.label} — ${result.corridor}`).not.toBe('xyz — Haryana, Delhi & Rajasthan Extended Request');
  });
});
