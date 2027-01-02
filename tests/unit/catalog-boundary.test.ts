import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPublishableGuide, validateGuideForPublication } from '../../src/content-guide-schema';
import { approvedGuideManifest } from '../../src/data/approvedGuideManifest';
import { medicalTests, publishedCatalogManifest } from '../../src/data/publishedCatalog';
import { siteConfig, validateSiteConfig, buildTestShareUrl } from '../../src/config/site';
import { teamStructure } from '../../src/data/team-structure';
import { buildSearchIndex, createSearchEngine, detectBestCatalogTab, searchSemanticCatalog } from '../../src/lib/search-fuse';
import { formatInr } from '../../src/lib/utils';

const visitorSource = readFileSync(resolve(process.cwd(), 'src/components/TestCatalog.tsx'), 'utf8');

const uniqueIds = (items: { id: string }[]) => new Set(items.map((item) => item.id));
const runtimeSource = (root: string): string => {
  const entries = readdirSync(resolve(process.cwd(), root), { withFileTypes: true });
  return entries.map((entry) => {
    const relative = `${root}/${entry.name}`;
    if (entry.isDirectory()) return runtimeSource(relative);
    return /\.(ts|tsx|js|jsx|html)$/.test(entry.name) ? readFileSync(resolve(process.cwd(), relative), 'utf8') : '';
  }).join('\n');
};

