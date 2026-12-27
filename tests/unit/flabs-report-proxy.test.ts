import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import worker from '../../workers/lis-report-proxy';

interface MockFlabsState {
  authCalls: number;
  refreshCalls: number;
  labsCalls: number;
  otpRequests: Array<{ contact?: string; phoneNumber?: string }>;
  verifyRequests: Array<{ otp?: string; otpToken?: string }>;
  reportsCalls: Array<{ labID: string | null; authHeader: string | null; patientAuthHeader: string | null }>;
  forceAuthFailOnce: boolean;
  returnPlainTextVerifyError: boolean;
  reportsByLab: Record<string, unknown[]>;
  pdfBody: Uint8Array;
  pdfContentType: string;
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

describe('Flabs patient report proxy worker contract', () => {
  let server: http.Server;
  let baseUrl = '';
  let globalOtpSeq = 0;
  const state: MockFlabsState = {
    authCalls: 0,
    refreshCalls: 0,
    labsCalls: 0,
    otpRequests: [],
    verifyRequests: [],
    reportsCalls: [],
    forceAuthFailOnce: false,
    returnPlainTextVerifyError: false,
    reportsByLab: {},
    pdfBody: new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'),
    pdfContentType: 'application/pdf',
  };

  beforeAll(async () => {
    server = http.createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'POST' && url.pathname === '/client/auth/token') {
        state.authCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ authToken: `lab-tok-${state.authCalls}`, refreshToken: 'ref-1', expiresIn: 600 }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/auth/token/refresh') {
        state.refreshCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ authToken: `lab-ref-${state.refreshCalls}`, refreshToken: 'ref-2', expiresIn: 600 }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/labs') {
        state.labsCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            branches: [
              { branchID: '68c2b27bef5480d06eccd24d', name: 'Sawariya Diagnostic Lab' },
              { branchID: '69d3ce248ab0cfd527d04f08', name: 'ADAMPUR DADHI' },
            ],
          }),
        );
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/patient/getLoginOTP') {
        if (state.forceAuthFailOnce) {
          state.forceAuthFailOnce = false;
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, status: 401, message: 'Unauthorized', error: { details: 'Expired token' } }));
          return;
        }
        const body = await readJsonBody(req);
        state.otpRequests.push(body as { contact?: string; phoneNumber?: string });
        if (!body.contact || typeof body.contact !== 'string' || !/^\d{10}$/.test(body.contact)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: false,
              status: 400,
              message: 'Bad Request',
              error: { details: body.contact ? 'Contact must be a 10 digit number' : 'All input is required' },
            }),
          );
          return;
        }
        globalOtpSeq += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ otpToken: `otp-jwt-${globalOtpSeq}` }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/client/patient/verifyLoginOTP') {
        const body = await readJsonBody(req);
        state.verifyRequests.push(body as { otp?: string; otpToken?: string });
        if (state.returnPlainTextVerifyError || String(body.otpToken || '').startsWith('bad')) {
          res.writeHead(401, { 'Content-Type': 'text/plain' });
          res.end('Invalid Token');
          return;
        }
        if (body.otp !== '2052') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, status: 400, message: 'Bad Request', error: { details: 'Invalid OTP' } }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ patientToken: 'pat-jwt-valid' }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/client/patient/getReports') {
        const labID = url.searchParams.get('labID');
        const authHeader = req.headers.authorization || null;
        const patientAuthHeader = (req.headers['patient-authorization'] as string | undefined) || null;
        state.reportsCalls.push({ labID, authHeader, patientAuthHeader });
        if (!labID) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, status: 400, error: { details: 'labID is required' } }));
          return;
        }
        if (!patientAuthHeader || !patientAuthHeader.startsWith('Bearer ')) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, status: 401, error: { details: 'Invalid token, please login again' } }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(state.reportsByLab[labID] || []));
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/report/')) {
        res.writeHead(200, { 'Content-Type': state.pdfContentType });
        res.end(state.pdfBody);
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  });

  beforeEach(() => {
    state.authCalls = 0;
    state.refreshCalls = 0;
    state.labsCalls = 0;
    state.otpRequests = [];
    state.verifyRequests = [];
    state.reportsCalls = [];
    state.forceAuthFailOnce = false;
    state.returnPlainTextVerifyError = false;
    state.pdfBody = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
    state.pdfContentType = 'application/pdf';
    state.reportsByLab = {
      '68c2b27bef5480d06eccd24d': [
        {
          _id: '6b28f0b1c14a1d82c8c0ff01',
          reportUrl: `${baseUrl}/report/6b28f0b1c14a1d82c8c0ff01.pdf`,
          reportDate: '2026-12-21T18:56:11.222Z',
          labName: 'Sawariya Diagnostic Lab',
          patientName: 'RUNA DEVI ',
          tests: ['HAEMOGRAM (CBC+ESR)', 'LIPID PROFILE '],
        },
      ],
      '69d3ce248ab0cfd527d04f08': [],
    };
  });

  function makeEnv(overrides: Record<string, string> = {}) {
    return {
      FLABS_CLIENT_ID: 'client-id-test',
      FLABS_CLIENT_SECRET: 'client-secret-test',
      FLABS_BASE_URL: baseUrl,
      ALLOWED_REPORT_PREFIXES: `${baseUrl}/report/,https://flabs-lab.s3.ap-south-1.amazonaws.com/report/`,
      ...overrides,
    };
  }

  async function callWorker(
    path: string,
    body: unknown,
    ip = '203.0.113.10',
    env: Record<string, unknown> = makeEnv(),
    method: 'GET' | 'POST' = 'POST',
  ) {
    const req = new Request(`https://sawariyadiagnostics.com${path}`, {
      method,
      headers: {
        Origin: 'https://sawariyadiagnostics.com',
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        'CF-Connecting-IP': ip,
      },
      ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
    });
    return worker.fetch(req, env as never);
  }

  function makeMockKv(throwOnPut = false) {
    const store = new Map<string, string>();
    return {
      store,
      async get(key: string) {
        return store.get(key) ?? null;
      },
      async put(key: string, value: string) {
        if (throwOnPut) throw new Error('KV quota exceeded');
        store.set(key, value);
      },
    };
  }

  it('sends contact (not phoneNumber) to Flabs getLoginOTP and caches lab authToken', async () => {
    const res1 = await callWorker('/api/reports/otp/request', { mobile: '+91 83076 33852' }, '203.0.113.11');
    expect(res1.status).toBe(200);
    const j1 = (await res1.json()) as { otpToken: string };
    expect(j1.otpToken).toBe('otp-jwt-1');
    expect(state.otpRequests[0]).toEqual({ contact: '8307633852' });
    expect(state.otpRequests[0]).not.toHaveProperty('phoneNumber');

    // Cooldown on same mobile blocks immediate repeat
    const resCooldown = await callWorker('/api/reports/otp/request', { mobile: '8307633852' }, '203.0.113.12');
    expect(resCooldown.status).toBe(429);

    // Different mobile reuses cached lab authToken
    const res2 = await callWorker('/api/reports/otp/request', { mobile: '9991941207' }, '203.0.113.13');
    expect(res2.status).toBe(200);
    expect(state.authCalls).toBe(1);
  });

  it('handles plain-text 401 Invalid Token, blocks >5 wrong OTP guesses, and blocks otpToken replay', async () => {
    const reqRes = await callWorker('/api/reports/otp/request', { mobile: '8307633853' }, '203.0.113.20');
    expect(reqRes.status).toBe(200);
    const { otpToken } = (await reqRes.json()) as { otpToken: string };

    // Plain-text upstream error never crashes JSON parsing
    const badTokRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: 'bad-token' }, '203.0.113.21');
    expect(badTokRes.status).toBe(401);
    const badTokJson = (await badTokRes.json()) as { error: string };
    expect(badTokJson.error).toMatch(/expired|invalid/i);

    // 5 wrong OTP attempts are forwarded/rejected cleanly; 6th attempt is blocked locally without hitting Flabs
    for (let i = 0; i < 5; i += 1) {
      const wrong = await callWorker('/api/reports/otp/verify', { otp: '0000', otpToken }, '203.0.113.22');
      expect(wrong.status).toBe(400);
    }
    const verifyCountBeforeLock = state.verifyRequests.length;
    const locked = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken }, '203.0.113.22');
    expect(locked.status).toBe(429);
    expect(state.verifyRequests.length).toBe(verifyCountBeforeLock);

    // Fresh otpToken succeeds once, then replay is blocked locally
    const reqRes2 = await callWorker('/api/reports/otp/request', { mobile: '9876543210' }, '203.0.113.23');
    const { otpToken: otpToken2 } = (await reqRes2.json()) as { otpToken: string };
    const okRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: otpToken2 }, '203.0.113.23');
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { patientToken: string };
    expect(okJson.patientToken).toBe('pat-jwt-valid');

    const replayRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: otpToken2 }, '203.0.113.23');
    expect(replayRes.status).toBe(401);
  });

  it('queries all branches with labID + Bearer patientToken, trims names, and streams PDF via signed fileToken', async () => {
    const listRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.30');
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      reports: Array<{ id: string; patientName: string; labName: string; reportDate: string; tests: string[]; fileToken: string; reportUrl?: string }>;
    };
    expect(state.reportsCalls).toHaveLength(2);
    expect(state.reportsCalls.every((c) => Boolean(c.labID) && c.patientAuthHeader === 'Bearer pat-jwt-valid')).toBe(true);

    expect(listJson.reports).toHaveLength(1);
    const report = listJson.reports[0];
    expect(report.patientName).toBe('RUNA DEVI');
    expect(report.tests).toEqual(['HAEMOGRAM (CBC+ESR)', 'LIPID PROFILE']);
    expect(report.reportUrl).toBeUndefined();
    expect(report.fileToken).toBeTruthy();

    // Tampered fileToken is rejected
    const badFileRes = await callWorker('/api/reports/file', { fileToken: `${report.fileToken}tamper` }, '203.0.113.30');
    expect(badFileRes.status).toBe(401);

    // Valid fileToken streams real PDF with private no-store headers
    const pdfRes = await callWorker('/api/reports/file', { fileToken: report.fileToken, filename: 'Sawariya-Report-2026-12-21.pdf' }, '203.0.113.30');
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('Content-Type')).toContain('application/pdf');
    expect(pdfRes.headers.get('Cache-Control')).toContain('no-store');
    expect(pdfRes.headers.get('Content-Disposition')).toContain('Sawariya-Report-2026-12-21.pdf');
    const buf = new Uint8Array(await pdfRes.arrayBuffer());
    expect(new TextDecoder().decode(buf.slice(0, 5))).toBe('%PDF-');
  });

  it('retries once when cached labToken expires with 401 and rejects non-PDF or unconfigured secrets', async () => {
    const retryEnv = makeEnv({ FLABS_CLIENT_ID: 'client-id-retry' });
    await callWorker('/api/reports/otp/request', { mobile: '9111111111' }, '203.0.113.40', retryEnv);
    state.forceAuthFailOnce = true;
    const retryRes = await callWorker('/api/reports/otp/request', { mobile: '9222222222' }, '203.0.113.41', retryEnv);
    expect(retryRes.status).toBe(200);
    expect(state.authCalls).toBe(2);

    // Unconfigured secrets return 503 cleanly
    const unconfRes = await callWorker(
      '/api/reports/otp/request',
      { mobile: '9333333333' },
      '203.0.113.42',
      makeEnv({ FLABS_CLIENT_ID: '', FLABS_CLIENT_SECRET: '' }),
    );
    expect(unconfRes.status).toBe(503);

    // Non-PDF upstream response is rejected with 502 instead of serving HTML error
    state.pdfContentType = 'text/html';
    state.pdfBody = new TextEncoder().encode('<html>Access Denied</html>');
    const listRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.43');
    const { reports } = (await listRes.json()) as { reports: Array<{ fileToken: string }> };
    const badPdfRes = await callWorker('/api/reports/file', { fileToken: reports[0].fileToken }, '203.0.113.43');
    expect(badPdfRes.status).toBe(502);
  });

  it('serves /api/reports/health, delegates non-API GETs to ASSETS, and enforces KV-backed replay/failure locks', async () => {
    const kv = makeMockKv();
    const assetsCalled: string[] = [];
    const envWithBindings = {
      ...makeEnv({ FLABS_CLIENT_ID: 'client-id-kv' }),
      REPORT_STATE: kv,
      ASSETS: {
        async fetch(req: Request) {
          assetsCalled.push(new URL(req.url).pathname);
          return new Response('<html>Asset OK</html>', { status: 200 });
        },
      },
    };

    // Health endpoint reports configured & kvBound without exposing secrets
    const healthRes = await callWorker('/api/reports/health', null, '203.0.113.50', envWithBindings, 'GET');
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { ok: boolean; configured: boolean; kvBound: boolean };
    expect(healthJson).toEqual({ ok: true, configured: true, kvBound: true });

    // Non-API requests fall through to ASSETS binding cleanly
    const assetRes = await callWorker('/index.html', null, '203.0.113.50', envWithBindings, 'GET');
    expect(assetRes.status).toBe(200);
    expect(await assetRes.text()).toBe('<html>Asset OK</html>');
    expect(assetsCalled).toEqual(['/index.html']);

    // KV records used token and survives even if KV put fails (fail-open for legitimate traffic)
    const reqRes = await callWorker('/api/reports/otp/request', { mobile: '9444444444' }, '203.0.113.51', envWithBindings);
    expect(reqRes.status).toBe(200);
    const { otpToken } = (await reqRes.json()) as { otpToken: string };
    expect(kv.store.size).toBeGreaterThan(0);

    const verRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken }, '203.0.113.51', envWithBindings);
    expect(verRes.status).toBe(200);
    expect([...kv.store.keys()].some((k) => k.startsWith('used:'))).toBe(true);

    // Graceful degradation if KV throws quota errors on write
    const flakyEnv = { ...makeEnv({ FLABS_CLIENT_ID: 'client-id-flaky' }), REPORT_STATE: makeMockKv(true) };
    const reqFlaky = await callWorker('/api/reports/otp/request', { mobile: '9555555555' }, '203.0.113.52', flakyEnv);
    expect(reqFlaky.status).toBe(200);
  });
});
