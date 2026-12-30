import { expect, test } from '@playwright/test';
import { medicalTests } from '../../src/data/publishedCatalog';
import { formatInr } from '../../src/lib/utils';

test('collects published test selections and routes primary booking to lab software with WhatsApp for queries', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.locator('#tests').scrollIntoViewIfNeeded();
  await page.locator('#tests').getByRole('button', { name: 'Individual Tests' }).click();

  const cards = page.locator('#tests .fluid-grid-cards-sm > div');
  await expect(cards.first()).toBeVisible({ timeout: 60_000 });
  const names = await cards.locator('h3').allTextContents();
  const tests = names.slice(0, 2).map((name) => medicalTests.find((item) => item.name === name)!);
  expect(tests).toHaveLength(2);
  await cards.nth(0).getByRole('button', { name: /Add to request/i }).click();
  const remove = cards.nth(0).getByRole('status');
  await expect(remove).toHaveText('Added to Request');
  await page.getByRole('button', { name: 'Review test request, 1 selected' }).click();
  const firstRequest = page.getByRole('dialog', { name: 'Review your selected tests' });
  await firstRequest.getByRole('button', { name: `Remove ${tests[0].name} from request` }).click();
  await firstRequest.getByRole('button', { name: 'Close' }).click();
  await expect(firstRequest).toBeHidden();
  await expect(page.getByRole('button', { name: /Review test request/ })).toHaveCount(0);
  await cards.nth(0).getByRole('button', { name: /Add to request/i }).click();
  await cards.nth(1).getByRole('button', { name: /Add to request/i }).click();

  const subtotal = formatInr(tests.reduce((sum, item) => sum + item.price, 0));
  const review = page.getByRole('button', { name: 'Review test request, 2 selected' });
  await expect(review).toContainText(subtotal);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await review.click();

  const request = page.getByRole('dialog', { name: 'Review your selected tests' });
  for (const item of tests) {
    await expect(request.getByRole('heading', { name: item.name })).toBeVisible();
    await expect(request.getByRole('button', { name: `Remove ${item.name} from request` })).toBeVisible();
  }
  await expect(request).toContainText('Published test-price subtotal');
  await expect(request).toContainText(subtotal);
  await expect(request).toContainText('Continue below to submit your booking directly into our lab software');
  await expect(request).not.toContainText(/Collection fee:|Estimated total|free collection/i);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);

  const handoff = request.getByRole('link', { name: 'Ask query on WhatsApp' });
  const handoffUrl = await handoff.getAttribute('href');
  expect(handoffUrl).toMatch(/^https:\/\/wa\.me\/919991941207\?text=/);
  await expect(handoff).toHaveAttribute('rel', /noopener/);
  const message = new URL(handoffUrl!).searchParams.get('text')!;
  for (const item of tests) expect(message).toContain(item.name);
  expect(message).toContain(subtotal);
  expect(message).toContain('I have a question about preparation instructions, availability, or collection charges before booking.');
  expect(message).not.toMatch(/(?:patient|address|mobile|phone|age|gender):/i);

  const labBookBtn = request.getByRole('button', { name: 'Book Home Visit (Lab Software)' });
  await expect(labBookBtn).toBeVisible();
  await labBookBtn.click();
  await expect(request).toBeHidden();
  await expect(page.locator('#home-booking-panel').getByLabel(/Patient Name/i)).toBeVisible({ timeout: 15_000 });
});

test('one selected test is reviewable from details on a narrow screen', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.locator('#tests').scrollIntoViewIfNeeded();
  await page.locator('#tests').getByRole('button', { name: 'Individual Tests' }).click();

  const card = page.locator('#tests .fluid-grid-cards-sm > div').first();
  await expect(card).toBeVisible({ timeout: 60_000 });
  await expect(card.getByRole('button', { name: 'Book Now' })).toHaveCount(0);
  const name = await card.locator('h3').innerText();
  const item = medicalTests.find((test) => test.name === name)!;
  expect(item).toBeTruthy();

  await card.getByRole('button', { name: /View details for/i }).click();
  const detail = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: item.name, exact: true }) });
  await expect(detail).toBeVisible();
  await expect(detail.getByRole('button', { name: /Book Appointment/ })).toHaveCount(0);
  await detail.getByRole('button', { name: /Add to request/i }).click();
  await expect(detail).toBeHidden();
  await expect(card.getByRole('status')).toHaveText('Added to Request');

  const review = page.getByRole('button', { name: 'Review test request, 1 selected' });
  await expect(review).toContainText(formatInr(item.price));
  await review.click();
  const request = page.getByRole('dialog', { name: 'Review your selected tests' });
  await expect(request.getByRole('heading', { name: item.name })).toBeVisible();
  await expect(request).toContainText('Published test-price subtotal');
  await expect(request).toContainText(formatInr(item.price));
  const surface = await request.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(surface).toBe('rgb(255, 255, 255)');

  const labBookBtn = request.getByRole('button', { name: 'Book Home Visit (Lab Software)' });
  await expect(labBookBtn).toBeVisible();
  await expect.poll(async () => (await labBookBtn.boundingBox())?.height ?? 0, { timeout: 15_000 }).toBeGreaterThanOrEqual(44);
  const bounds = await labBookBtn.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  expect(bounds!.height).toBeGreaterThanOrEqual(44);

  const handoff = request.getByRole('link', { name: 'Ask query on WhatsApp' });
  await expect(handoff).toBeVisible();
  await expect.poll(async () => (await handoff.boundingBox())?.height ?? 0, { timeout: 15_000 }).toBeGreaterThanOrEqual(44);
  expect(new URL((await handoff.getAttribute('href'))!).searchParams.get('text')).toContain(item.name);
});