describe('approved public catalog', () => {
  it('uses the authorized sanitized publication projection', () => {
    expect(publishedCatalogManifest.publicationStatus).toBe('APPROVED');
    expect(publishedCatalogManifest.publicationMode).toBe('manual_exception');
    expect(medicalTests).toHaveLength(90);
    expect(medicalTests.find((test) => test.id === 'web-070')?.price).toBe(600);
    expect(medicalTests.find((test) => test.id === 'web-071')?.price).toBe(600);
    expect(medicalTests.find((test) => test.id === 'web-072')?.price).toBe(600);
    expect(medicalTests.find((test) => test.id === 'web-075')?.price).toBe(350);
    expect(medicalTests.find((test) => test.id === 'web-075')?.parameters).toContain('Ionized Calcium (iCa2+)');
    expect(medicalTests.find((test) => test.id === 'web-076')?.price).toBe(100);
    expect(medicalTests.find((test) => test.id === 'web-077')?.price).toBe(250);
    expect(medicalTests.find((test) => test.id === 'web-077')?.parameters).toEqual([
      'Salmonella Typhi IgG Antibody',
      'Salmonella Typhi IgM Antibody',
    ]);
    expect(medicalTests.find((test) => test.id === 'web-078')?.price).toBe(150);
    expect(medicalTests.find((test) => test.id === 'web-079')?.price).toBe(550);
    expect(medicalTests.find((test) => test.id === 'web-080')?.price).toBe(250);
    expect(medicalTests.find((test) => test.id === 'web-081')?.price).toBe(600);
    expect(medicalTests.find((test) => test.id === 'web-081')?.parameters).toEqual([
      'Dengue NS1 Antigen',
      'Dengue IgG Antibody',
      'Dengue IgM Antibody',
    ]);
    expect(medicalTests.some((test) => /microalbumin|albumin\s*\/\s*creatinine|uacr|urine.*culture/i.test(test.name))).toBe(false);
    expect(publishedCatalogManifest.packages).toBe(0);
    expect(JSON.stringify(publishedCatalogManifest)).not.toMatch(/provenance|source_file|b2b|wholesale|floor|margin|profit|review_ledgers|original_text/i);
  });

  it('publishes real source-derived test descriptions', () => {
    expect(medicalTests).toHaveLength(90);
    expect(medicalTests.find((test) => test.id === 'web-082')?.price).toBe(200);
    expect(medicalTests.find((test) => test.id === 'web-083')?.price).toBe(400);
    expect(medicalTests.find((test) => test.id === 'web-084')?.description).toMatch(/Sensitive report release/i);
    expect(medicalTests.find((test) => test.id === 'web-085')?.description).toMatch(/Sensitive report release/i);
    expect(medicalTests.find((test) => test.id === 'web-087')?.turnaround).toBe('TAT: Next Day');
    expect(medicalTests.find((test) => test.id === 'web-088')?.turnaround).toBe('TAT: Next Day');
    expect(medicalTests.find((test) => test.id === 'web-089')?.turnaround).toBe('TAT: Next Day');
    expect(medicalTests.find((test) => test.id === 'web-090')?.turnaround).toBe('TAT: 1 Week');
    expect(medicalTests.some((test) => /\babg\b|arterial blood gas/i.test(test.name))).toBe(false);
    expect(new Set(medicalTests.map((test) => test.description)).size).toBeGreaterThan(70);
    expect(medicalTests.every((test) => !test.description.includes('Current test details are published'))).toBe(true);
    expect(medicalTests.find((test) => test.id === 'web-001')?.description).toBe('Comprehensive evaluation of cellular blood components.');
    expect(medicalTests.find((test) => test.id === 'web-074')?.description).toBe('Laboratory measurement for MALARIA PARASITE ANTIGEN; see the specimen, method, preparation, and parameters below.');
  });

  it('maps topic searches to literal, published catalog test IDs', () => {
    const engine = createSearchEngine(buildSearchIndex(medicalTests));
    for (const [query, ids] of Object.entries({
      blood: ['web-001', 'web-002', 'web-003', 'web-004', 'web-005', 'web-006', 'web-007'],
      thyroid: ['web-050', 'web-051', 'web-052', 'web-053', 'web-054'],
      cholesterol: ['web-030', 'web-032', 'web-033'],
      glucose: ['web-037', 'web-038', 'web-039', 'web-040'],
      lipid: ['web-030', 'web-031', 'web-032', 'web-033', 'web-034', 'web-035', 'web-036'],
    })) {
      const resultIds = new Set(engine.search(query).map((test) => test.id));
      for (const id of ids) expect(resultIds, `${query} should include ${id}`).toContain(id);
    }
  });

  it('maps bilingual vernacular queries, symptoms, and panel acronyms to constituent test IDs', () => {
    const engine = createSearchEngine(buildSearchIndex(medicalTests));
    for (const [query, expectedIds] of Object.entries({
      khoon: ['web-001', 'web-002'],
      piliya: ['web-012', 'web-015', 'web-016'],
      gathiya: ['web-067', 'web-066'],
      lft: ['web-012', 'web-015', 'web-016'],
      kft: ['web-023', 'web-024', 'web-025'],
      pcod: ['web-055', 'web-056', 'web-058', 'web-060'],
      mahawari: ['web-055', 'web-056', 'web-057'],
      bukhar: ['web-001', 'web-007', 'web-070', 'web-073'],
    })) {
      const resultIds = new Set(engine.search(query).map((test) => test.id));
      for (const id of expectedIds) {
        expect(resultIds, `${query} should include ${id}`).toContain(id);
      }
    }
  });

  it('resolves conversational symptoms, typos, and vernacular terms semantically', () => {
    // 1. Symptom synonyms
    const fatigueResults = searchSemanticCatalog('tiredness');
    expect(fatigueResults.length).toBeGreaterThan(0);
    expect(fatigueResults.some((r) => r.name.includes('Hemogram') || r.name.includes('Vitamin') || r.name.includes('CBC'))).toBe(true);

    // 2. Typo tolerance
    const typoCholesterol = searchSemanticCatalog('colestrol');
    expect(typoCholesterol.some((r) => r.name.includes('Lipid') || r.name.includes('Cholesterol'))).toBe(true);

    const typoThyroid = searchSemanticCatalog('thryoid');
    expect(typoThyroid.some((r) => r.name.includes('Thyroid'))).toBe(true);

    // 3. Vernacular / colloquial phrases
    const jaundiceResults = searchSemanticCatalog('jaundice');
    expect(jaundiceResults.some((r) => r.name.includes('Liver') || r.name.includes('Bilirubin'))).toBe(true);

    const devanagariKhoon = searchSemanticCatalog('खून');
    expect(devanagariKhoon.some((r) => r.name.includes('Blood') || r.name.includes('CBC') || r.name.includes('Hemoglobin'))).toBe(true);

    const devanagariPiliya = searchSemanticCatalog('पीलिया');
    expect(devanagariPiliya.some((r) => r.name.includes('Liver') || r.name.includes('Bilirubin') || r.name.includes('LFT'))).toBe(true);

    const hinglishBukhar = searchSemanticCatalog('bukhar');
    expect(hinglishBukhar.some((r) => r.name.includes('Fever') || r.name.includes('Typhoid') || r.name.includes('CBC') || r.name.includes('Widal'))).toBe(true);

    const kneePainResults = searchSemanticCatalog('knee pain');
    expect(kneePainResults.some((r) => r.name.includes('Arthritis') || r.name.includes('Uric Acid') || r.name.includes('RA'))).toBe(true);

    // 4. Smart tab detection
    expect(detectBestCatalogTab('lft profile')).toBe('panels');
    expect(detectBestCatalogTab('full body checkup')).toBe('panels');
    expect(detectBestCatalogTab('pcod panel')).toBe('panels');
    expect(detectBestCatalogTab('hemoglobin')).toBe('tests');
    expect(detectBestCatalogTab('serum creatinine')).toBe('tests');
  });

  it('renders the approved individual-test catalog only', () => {
    expect(visitorSource).not.toContain('Health Packages');
    expect(visitorSource).toContain('Individual Tests. Transparent Pricing.');
    expect(visitorSource).toContain('Diagnostic Test Catalog');
    expect(visitorSource).not.toContain('packages.length');
    expect(visitorSource).not.toContain('Free Doorstep Home Sample');
    expect(visitorSource).not.toContain('Save {discountPercent}%');
  });

  it('does not expose unsafe external links from the catalog surface', () => {
    expect(visitorSource).not.toContain('target="_blank"');
    expect(visitorSource).not.toContain('rel="noreferrer"');
  });

  it('keeps individual test identifiers unique', () => {
    expect(uniqueIds(medicalTests).size).toBe(medicalTests.length);
  });

  it('provides a resettable accessible empty state for filtered tests', () => {
    expect(visitorSource).toContain('No tests match this search');
    expect(visitorSource).toContain('aria-live="polite"');
    expect(visitorSource).toContain('clearFilters');
  });


  it('centralizes dialog history, scroll lock, and focus restoration', () => {
    const dialogSource = readFileSync(resolve(process.cwd(), 'src/components/ui/dialog.tsx'), 'utf8');
    expect(dialogSource).toContain('window.history.pushState');
    expect(dialogSource).toContain('window.addEventListener("popstate"');
    expect(dialogSource).toContain('document.body.style.overflow = "hidden"');
    expect(dialogSource).toContain('triggerRef.current.focus()');
  });

  it('uses shared safe-area tokens', () => {
    const tokenSource = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
    expect(tokenSource).toContain('--safe-area-bottom');
    expect(tokenSource).toContain('--mobile-dock-clearance');
  });
  it('keeps dialog layers above the mobile dock', () => {
    const dialogSource = readFileSync(resolve(process.cwd(), 'src/components/ui/dialog.tsx'), 'utf8');
    expect(dialogSource).toContain('inset-0 z-[220]');
    expect(dialogSource).toContain('top-[50%] z-[220]');
  });

  it('keeps individual tests resolvable for public detail views', () => {
    expect(medicalTests.every((test) => test.id && test.name && test.price >= 0)).toBe(true);
  });

  it('formats INR prices consistently with Indian grouping', () => {
    expect(formatInr(100)).toBe('₹100');
    expect(formatInr(4299)).toBe('₹4,299');
  });

  it('restores and owns individual test hash state', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/TestCatalog.tsx'), 'utf8');
    expect(source).toContain("/^#\\/test\\/([^/]+)$/");
    expect(source).toContain("window.history.pushState({ catalogDetail: true }");
    expect(source).toContain('window.history.state?.catalogDetail');
  });

  it('gives both catalog search inputs stable form metadata', () => {
    const heroSource = readFileSync(resolve(process.cwd(), 'src/components/Hero.tsx'), 'utf8');
    const catalogSource = readFileSync(resolve(process.cwd(), 'src/components/TestCatalog.tsx'), 'utf8');
    expect(heroSource).toContain('placeholder="Search CBC, Thyroid, Lipid..."');
    expect(catalogSource).toContain('Individual Tests. Transparent Pricing.');
  });

  it('announces catalog search result counts to assistive technology', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/TestCatalog.tsx'), 'utf8');
    expect(source).toContain('role="status" aria-live="polite" className="text-xs text-slate-600 mb-4 px-1 font-medium tabular-nums"');
  });

  it('keeps test cards free of nested interactive semantics', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/ui/TestCard.tsx'), 'utf8');
    expect(source).not.toContain('role="button"');
    expect(source).not.toContain('tabIndex={0}');
    expect(source).toContain('aria-label={`View details for ${test.name}`}');
    expect(source).toContain('Added to Request');
    expect(source).not.toContain('Details</span>');
  });

  it('reports clipboard share success and failure honestly', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/catalog/TestDetailModal.tsx'), 'utf8');
    expect(source).toContain('const handleShare = async () =>');
    expect(source).toContain('await copyText(url)');
    expect(source).toContain("toast.success('Test link copied to clipboard!')");
    expect(source).toContain("toast.error('Could not copy the link. Please copy the page URL manually.')");
  });

  it('retries failed lazy sections without reloading the page', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/ui/SectionErrorBoundary.tsx'), 'utf8');
    expect(source).toContain('this.setState({ hasError: false });');
    expect(source).not.toContain('window.location.reload');
  });

  it('gives home visit booking an honest error state and contact fallback', () => {
    const homeSource = readFileSync(resolve(process.cwd(), 'src/components/HomeCollection.tsx'), 'utf8');
    const cardSource = readFileSync(resolve(process.cwd(), 'src/components/booking/HomeVisitBookingCard.tsx'), 'utf8');
    expect(homeSource).toContain('HomeVisitBookingCard');
    expect(homeSource).toContain('Call lab desk');
    expect(cardSource).toContain("const [errorMsg, setErrorMsg] = useState('');");
    expect(cardSource).toContain('catch (err)');
    expect(cardSource).toContain('contact our desk');
    expect(cardSource).toContain('role="alert"');
  });

  it('uses the shared dialog primitive for mobile navigation behavior', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/layout/MobileMenu.tsx'), 'utf8');
    expect(source).toContain("import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';");
    expect(source).toContain('<Dialog open={isOpen}');
    expect(source).toContain('aria-label="Mobile navigation"');
    expect(source).toContain('<DialogTitle className="sr-only">Mobile navigation</DialogTitle>');
    expect(source).not.toContain('window.addEventListener');
    expect(source).not.toContain('document.body.style.overflow');
  });

  it('keeps the navbar logo keyboard accessible as Back to top', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/layout/Navbar.tsx'), 'utf8');
    expect(source).toContain('<button');
    expect(source).toContain('type="button"');
    expect(source).toContain('aria-label="Back to top"');
    expect(source).toContain("window.scrollTo({ top: 0, behavior: 'smooth' })");
  });

  it('protects WhatsApp new tabs from opener access', () => {
    const files = [
      ['src/components/ui/WhatsAppButton.tsx', "window.open(whatsappUrl, '_blank', 'noopener,noreferrer')"],
      ['src/components/layout/MobileBottomDock.tsx', "window.open(url, '_blank', 'noopener,noreferrer')"],
      ['src/components/layout/MobileMenu.tsx', "window.open(url, '_blank', 'noopener,noreferrer')"],
    ] as const;
    for (const [file, opener] of files) {
      const source = readFileSync(resolve(process.cwd(), file), 'utf8');
      expect(source).toContain(opener);
      expect(source).not.toContain("window.open(url, '_blank')");
    }
  });

  it('keeps draft legal actions at accessible touch height', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/Footer.tsx'), 'utf8');
    expect(source.match(/onClick=\{\(\) => handleLegalClick\('(?:privacy|terms|charter)'\)\}[\s\S]{0,120}?min-h-11/g)).toHaveLength(3);
  });

  it('does not render equal customer and listed prices as discounts in test details', () => {
    const detailModalSource = readFileSync(resolve(process.cwd(), 'src/components/catalog/TestDetailModal.tsx'), 'utf8');
    expect(detailModalSource).toContain('item.originalPrice > item.price');
  });


  it('keeps listed values at or above customer prices', () => {
    expect(medicalTests.every((test) => test.originalPrice === undefined || test.originalPrice >= test.price)).toBe(true);
  });

});

