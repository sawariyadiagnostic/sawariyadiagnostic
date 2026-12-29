import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { build } from 'vite';
import worker from '../../workers/lis-report-proxy';

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function contentTypeFor(filePath: string): string {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8';
  if (filePath.endsWith('.png')) return 'image/png';
  return 'application/octet-stream';
}

test('default static build keeps report assistance contact-only without failing network calls', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/reports')) apiRequests.push(req.url());
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.getByRole('button', { name: /Report assistance/i }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('does not store or display patient reports');
  await expect(dialog.getByRole('link', { name: /Call report desk/i })).toBeVisible();
  await expect(dialog.getByRole('link', { name: /Email the lab/i })).toBeVisible();
  await expect(dialog.getByRole('link', { name: /Ask on WhatsApp/i })).toBeVisible();
  await expect(dialog.locator('form')).toHaveCount(0);
  expect(apiRequests).toEqual([]);
});

test.describe('live Flabs OTP report integration (real Worker + mock Flabs server)', () => {
  test.describe.configure({ mode: 'serial' });

  let tmpDist = '';
  let flabsServer: http.Server;
  let appServer: http.Server;
  let flabsUrl = '';
  const mockHttpsBase = 'https://flabs.e2e.test';
  let appUrl = '';
  let mode: 'runa' | 'family' | 'empty' | 'outage' = 'runa';
  let phoneCounter = 0;

  test.beforeAll(async () => {
    test.setTimeout(120_000);
    tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'sawariya-report-e2e-'));
    const prevProxyUrl = process.env.VITE_REPORT_PROXY_URL;
    process.env.VITE_REPORT_PROXY_URL = '/api/reports';
    try {
      await build({
        configFile: path.resolve(process.cwd(), 'vite.config.ts'),
        logLevel: 'silent',
        build: {
          outDir: tmpDist,
          emptyOutDir: true,
        },
      });
    } finally {
      if (prevProxyUrl === undefined) delete process.env.VITE_REPORT_PROXY_URL;
      else process.env.VITE_REPORT_PROXY_URL = prevProxyUrl;
    }

    const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF', 'utf8');

    flabsServer = http.createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'POST' && url.pathname === '/client/auth/token') {
        if (mode === 'outage') {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, status: 500, error: { details: 'Upstream down' } }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ authToken: 'lab-tok-e2e', refreshToken: 'ref-e2e', expiresIn: 600 }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/labs') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ branches: [{ branchID: '68c2b27bef5480d06eccd24d', name: 'Sawariya Diagnostic Lab' }] }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/patient/getLoginOTP') {
        const body = JSON.parse((await readBody(req)) || '{}') as { contact?: string };
        if (!body.contact || !/^\d{10}$/.test(body.contact)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: { details: 'Contact must be a 10 digit number' } }));
          return;
        }
        phoneCounter += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ otpToken: `otp-e2e-${phoneCounter}` }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/patient/verifyLoginOTP') {
        const body = JSON.parse((await readBody(req)) || '{}') as { otp?: string; otpToken?: string };
        if (body.otp !== '2052') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: { details: 'Invalid OTP' } }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ patientToken: 'pat-e2e-ok' }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/patient/getReports') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        if (mode === 'empty') {
          res.end('[]');
          return;
        }
        const items = [
          {
            _id: '6b28f0b1c14a1d82c8c0ff01',
            reportUrl: `${mockHttpsBase}/report/6b28f0b1c14a1d82c8c0ff01.pdf`,
            reportDate: '2026-12-21T18:56:11.222Z',
            labName: 'Sawariya Diagnostic Lab',
            patientName: 'RUNA DEVI ',
            tests: ['HAEMOGRAM (CBC+ESR)', 'THYROID PROFILE FREE ', 'TOTAL IgE'],
          },
        ];
        if (mode === 'family') {
          items.push({
            _id: '6b28f0b1c14a1d82c8c0ff02',
            reportUrl: `${mockHttpsBase}/report/6b28f0b1c14a1d82c8c0ff02.pdf`,
            reportDate: '2026-12-22T09:30:00.000Z',
            labName: 'Sawariya Diagnostic Lab',
            patientName: 'AMIT KUMAR',
            tests: ['SENSITIVE PANEL'],
          });
        }
        res.end(JSON.stringify(items));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/crm/tests') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ tests: [{ _id: '68e623b7963d12f96b398722', name: 'COMPLETE BLOOD COUNT (CBC)', code: 'CBC' }] }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/crm/packages') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ packages: [] }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/billing/create') {
        const body = JSON.parse((await readBody(req)) || '{}') as { integrator_id?: string };
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: 'Booking created successfully',
          integrator_id: body.integrator_id || 'SAW-E2E',
          preBookingID: 'e2e-prebook-001',
        }));
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/report/')) {
        res.writeHead(200, { 'Content-Type': 'application/pdf' });
        res.end(pdfBytes);
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    });

    await new Promise<void>((resolve) => flabsServer.listen(0, '127.0.0.1', () => resolve()));
    flabsUrl = `http://127.0.0.1:${(flabsServer.address() as AddressInfo).port}`;

    const e2eKv = new Map<string, string>();
    appServer = http.createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (url.pathname.startsWith('/api/')) {
        const rawBody = req.method === 'POST' || req.method === 'PUT' ? await readBody(req) : undefined;
        const workerReq = new Request(`${appUrl}${url.pathname}${url.search}`, {
          method: req.method,
          headers: {
            Origin: appUrl,
            'Content-Type': req.headers['content-type'] || 'application/json',
            'CF-Connecting-IP': '198.51.100.44',
            ...(req.headers['x-webhook-token'] ? { 'X-Webhook-Token': String(req.headers['x-webhook-token']) } : {}),
          },
          body: rawBody,
        });
        const realFetch = globalThis.fetch;
        globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
          const target = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
          if (target.startsWith(`${mockHttpsBase}/`)) {
            const rewritten = `${flabsUrl}${target.slice(mockHttpsBase.length)}`;
            return realFetch(rewritten, init);
          }
          return realFetch(input, init);
        };
        let workerRes: Response;
        try {
          workerRes = await worker.fetch(workerReq, {
            FLABS_CLIENT_ID: 'e2e-client',
            FLABS_CLIENT_SECRET: 'e2e-secret',
            FLABS_BASE_URL: mockHttpsBase,
            ALLOWED_REPORT_PREFIXES: `${mockHttpsBase}/report/`,
            FLABS_WEBHOOK_TOKEN: 'e2e-wh-token',
            REPORT_STATE: {
              get: async (k: string) => e2eKv.get(k) ?? null,
              put: async (k: string, v: string) => {
                e2eKv.set(k, v);
              },
            },
          } as never);
        } finally {
          globalThis.fetch = realFetch;
        }
        const outHeaders: Record<string, string> = {};
        workerRes.headers.forEach((v, k) => {
          outHeaders[k] = v;
        });
        res.writeHead(workerRes.status, outHeaders);
        res.end(Buffer.from(await workerRes.arrayBuffer()));
        return;
      }

      const relPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
      const fullPath = path.resolve(tmpDist, relPath);
      const target = fullPath.startsWith(tmpDist) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()
        ? fullPath
        : path.join(tmpDist, 'index.html');
      res.writeHead(200, { 'Content-Type': contentTypeFor(target) });
      fs.createReadStream(target).pipe(res);
    });

    await new Promise<void>((resolve) => appServer.listen(0, '127.0.0.1', () => resolve()));
    appUrl = `http://127.0.0.1:${(appServer.address() as AddressInfo).port}`;
  });

  test.afterAll(async () => {
    await new Promise<void>((resolve) => appServer.close(() => resolve()));
    await new Promise<void>((resolve) => flabsServer.close(() => resolve()));
    if (tmpDist && fs.existsSync(tmpDist)) fs.rmSync(tmpDist, { recursive: true, force: true });
  });

  test('completes 3-step OTP flow, downloads Runa Devi PDF, wipes state on close, and stays clean at 360px', async ({ page }) => {
    test.setTimeout(90_000);
    mode = 'runa';
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(appUrl, { waitUntil: 'load' });
    await page.evaluate(() => window.scrollTo(0, 750));

    const mobileReportBtn = page
      .getByRole('navigation', { name: 'Mobile Quick Actions' })
      .getByRole('button', { name: /Report assistance/i });
    await expect(mobileReportBtn).toBeVisible();
    await mobileReportBtn.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const mobileInput = dialog.getByLabel(/Registered 10-Digit Mobile/i);
    await expect(mobileInput).toHaveAttribute('inputmode', 'tel');
    await expect(dialog).toContainText(/By requesting an OTP, you confirm you are the patient/i);
    await mobileInput.fill('8307633852');
    await dialog.getByRole('button', { name: /Send Verification OTP/i }).click();

    const otpInput = dialog.getByLabel(/Enter 4-Digit OTP/i);
    await expect(otpInput).toBeVisible();
    await expect(otpInput).toHaveAttribute('autocomplete', 'one-time-code');
    await expect(otpInput).toHaveAttribute('inputmode', 'numeric');

    // Wrong OTP shows clear feedback without losing OTP screen
    await otpInput.fill('0000');
    await dialog.getByRole('button', { name: /Verify & View Reports/i }).click();
    await expect(dialog).toContainText(/Invalid OTP/i);

    // Valid OTP unlocks Runa Devi report card
    await otpInput.fill('2052');
    await dialog.getByRole('button', { name: /Verify & View Reports/i }).click();
    await expect(dialog).toContainText('RUNA DEVI');
    await expect(dialog).toContainText('HAEMOGRAM (CBC+ESR)');

    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: /Download PDF/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('Sawariya-Report-2026-12-22.pdf');

    // Privacy: zero phone numbers, OTPs, or tokens stored in browser storage or URL
    const storageDump = await page.evaluate(() => ({
      local: JSON.stringify(localStorage),
      session: JSON.stringify(sessionStorage),
      href: window.location.href,
    }));
    expect(storageDump.local).not.toMatch(/8307633852|2052|pat-e2e|otp-e2e|flabs-lab/);
    expect(storageDump.session).not.toMatch(/8307633852|2052|pat-e2e|otp-e2e|flabs-lab/);
    expect(storageDump.href).not.toMatch(/8307633852|2052|pat-e2e|otp-e2e/);

    // No horizontal overflow at 360px
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Closing modal wipes sensitive state
    await dialog.getByRole('button', { name: /Clear & Close|Close/i }).first().click();
    await expect(dialog).toBeHidden();
    await mobileReportBtn.click();
    await expect(page.getByRole('dialog').getByLabel(/Registered 10-Digit Mobile/i)).toHaveValue('');
  });

  test('shows helpful guidance on empty reports (Due/Pending) and fallback on upstream outage', async ({ page }) => {
    test.setTimeout(90_000);
    mode = 'empty';
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(appUrl, { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: /Report assistance/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Registered 10-Digit Mobile/i).fill('9991941207');
    await dialog.getByRole('button', { name: /Send Verification OTP/i }).click();
    await dialog.getByLabel(/Enter 4-Digit OTP/i).fill('2052');
    await dialog.getByRole('button', { name: /Verify & View Reports/i }).click();

    await expect(dialog).toContainText(/pending|balance|testing/i);
    await expect(dialog.getByRole('link', { name: /Ask on WhatsApp/i })).toBeVisible();

    // Upstream outage shows error + keeps contact buttons active
    await dialog.getByRole('button', { name: /Clear & Close|Close/i }).first().click();
    mode = 'outage';
    await page.getByRole('button', { name: /Report assistance/i }).first().click();
    await dialog.getByLabel(/Registered 10-Digit Mobile/i).fill('9876543210');
    await dialog.getByRole('button', { name: /Send Verification OTP/i }).click();
    await expect(dialog).toContainText(/unavailable|contact|WhatsApp/i);
    await expect(dialog.getByRole('link', { name: /Call report desk/i })).toBeVisible();
  });

  test('submits native Flabs Home Collection pre-booking and updates live status from webhook', async ({ page, request }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(appUrl, { waitUntil: 'load' });

    const homeSection = page.locator('#home-collection');
    await homeSection.scrollIntoViewIfNeeded();
    await homeSection.getByRole('button', { name: /Book home visit or lab slot/i }).click();

    await homeSection.getByLabel(/Patient Name/i).fill('Runa Devi');
    await homeSection.getByLabel(/Mobile Number/i).fill('8307633852');
    await homeSection.getByLabel(/Age \(Years\)/i).fill('10');
    await homeSection.getByLabel(/Collection Address/i).fill('Loharu Road, Charkhi Dadri');

    const submitBtn = homeSection.getByRole('button', { name: /Send Booking to Lab Software/i });

    // Submitting without DPDP consent is blocked cleanly
    await submitBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await submitBtn.click();
    await expect(homeSection).toContainText(/Please accept the data processing consent notice/i);

    // Minor age requires Guardian Confirmation before submitting
    await homeSection.getByLabel(/I consent to Sawariya Diagnostic Lab processing/i).check();
    await expect(homeSection.getByLabel(/Guardian Confirmation \(Under 18\)/i)).toBeVisible();
    await submitBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await submitBtn.click();
    await expect(homeSection).toContainText(/parent or legal guardian consent/i);

    // Adult age + unchecked minor requirement submits cleanly
    await homeSection.getByLabel(/Age \(Years\)/i).fill('42');
    await submitBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await submitBtn.click();

    await expect(homeSection.getByText('Request Received at Lab Desk')).toBeVisible({ timeout: 10_000 });
    await expect(homeSection.getByText('Pre-Booked')).toBeVisible();
    const refText = (await homeSection.locator('.font-mono').first().innerText()).trim();

    // Deliver Flabs bill.created webhook matching integratorID and verify live refresh
    const whRes = await request.post(`${appUrl}/api/webhooks/flabs`, {
      headers: { 'X-Webhook-Token': 'e2e-wh-token' },
      data: {
        labID: '68c2b27bef5480d06eccd24d',
        eventType: 'bill.created',
        eventTime: 1798482000,
        data: { billID: 'bill-e2e-1', integratorID: refText, billData: { status: 'ongoing', testData: [] } },
      },
    });
    expect(whRes.status()).toBe(200);

    await homeSection.getByRole('button', { name: /Refresh Live Status/i }).click();
    await expect(homeSection.getByText('Registered & In Progress')).toBeVisible({ timeout: 10_000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test('protects shared family numbers until patient profile is explicitly chosen', async ({ page }) => {
    test.setTimeout(90_000);
    mode = 'family';
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(appUrl, { waitUntil: 'load' });

    await page.getByRole('button', { name: /Report assistance/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Registered 10-Digit Mobile/i).fill('8307633855');
    await dialog.getByRole('button', { name: /Send Verification OTP/i }).click();
    await dialog.getByLabel(/Enter 4-Digit OTP/i).fill('2052');
    await dialog.getByRole('button', { name: /Verify & View Reports/i }).click();

    await expect(dialog).toContainText(/Shared family mobile detected/i);
    await expect(dialog).not.toContainText('SENSITIVE PANEL');
    await dialog.getByRole('button', { name: 'RUNA DEVI' }).click();
    await expect(dialog).toContainText('HAEMOGRAM (CBC+ESR)');
    await expect(dialog).not.toContainText('SENSITIVE PANEL');
  });
});
