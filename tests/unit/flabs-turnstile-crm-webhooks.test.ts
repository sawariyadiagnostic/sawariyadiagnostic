import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../workers/lis-report-proxy';

interface PreBookingMockState {
  turnstileResponse: {
    status: number;
    body: Record<string, unknown>;
  };
  lastTurnstileForm: Record<string, string> | null;
  lastBillingCreateBody: Record<string, unknown> | null;
  forceBillingConflictOnce: boolean;
}

function createMemoryKv() {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function readRaw(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

describe('Turnstile, Flabs Pre-Booking proxy, and Webhook lifecycle tracker', () => {
  let server: http.Server;
  let localBaseUrl = '';
  const mockHttpsBase = 'https://mock-flabs.test';
  const realFetch = globalThis.fetch.bind(globalThis);
  let seq = 0;

  const state: PreBookingMockState = {
    turnstileResponse: {
      status: 200,
      body: { success: true, action: 'otp_request', hostname: 'sawariyadiagnostics.com' },
    },
    lastTurnstileForm: null,
    lastBillingCreateBody: null,
    forceBillingConflictOnce: false,
  };

  beforeAll(async () => {
    server = http.createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'POST' && url.pathname === '/turnstile/siteverify') {
        const raw = await readRaw(req);
        state.lastTurnstileForm = Object.fromEntries(new URLSearchParams(raw));
        res.writeHead(state.turnstileResponse.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(state.turnstileResponse.body));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/auth/token') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ authToken: 'lab-tok-1', expiresIn: 600 }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/labs') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            branches: [
              {
                branchID: '68c2b27bef5480d06eccd24d',
                name: 'Sawariya Diagnostic Lab',
                contact: 7015290782,
                address: 'Building No 231, Charkhi Dadri',
                serviceablePincodes: ['127306'],
              },
              {
                branchID: '69d3ce248ab0cfd527d04f08',
                name: 'ADAMPUR DADHI',
                serviceablePincodes: [],
              },
            ],
          }),
        );
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/patient/getLoginOTP') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ otpToken: 'otp-tok-turnstile-ok' }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/crm/tests') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            tests: [
              { _id: '68e623b7963d12f96b398722', name: 'COMPLETE BLOOD COUNT (CBC)', code: 'CBC', cost: 200 },
              { _id: '68e623b80b32513ac2ea46da', name: 'HBA1C', code: 'HBA1C', cost: 450 },
            ],
          }),
        );
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/crm/packages') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            packages: [{ _id: 'pkg-star-1', name: 'STARHEALTH Package 1', code: 'P1', total: 300, tests: [] }],
          }),
        );
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/billing/create') {
        if (state.forceBillingConflictOnce) {
          state.forceBillingConflictOnce = false;
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, status: 400, error: { details: 'Duplicate integrator_id' } }));
          return;
        }
        const raw = await readRaw(req);
        state.lastBillingCreateBody = JSON.parse(raw || '{}') as Record<string, unknown>;
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            message: 'Booking created successfully',
            integrator_id: state.lastBillingCreateBody.integrator_id,
            preBookingID: '6b329cbf939f8b3c63eda295',
          }),
        );
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        localBaseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    seq += 1;
    state.turnstileResponse = {
      status: 200,
      body: { success: true, action: 'otp_request', hostname: 'sawariyadiagnostics.com' },
    };
    state.lastTurnstileForm = null;
    state.lastBillingCreateBody = null;
    state.forceBillingConflictOnce = false;

    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (rawUrl === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        return realFetch(`${localBaseUrl}/turnstile/siteverify`, init);
      }
      if (rawUrl.startsWith(mockHttpsBase)) {
        return realFetch(`${localBaseUrl}${rawUrl.slice(mockHttpsBase.length)}`, init);
      }
      return realFetch(input, init);
    });
  });

  function makeEnv(kv = createMemoryKv()) {
    return {
      FLABS_CLIENT_ID: 'cid-test',
      FLABS_CLIENT_SECRET: 'csec-test-secret',
      FLABS_BASE_URL: mockHttpsBase,
      FLABS_LAB_IDS: '68c2b27bef5480d06eccd24d',
      TURNSTILE_SECRET: '1x0000000000000000000000000000000AA',
      FLABS_WEBHOOK_TOKEN: 'whsec_test_12345',
      REPORT_STATE: kv,
    };
  }

  function uniqueIp(): string {
    return `198.51.100.${(seq % 200) + 1}`;
  }

  it('enforces Turnstile verification fail-closed on /api/reports/otp/request when TURNSTILE_SECRET is set', async () => {
    const env = makeEnv();
    const ip = uniqueIp();
    const mobile = `98${String(10000000 + seq).slice(-8)}`;

    const missingRes = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/reports/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ mobile }),
      }),
      env,
    );
    expect(missingRes.status).toBe(403);

    state.turnstileResponse = {
      status: 200,
      body: { success: true, action: 'other_action', hostname: 'sawariyadiagnostics.com' },
    };
    const wrongActionRes = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/reports/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ mobile, turnstileToken: 'tok-1' }),
      }),
      env,
    );
    expect(wrongActionRes.status).toBe(403);

    state.turnstileResponse = {
      status: 200,
      body: { success: true, action: 'otp_request', hostname: 'localhost' },
    };
    const wrongHostRes = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/reports/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ mobile, turnstileToken: 'tok-2' }),
      }),
      env,
    );
    expect(wrongHostRes.status).toBe(403);

    state.turnstileResponse = {
      status: 200,
      body: { success: true, action: 'otp_request', hostname: 'sawariyadiagnostics.com' },
    };
    const okRes = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/reports/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ mobile, turnstileToken: 'tok-valid' }),
      }),
      env,
    );
    expect(okRes.status).toBe(200);
    expect(state.lastTurnstileForm?.secret).toBe(env.TURNSTILE_SECRET);
  });

  it('pushes Home Collection & Walk-In requests to Flabs /client/billing/create on main lab and updates status via webhooks', async () => {
    const kv = createMemoryKv();
    const env = makeEnv(kv);
    const ip = uniqueIp();

    state.turnstileResponse = {
      status: 200,
      body: { success: true, action: 'booking_submit', hostname: 'sawariyadiagnostics.com' },
    };

    const bookRes = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/crm/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({
          firstName: 'Runa',
          lastName: 'Devi',
          mobile: '8307633852',
          age: 42,
          ageType: 'year',
          gender: 'female',
          bookingType: 'Home Collection',
          preferredDate: '2026-12-29',
          preferredSlot: '07:00 AM – 09:00 AM',
          address: 'Loharu Road, Charkhi Dadri',
          pincode: '127306',
          specialInstructions: 'Morning fasting sample',
          items: [
            { name: 'Complete Blood Count (CBC)', price: 200 },
            { name: 'Custom Thyroid Special', price: 650 },
          ],
          turnstileToken: 'tok-book',
        }),
      }),
      env,
    );
    expect(bookRes.status).toBe(201);
    const bookJson = (await bookRes.json()) as {
      preBookingID: string;
      integratorID: string;
      trackingToken: string;
      bookingType: string;
    };
    expect(bookJson.preBookingID).toBe('6b329cbf939f8b3c63eda295');
    expect(bookJson.bookingType).toBe('Home Collection');
    expect(bookJson.trackingToken).toBeTruthy();

    // Verify Pre-Booking payload targets main Sawariya lab + mapped/unmapped items + clinical_history slot info
    expect(state.lastBillingCreateBody?.labID).toBe('68c2b27bef5480d06eccd24d');
    expect(state.lastBillingCreateBody?.lead_source).toBe('website');
    expect(state.lastBillingCreateBody?.mapped_tests).toEqual([{ id: '68e623b7963d12f96b398722' }]);
    expect(state.lastBillingCreateBody?.unmapped_tests).toEqual(['Custom Thyroid Special']);
    const pd = state.lastBillingCreateBody?.patient_details as {
      clinical_history?: { message?: string };
      address?: string;
    };
    expect(pd.address).toContain('PIN 127306');
    expect(pd.clinical_history?.message).toContain('Home Collection');
    expect(pd.clinical_history?.message).toContain('2026-12-29');
    expect(pd.clinical_history?.message).toContain('07:00 AM – 09:00 AM');
    expect(pd.clinical_history?.message).toContain('Morning fasting sample');

    // Initial status lookup
    const initialStatus = await worker.fetch(
      new Request(`https://sawariyadiagnostics.com/api/crm/booking/status?trackingToken=${encodeURIComponent(bookJson.trackingToken)}`),
      env,
    );
    expect(initialStatus.status).toBe(200);
    const initJson = (await initialStatus.json()) as { bookingStatus: string; preBookingID: string };
    expect(initJson.bookingStatus).toBe('Pre-Booked');
    expect(initJson.preBookingID).toBe('6b329cbf939f8b3c63eda295');

    // Flabs bill.created webhook (matched via integratorID after reception clicks "Create Bill")
    const billCreatedWh = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/webhooks/flabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Webhook-Token': 'whsec_test_12345' },
        body: JSON.stringify({
          labID: '68c2b27bef5480d06eccd24d',
          eventType: 'bill.created',
          eventTime: 1798475000,
          data: {
            billID: 'bill-88',
            integratorID: bookJson.integratorID,
            billData: { status: 'ongoing', testData: [] },
          },
        }),
      }),
      env,
    );
    expect(billCreatedWh.status).toBe(200);

    const midStatus = await worker.fetch(
      new Request(`https://sawariyadiagnostics.com/api/crm/booking/status?trackingToken=${encodeURIComponent(bookJson.trackingToken)}`),
      env,
    );
    const midJson = (await midStatus.json()) as { bookingStatus: string; reportReady: boolean };
    expect(midJson.bookingStatus).toBe('Registered & In Progress');
    expect(midJson.reportReady).toBe(false);

    // Flabs bill.completed webhook -> Report Ready without leaking Aadhaar/biomarkers into KV
    const billDoneWh = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/webhooks/flabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Webhook-Token': 'whsec_test_12345' },
        body: JSON.stringify({
          labID: '68c2b27bef5480d06eccd24d',
          eventType: 'bill.completed',
          eventTime: 1798480000,
          data: {
            billID: 'bill-88',
            integratorID: bookJson.integratorID,
            billData: { status: 'completed', testData: [{ _id: '1', status: 'COMPLETE', parameter: [{ parameterName: 'Hb', value: '12.1' }] }] },
            patientData: { firstName: 'Runa', aadhaar_number: '999988887777', email: 'secret@example.com' },
          },
        }),
      }),
      env,
    );
    expect(billDoneWh.status).toBe(200);

    const finalStatus = await worker.fetch(
      new Request(`https://sawariyadiagnostics.com/api/crm/booking/status?trackingToken=${encodeURIComponent(bookJson.trackingToken)}`),
      env,
    );
    const finalJson = (await finalStatus.json()) as { bookingStatus: string; reportReady: boolean };
    expect(finalJson.bookingStatus).toBe('Report Ready');
    expect(finalJson.reportReady).toBe(true);

    const allKvValues = Array.from(kv.store.values()).join('\n');
    expect(allKvValues).not.toContain('999988887777');
    expect(allKvValues).not.toContain('secret@example.com');
    expect(allKvValues).not.toContain('12.1');
  });

  it('rejects unauthorized webhook tokens and ignores *.send WhatsApp overrides', async () => {
    const env = makeEnv();
    const bad = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/webhooks/flabs?token=wrong', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'bill.created', data: { billID: '1' } }),
      }),
      env,
    );
    expect(bad.status).toBe(401);

    const waSend = await worker.fetch(
      new Request('https://sawariyadiagnostics.com/api/webhooks/flabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Webhook-Token': 'whsec_test_12345' },
        body: JSON.stringify({ eventType: 'booking.send', data: { leadID: 'x' } }),
      }),
      env,
    );
    expect(waSend.status).toBe(200);
    expect(await waSend.json()).toEqual({ ok: true, ignored: 'booking.send' });
  });
});