describe('public site configuration', () => {
  it('builds a test share URL under the root site base path', () => {
    expect(buildTestShareUrl('web-002', 'https://sawariyadiagnostics.com/'))
      .toBe('https://sawariyadiagnostics.com/#/test/web-002');
  });

  it('accepts the current public configuration', () => {
    expect(validateSiteConfig()).toBe(siteConfig);
  });

  it('keeps the appointment booking anchor explicit', () => {
    expect(siteConfig.integrations.bookingSectionUrl).toBe('https://sawariyadiagnostics.com/#home-collection');
  });

  it('rejects invalid required contact data', () => {
    expect(() => validateSiteConfig({
      ...siteConfig,
      contact: { ...siteConfig.contact, email: 'invalid' },
    })).toThrow('Invalid public contact email');
  });
});

describe('bilingual guide publication boundary', () => {
  const guide = {
    slug: 'cbc', titleEn: 'Complete Blood Count', titleHi: 'कम्प्लीट ब्लड काउंट',
    summaryEn: 'A guide pending clinical review.', summaryHi: 'क्लिनिकल समीक्षा लंबित है।',
    englishPath: 'content/test-guides/cbc/en.md', hindiPath: 'content/test-guides/cbc/hi.md',
    preparationApproved: true, specimenApproved: true,
    clinicalReview: { status: 'approved', reviewer: 'clinical-reviewer', reviewedAt: '2026-09-13T00:00:00.000Z' },
    ownerReview: { status: 'approved', reviewer: 'owner', reviewedAt: '2026-09-13T00:00:00.000Z' },
    legalReview: { status: 'approved', reviewer: 'legal-reviewer', reviewedAt: '2026-09-13T00:00:00.000Z' },
    citations: [{ id: 'CIT-CBC-1', title: 'Source', url: 'https://example.org/source', accessedAt: '2026-09-13T00:00:00.000Z' }],
    price: { customerPriceInr: 220, listedValueInr: 400 },
    publication: 'published', lastReviewedAt: '2026-09-13T00:00:00.000Z',
  } as const;

  it('rejects drafts from publication', () => {
    expect(validateGuideForPublication({ ...guide, publication: 'draft' }).success).toBe(false);
  });

  it('accepts a fully approved guide', () => {
    const result = validateGuideForPublication(guide);
    expect(result.success).toBe(true);
    if (result.success) expect(isPublishableGuide(result.data)).toBe(true);
  });

  it('requires reviewer identity and date for every approved review', () => {
    const withoutAuditFields = {
      ...guide,
      clinicalReview: { status: 'approved' },
      ownerReview: { status: 'approved' },
      legalReview: { status: 'approved' },
    };

    expect(validateGuideForPublication(withoutAuditFields).success).toBe(false);
  });

  it('rejects inverted price metadata', () => {
    expect(validateGuideForPublication({ ...guide, price: { customerPriceInr: 500, listedValueInr: 400 } }).success).toBe(false);
  });
});

