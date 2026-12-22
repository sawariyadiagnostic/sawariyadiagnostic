import { expect, test } from '@playwright/test';

test('CoverageCheckerModal resolves Gurgaon, Loharu/Mahendragarh/Narnaul corridors, and honest branch notice', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });

  const openTrigger = page.getByRole('button', { name: 'Check Your Village / City' });
  await openTrigger.click();

  const dialog = page.getByRole('dialog', { name: 'Check Your City, Town, or Village' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-outstation-policy="true"]')).toContainText('Haryana');
  await expect(dialog.locator('[data-outstation-policy="true"]')).toContainText('Delhi');
  await expect(dialog.locator('[data-outstation-policy="true"]')).toContainText('Rajasthan');

  const searchInput = dialog.getByLabel('Search city, village, or state for home sample collection');
  await searchInput.fill('Gurgaon');
  const matchBanner = dialog.locator('[data-coverage-match-banner="true"]');
  await expect(matchBanner).toContainText('Gurugram');
  await expect(matchBanner).toContainText('1,000');

  await searchInput.fill('Satnali');
  await expect(matchBanner).toContainText('Satnali');
  await expect(matchBanner).toContainText('Mahendragarh Corridor');
  await expect(dialog.locator('[data-branch-expansion-notice="true"]')).toContainText('in preparation');
  await expect(dialog.locator('[data-branch-expansion-notice="true"]')).toContainText('not yet open for in-person lab visits');

  const clearBtn = dialog.getByRole('button', { name: 'Clear coverage search' });
  await clearBtn.click();
  await expect(searchInput).toHaveValue('');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(openTrigger).toBeFocused();
});

test('inline CoverageChecker corridor tabs display Loharu, Mahendragarh, and Narnaul village badges', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });

  const coverageSection = page.locator('#service-coverage');
  await coverageSection.scrollIntoViewIfNeeded();

  await coverageSection.getByRole('tab', { name: /Loharu Corridor/i }).click();
  const bahalBadge = coverageSection.locator('[data-coverage-place="Bahal"][data-coverage-corridor="Loharu Corridor"]');
  await expect(bahalBadge).toBeVisible();
  await expect(bahalBadge).toHaveAttribute('data-outstation-min-inr', '1000');

  await coverageSection.getByRole('tab', { name: /Narnaul Corridor/i }).click();
  const ateliBadge = coverageSection.locator('[data-coverage-place="Ateli"][data-coverage-corridor="Narnaul Corridor"]');
  await expect(ateliBadge).toBeVisible();
  await expect(ateliBadge).toHaveAttribute('data-outstation-min-inr', '1000');
  await expect(coverageSection.locator('[data-branch-expansion-notice="true"]')).toBeVisible();
});

test('RequisitionDrawer exposes ₹1,000+ outstation status attributes cleanly', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });

  await page.getByRole('button', { name: 'Add Complete Hemogram to request' }).click();
  await page.getByRole('button', { name: 'Review test request, 1 selected' }).click();

  const drawer = page.getByRole('dialog', { name: 'Review your selected tests' });
  await expect(drawer).toHaveAttribute('data-requisition-count', '1');
  await expect(drawer).toHaveAttribute('data-requisition-subtotal-inr', '450');
  await expect(drawer).toHaveAttribute('data-outstation-eligible', 'false');
  await expect(drawer).toContainText('Add ₹550 more for ₹1,000+ Haryana, Delhi & Rajasthan home collection');

  await drawer.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Add Thyroid Profile to request' }).click();
  await page.getByRole('button', { name: 'Review test request, 2 selected' }).click();

  await expect(drawer).toHaveAttribute('data-requisition-count', '2');
  await expect(drawer).toHaveAttribute('data-requisition-subtotal-inr', '1200');
  await expect(drawer).toHaveAttribute('data-outstation-eligible', 'true');
  await expect(drawer).toContainText('Qualifies for Haryana, Delhi & Rajasthan extended home collection');
});

test('serves machine-readable /catalog.json, /llms.txt, and /ai.txt in staged artifact', async ({ request }) => {
  const catalogRes = await request.get('/catalog.json');
  expect(catalogRes.status()).toBe(200);
  const catalogText = await catalogRes.text();
  expect(catalogText).not.toContain('"MedicalTest"');
  const catalog = JSON.parse(catalogText) as {
    counts: { panels: number; tests: number };
    ordering: { whatsappBaseUrl: string; calBookingUrl: string };
    coverage: { outstationPolicy: { minimumOrderInr: number; states: string[] } };
  };
  expect(catalog.counts.panels).toBe(12);
  expect(catalog.counts.tests).toBe(74);
  expect(catalog.ordering.whatsappBaseUrl).toBe('https://wa.me/919991941207');
  expect(catalog.ordering.calBookingUrl).toBe('https://cal.com/sawariya-lab/30min');
  expect(catalog.coverage.outstationPolicy.minimumOrderInr).toBe(1000);
  expect(catalog.coverage.outstationPolicy.states).toEqual(['Haryana', 'Delhi', 'Rajasthan']);

  const llmsRes = await request.get('/llms.txt');
  expect(llmsRes.status()).toBe(200);
  const llmsText = await llmsRes.text();
  expect(llmsText).toContain('# Sawariya Diagnostic Lab');
  expect(llmsText).toContain('https://wa.me/919991941207');
  expect(llmsText).toContain('https://sawariyadiagnostics.com/catalog.json');

  const aiRes = await request.get('/ai.txt');
  expect(aiRes.status()).toBe(200);
  expect(await aiRes.text()).toContain('https://sawariyadiagnostics.com/llms.txt');
});