test('request WhatsApp action remains a 44px target when pressed at 320px', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.locator('#tests').scrollIntoViewIfNeeded();
  await page.locator('#tests').getByRole('button', { name: 'Individual Tests' }).click();

  const card = page.locator('#tests .fluid-grid-cards-sm > div').first();
  await expect(card).toBeVisible({ timeout: 60_000 });
  await card.getByRole('button', { name: /Add to request/i }).click();
  await page.getByRole('button', { name: 'Review test request, 1 selected' }).click();

  const request = page.getByRole('dialog', { name: 'Review your selected tests' });
  const whatsapp = request.getByRole('link', { name: 'Ask query on WhatsApp' });
  await expect(whatsapp).toBeVisible();
  await whatsapp.hover();
  await page.mouse.down();
  const pressedHeight = await whatsapp.evaluate((element) => element.getBoundingClientRect().height);
  await page.mouse.up();

  expect(pressedHeight).toBeGreaterThanOrEqual(44);
});

test('clinical panel bundle pricing, category filters, Services CTA tab switch, and top WhatsApp link work properly', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });

  const headerWhatsapp = page.locator('header').getByRole('link', { name: 'Chat on WhatsApp' });
  const headerHref = await headerWhatsapp.getAttribute('href');
  expect(headerHref).toMatch(/^https:\/\/wa\.me\/919991941207\?text=/);
  expect(new URL(headerHref!).searchParams.get('text')).not.toBe('919991941207');

  const catalog = page.locator('#tests');
  await catalog.scrollIntoViewIfNeeded();
  await expect(catalog).toBeVisible({ timeout: 60_000 });

  await catalog.getByRole('button', { name: 'Vitamins & Fatigue', exact: true }).click();
  await expect(catalog.getByRole('heading', { name: 'Vitamins & Deep Iron Panel' })).toBeVisible();
  await catalog.getByRole('button', { name: 'All', exact: true }).click();

  const hemogramCard = page.locator('#panel-panel-hemogram');
  await expect(hemogramCard).toBeVisible();
  await hemogramCard.getByRole('button', { name: /Add Complete Panel/i }).click();

  const review = page.getByRole('button', { name: 'Review test request, 1 selected' });
  await expect(review).toContainText('₹300');
  await review.click();
  const request = page.getByRole('dialog', { name: 'Review your selected tests' });
  await expect(request).toContainText('Published test-price subtotal');
  await expect(request).toContainText('₹300');
  await request.getByRole('button', { name: 'Close' }).click();

  await page.locator('#services').getByRole('button', { name: /Explore All \d+ Individual Lab Tests/i }).click();
  await expect(catalog.locator('.fluid-grid-cards-sm > div').first()).toBeVisible({ timeout: 15_000 });
});

test('explains bundle price drops when adding a panel over overlapping individual tests', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const catalog = page.locator('#tests');
  await catalog.scrollIntoViewIfNeeded();
  await catalog.getByRole('button', { name: 'Individual Tests' }).click();

  const cbcCard = catalog.locator('.fluid-grid-cards-sm > div').filter({ hasText: 'Complete Blood Count (CBC)' }).first();
  const plateletCard = catalog.locator('.fluid-grid-cards-sm > div').filter({ hasText: 'Platelet Count Test' }).first();
  await expect(cbcCard).toBeVisible({ timeout: 30_000 });
  await cbcCard.getByRole('button', { name: /Add to request/i }).click();
  await plateletCard.getByRole('button', { name: /Add to request/i }).click();

  const reviewTwo = page.getByRole('button', { name: 'Review test request, 2 selected' });
  await expect(reviewTwo).toContainText('₹320');
  await reviewTwo.click();

  const drawer = page.getByRole('dialog', { name: 'Review your selected tests' });
  await expect(drawer).toContainText('Bundle & save ₹20:');
  await drawer.getByRole('button', { name: 'Switch to Panel' }).click();

  await expect(drawer).toContainText('Bundle pricing applied');
  await expect(drawer).toContainText('Complete Hemogram (₹300) replaced Complete Blood Count (CBC), Platelet Count Test (₹320) to prevent duplicate billing — saved ₹20.');
  await expect(drawer).toContainText('₹300');
  await expect(page.locator('[data-sonner-toast]')).toContainText('you save ₹20');

  await drawer.getByRole('button', { name: 'Dismiss bundle pricing note' }).click();
  await expect(drawer.getByText('Bundle pricing applied')).toHaveCount(0);
});