describe('approved guide manifest', () => {
  it('does not publish unapproved guides by default', () => {
    expect(approvedGuideManifest).toEqual([]);
  });
});

describe('public role structure', () => {
  it('keeps the approved role taxonomy', () => {
    expect(teamStructure.map((role) => role.label)).toEqual([
      'Pathology Oversight',
      'Laboratory Director',
      'Quality Manager',
      'Technical Manager',
      'Logistics Manager',
      'Medical Technologists',
      'Laboratory Technicians',
      'Phlebotomy Team',
      'Laboratory Assistants',
    ]);
    for (const tier of ['governance', 'operations'] as const) {
      const orders = teamStructure.filter((role) => role.tier === tier).map((role) => role.order);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
    }
  });
});

describe('deployment asset contract', () => {
  it('runs the full interaction accessibility suite and release check', () => {
    const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as { scripts: Record<string, string> };
    expect(packageJson.scripts['test:a11y']).toContain('tests/e2e/accessibility-interactions.spec.ts');
    expect(packageJson.scripts.check).toContain('npm run validate:content');
    expect(packageJson.scripts.check).toContain('npm run test:a11y');
  });

  it('does not generate unrendered test or package SSG routes', () => {
    const ssg = readFileSync(resolve(process.cwd(), 'scripts/generate-ssg.ts'), 'utf8');
    expect(ssg).not.toContain("from '../src/data/mockTests'");
    expect(ssg).not.toContain('path: `test/');
    expect(ssg).not.toContain('path: `package/');
  });

  it('replaces base route metadata instead of appending duplicate SEO blocks', () => {
    const ssg = readFileSync(resolve(process.cwd(), 'scripts/generate-ssg.ts'), 'utf8');
    expect(ssg).toContain("html = html.replace(/<link\\s+rel=\"canonical\"[^>]*>\\s*/i, '')");
    expect(ssg).toContain("html = html.replace(/<meta\\s+property=\"og:url\"[^>]*>\\s*/i, '')");
    expect(ssg).toContain("html = html.replace(/<meta\\s+name=\"twitter:title\"[^>]*>\\s*/i, '')");
    expect(ssg).toContain("html = html.replace(/<meta\\s+name=\"twitter:description\"[^>]*>\\s*/i, '')");
    expect(ssg).toContain("html = html.replace(/<script\\s+type=\"application\\/ld\\+json\">[\\s\\S]*?<\\/script>\\s*/i, '')");
  });

  it('keeps raw register paths out of runtime source', () => {
    const source = [runtimeSource('src'), runtimeSource('scripts'), readFileSync(resolve(process.cwd(), 'server.ts'), 'utf8'), readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')].join('\n');
    expect(source).not.toContain('raw-inventory');
    expect(source).not.toContain('registerCatalog');
  });

  it('connects test cards and profile cards bidirectionally with automatic scroll and element targeting', () => {
    const testCardSource = readFileSync(resolve(process.cwd(), 'src/components/ui/TestCard.tsx'), 'utf8');
    const modalSource = readFileSync(resolve(process.cwd(), 'src/components/catalog/TestDetailModal.tsx'), 'utf8');
    const panelSource = readFileSync(resolve(process.cwd(), 'src/components/catalog/ClinicalPanelSection.tsx'), 'utf8');
    const catalogSource = readFileSync(resolve(process.cwd(), 'src/components/TestCatalog.tsx'), 'utf8');

    // TestCard provides panelId and scrolls target element
    expect(testCardSource).toContain("detail: { tab: 'panels', panelId: parentPanel.id, query: '' }");
    expect(testCardSource).toContain('id={`test-${test.id}`}');

    // TestDetailModal provides panelId
    expect(modalSource).toContain("detail: { tab: 'panels', panelId: panel.id, query: '' }");

    // ClinicalPanelSection identifies panel cards and scrolls targetPanel into view
    expect(panelSource).toContain('id={`panel-${panel.id}`}');
    expect(panelSource).toContain('targetPanel');
    expect(panelSource).toContain('scrollIntoView');

    // TestCatalog routes panelId into targetPanel state
    expect(catalogSource).toContain('setTargetPanel');
    expect(catalogSource).toContain('targetPanel={targetPanel}');
  });

  it('memoizes TestCard and stabilizes catalog callbacks against keystroke re-renders', () => {
    const testCardSource = readFileSync(resolve(process.cwd(), 'src/components/ui/TestCard.tsx'), 'utf8');
    const catalogSource = readFileSync(resolve(process.cwd(), 'src/components/TestCatalog.tsx'), 'utf8');
    const requisitionSource = readFileSync(resolve(process.cwd(), 'src/components/requisition/RequisitionContext.tsx'), 'utf8');

    expect(testCardSource).toContain('memo(function TestCard');
    expect(catalogSource).toContain('const openTest = useCallback(');
    expect(catalogSource).toContain('const deferredSearchQuery = useDeferredValue(searchQuery)');
    expect(catalogSource).toContain('searchQuery={deferredSearchQuery}');
    expect(requisitionSource).toContain('const toggleTest = useCallback(');
  });
});
