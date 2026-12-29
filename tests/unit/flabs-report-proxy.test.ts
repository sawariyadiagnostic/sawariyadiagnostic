import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../workers/lis-report-proxy';

interface MockFlabsState {
  authCalls: number;
  refreshCalls: number;
  labsCalls: number;
  otpRequests: Array<{ contact?: string; phoneNumber?: string }>;
  verifyRequests: Array<{ otp?: string; otpToken?: string }>;
  reportsCalls: Array<{ labID: string | null; authHeader: string | null; patientAuthHeader: string | null }>;
  forwardedHeaders: Array<{ path: string; requestId: string | null; traceparent: string | null }>;
  forceAuthFailOnce: boolean;
  forceOtp500Once: boolean;
  forceOtpLeakErrorOnce: boolean;
  returnPlainTextVerifyError: boolean;
  nextFetchError: Error | null;
  reportsByLab: Record<string, unknown[]>;
  failReportsLabs: Set<string>;
  error500ReportsLabs: Set<string>;
  fastMockVerify: boolean;
  pdfBody: Uint8Array;
  pdfContentType: string;
  nextPdfResponse: (() => Response) | null;
}

const MOCK_HTTPS_ORIGIN = 'https://mock-flabs.test';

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
  let localBaseUrl = '';
  const baseUrl = MOCK_HTTPS_ORIGIN;
  const realFetch = globalThis.fetch.bind(globalThis);
  let globalOtpSeq = 0;
  const state: MockFlabsState = {
    authCalls: 0,
    refreshCalls: 0,
    labsCalls: 0,
    otpRequests: [],
    verifyRequests: [],
    reportsCalls: [],
    forwardedHeaders: [],
    forceAuthFailOnce: false,
    forceOtp500Once: false,
    forceOtpLeakErrorOnce: false,
    returnPlainTextVerifyError: false,
    nextFetchError: null,
    reportsByLab: {},
    failReportsLabs: new Set(),
    error500ReportsLabs: new Set(),
    fastMockVerify: false,
    pdfBody: new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'),
    pdfContentType: 'application/pdf',
    nextPdfResponse: null,
  };

  beforeAll(async () => {
    server = http.createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      state.forwardedHeaders.push({
        path: url.pathname,
        requestId: (req.headers['x-request-id'] as string | undefined) || null,
        traceparent: (req.headers.traceparent as string | undefined) || null,
      });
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
        if (state.forceOtp500Once) {
          state.forceOtp500Once = false;
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ message: 'Internal upstream error' }));
          return;
        }
        if (state.forceOtpLeakErrorOnce) {
          state.forceOtpLeakErrorOnce = false;
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { details: 'Bearer secret-token https://flabs-lab.s3.ap-south-1.amazonaws.com/report/x.pdf' } }));
          return;
        }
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
        if (state.error500ReportsLabs.has(labID)) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ message: 'Branch unavailable' }));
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
    localBaseUrl = `http://127.0.0.1:${addr.port}`;
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      if (state.nextFetchError) {
        const err = state.nextFetchError;
        state.nextFetchError = null;
        return Promise.reject(err);
      }
      const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (rawUrl.includes('/client/patient/getReports')) {
        const parsed = new URL(rawUrl);
        const labId = parsed.searchParams.get('labID') || '';
        if (state.failReportsLabs.has(labId)) {
          return Promise.reject(new TypeError('branch network failure'));
        }
      }
      if (state.fastMockVerify && rawUrl.includes('/client/patient/verifyLoginOTP')) {
        return Promise.resolve(
          new Response(JSON.stringify({ patientToken: 'pat-fifo-ok' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (state.nextPdfResponse && rawUrl.includes('/report/')) {
        const factory = state.nextPdfResponse;
        state.nextPdfResponse = null;
        return Promise.resolve(factory());
      }
      if (rawUrl.startsWith(MOCK_HTTPS_ORIGIN)) {
        return realFetch(rawUrl.replace(MOCK_HTTPS_ORIGIN, localBaseUrl), init);
      }
      return realFetch(input, init);
    };
  });

  afterAll(async () => {
    globalThis.fetch = realFetch;
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  });

  beforeEach(() => {
    state.authCalls = 0;
    state.refreshCalls = 0;
    state.labsCalls = 0;
    state.otpRequests = [];
    state.verifyRequests = [];
    state.reportsCalls = [];
    state.forwardedHeaders = [];
    state.forceAuthFailOnce = false;
    state.forceOtp500Once = false;
    state.forceOtpLeakErrorOnce = false;
    state.returnPlainTextVerifyError = false;
    state.nextFetchError = null;
    state.failReportsLabs.clear();
    state.error500ReportsLabs.clear();
    state.fastMockVerify = false;
    state.pdfBody = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
    state.pdfContentType = 'application/pdf';
    state.nextPdfResponse = null;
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
    extraHeaders: Record<string, string> = {},
    method: 'GET' | 'HEAD' | 'POST' = 'POST',
  ) {
    const req = new Request(`https://sawariyadiagnostics.com${path}`, {
      method,
      headers: {
        Origin: 'https://sawariyadiagnostics.com',
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        'CF-Connecting-IP': ip,
        ...extraHeaders,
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

    // Cooldown on same mobile blocks immediate repeat and includes Retry-After >= 1
    const resCooldown = await callWorker('/api/reports/otp/request', { mobile: '8307633852' }, '203.0.113.12');
    expect(resCooldown.status).toBe(429);
    expect(Number(resCooldown.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);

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
    expect(Number(locked.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);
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

  it('rejects non-https and malformed FLABS_BASE_URL with 503 without calling upstream', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      for (const badBase of ['http://v2.flabs.in', localBaseUrl, 'ftp://v2.flabs.in', 'not-a-url']) {
        const res = await callWorker(
          '/api/reports/otp/request',
          { mobile: '9444444444' },
          '203.0.113.50',
          makeEnv({ FLABS_BASE_URL: badBase }),
        );
        expect(res.status).toBe(503);
        expect(res.headers.get('X-Request-ID')).toBeTruthy();
        expect(res.headers.get('Server-Timing')).toMatch(/^total;dur=\d+\.\d+, upstream;dur=\d+\.\d+$/);
      }
      expect(state.authCalls).toBe(0);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('echoes and forwards X-Request-ID, valid traceparent, and Server-Timing headers', async () => {
    const traceparent = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';
    const res = await callWorker(
      '/api/reports/otp/request',
      { mobile: '9555555555' },
      '203.0.113.51',
      makeEnv({ FLABS_CLIENT_ID: 'client-id-trace' }),
      { 'X-Request-ID': 'req-trace-123', traceparent },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Request-ID')).toBe('req-trace-123');
    expect(res.headers.get('Server-Timing')).toMatch(/^total;dur=\d+\.\d+, upstream;dur=\d+\.\d+$/);
    expect(state.forwardedHeaders.every((h) => h.requestId === 'req-trace-123' && h.traceparent === traceparent)).toBe(true);

    // Invalid traceparent is dropped and unsafe request ID is replaced with UUID
    state.forwardedHeaders = [];
    const res2 = await callWorker(
      '/api/reports/otp/request',
      { mobile: '9666666666' },
      '203.0.113.52',
      makeEnv({ FLABS_CLIENT_ID: 'client-id-trace' }),
      { 'X-Request-ID': 'bad id with spaces', traceparent: '00-00000000000000000000000000000000-0000000000000000-01' },
    );
    expect(res2.status).toBe(200);
    const generatedId = res2.headers.get('X-Request-ID');
    expect(generatedId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(state.forwardedHeaders[0]?.requestId).toBe(generatedId);
    expect(state.forwardedHeaders[0]?.traceparent).toBeNull();
  });

  it('classifies upstream timeouts as 504, network errors as 502 with Retry-After, and malformed JSON as 400', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const badJsonReq = new Request('https://sawariyadiagnostics.com/api/reports/otp/request', {
        method: 'POST',
        headers: { Origin: 'https://sawariyadiagnostics.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.60' },
        body: '{not-json',
      });
      const badJsonRes = await worker.fetch(badJsonReq, makeEnv() as never);
      expect(badJsonRes.status).toBe(400);

      const nullJsonRes = await callWorker('/api/reports/otp/request', null, '203.0.113.60');
      expect(nullJsonRes.status).toBe(400);

      const timeoutEnv = makeEnv({ FLABS_CLIENT_ID: 'client-id-timeout' });
      const timeoutErr = new Error('timed out');
      timeoutErr.name = 'TimeoutError';
      state.nextFetchError = timeoutErr;
      const res504 = await callWorker('/api/reports/otp/request', { mobile: '9777777771' }, '203.0.113.61', timeoutEnv);
      expect(res504.status).toBe(504);
      expect(res504.headers.get('Retry-After')).toBe('5');

      const abortErr = new Error('aborted');
      abortErr.name = 'AbortError';
      state.nextFetchError = abortErr;
      const resAbort = await callWorker('/api/reports/otp/request', { mobile: '9777777772' }, '203.0.113.62', timeoutEnv);
      expect(resAbort.status).toBe(504);
      expect(resAbort.headers.get('Retry-After')).toBe('5');

      state.nextFetchError = new TypeError('fetch failed: internal secret-value');
      const res502 = await callWorker('/api/reports/otp/request', { mobile: '9777777773' }, '203.0.113.63', timeoutEnv);
      expect(res502.status).toBe(502);
      expect(res502.headers.get('Retry-After')).toBe('5');
      const body502 = await res502.text();
      expect(body502).not.toContain('secret-value');
      expect(body502).not.toContain('stack');
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('emits zero-PII structured JSON logs and scrubs Bearer/S3 leaks from upstream errors', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const logEnv = makeEnv({ FLABS_CLIENT_ID: 'client-id-logs', FLABS_CLIENT_SECRET: 'super-secret-xyz' });
      state.forceOtp500Once = true;
      const res500 = await callWorker('/api/reports/otp/request', { mobile: '8307699999' }, '203.0.113.70', logEnv);
      expect(res500.status).toBe(502);
      expect(res500.headers.get('Retry-After')).toBe('5');

      state.forceOtpLeakErrorOnce = true;
      const resLeak = await callWorker('/api/reports/otp/request', { mobile: '8307699998' }, '203.0.113.71', logEnv);
      expect(resLeak.status).toBe(400);
      const leakBody = (await resLeak.json()) as { error: string };
      expect(leakBody.error).not.toContain('Bearer');
      expect(leakBody.error).not.toContain('amazonaws.com');

      const lines = [
        ...errorSpy.mock.calls.map((c) => String(c[0])),
        ...warnSpy.mock.calls.map((c) => String(c[0])),
      ];
      expect(lines.length).toBeGreaterThanOrEqual(2);
      for (const line of lines) {
        const parsed = JSON.parse(line) as Record<string, unknown>;
        expect(parsed.service).toBe('lis-report-proxy');
        expect(typeof parsed.ts).toBe('string');
        expect(typeof parsed.event).toBe('string');
        expect(typeof parsed.requestId).toBe('string');
        expect(parsed.route).toBe('/api/reports/otp/request');
        expect(line).not.toMatch(/\b[6-9]\d{9}\b/);
        expect(line).not.toContain('Bearer');
        expect(line).not.toContain('super-secret-xyz');
        expect(line).not.toContain('203.0.113.');
      }
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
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

    // Health endpoint reports configured & kvBound with observability headers and without exposing secrets
    const healthRes = await callWorker('/api/reports/health', null, '203.0.113.80', envWithBindings, {}, 'GET');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('X-Request-ID')).toBeTruthy();
    expect(healthRes.headers.get('Server-Timing')).toMatch(/^total;dur=\d+\.\d+, upstream;dur=\d+\.\d+$/);
    const healthJson = (await healthRes.json()) as { ok: boolean; configured: boolean; kvBound: boolean };
    expect(healthJson).toEqual({ ok: true, configured: true, kvBound: true });

    const healthAliasRes = await callWorker('/health', null, '203.0.113.80', { ...envWithBindings, ASSETS: undefined }, {}, 'GET');
    expect(healthAliasRes.status).toBe(200);
    expect(healthAliasRes.headers.get('X-Request-ID')).toBeTruthy();
    expect(healthAliasRes.headers.get('Server-Timing')).toMatch(/^total;dur=\d+\.\d+, upstream;dur=\d+\.\d+$/);

    // Non-API requests fall through to ASSETS binding cleanly
    const assetRes = await callWorker('/index.html', null, '203.0.113.80', envWithBindings, {}, 'GET');
    expect(assetRes.status).toBe(200);
    expect(await assetRes.text()).toBe('<html>Asset OK</html>');
    expect(assetsCalled).toEqual(['/index.html']);

    // KV records used token and cooldown keys (hashed, no raw PII)
    const reqRes = await callWorker('/api/reports/otp/request', { mobile: '9888888881' }, '203.0.113.81', envWithBindings);
    expect(reqRes.status).toBe(200);
    const { otpToken } = (await reqRes.json()) as { otpToken: string };
    expect(kv.store.size).toBeGreaterThan(0);
    expect([...kv.store.keys()].some((k) => k.startsWith('cool:'))).toBe(true);
    expect([...kv.store.keys()].some((k) => k.includes('9888888881'))).toBe(false);

    const verRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken }, '203.0.113.81', envWithBindings);
    expect(verRes.status).toBe(200);
    expect([...kv.store.keys()].some((k) => k.startsWith('used:'))).toBe(true);

    // Multi-edge KV cooldown, replay, and wrong-OTP lockout enforced even without in-memory entries
    const digest = async (value: string) => {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    };
    const kvOnly = makeMockKv();
    kvOnly.store.set(`cool:${await digest(`${baseUrl}:9888888883`)}`, '1');
    kvOnly.store.set(`used:${await digest('edge-used-token')}`, '1');
    kvOnly.store.set(`fail:${await digest('edge-locked-token')}`, '5');
    const edgeEnv = { ...makeEnv({ FLABS_CLIENT_ID: 'client-id-edge' }), REPORT_STATE: kvOnly };

    const kvCoolRes = await callWorker('/api/reports/otp/request', { mobile: '9888888883' }, '203.0.113.83', edgeEnv);
    expect(kvCoolRes.status).toBe(429);
    expect(Number(kvCoolRes.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);

    const kvReplayRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: 'edge-used-token' }, '203.0.113.83', edgeEnv);
    expect(kvReplayRes.status).toBe(401);

    const kvLockRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: 'edge-locked-token' }, '203.0.113.83', edgeEnv);
    expect(kvLockRes.status).toBe(429);
    expect(Number(kvLockRes.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);

    // Graceful degradation + safe structured warning if KV throws quota errors on write
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const flakyEnv = { ...makeEnv({ FLABS_CLIENT_ID: 'client-id-flaky' }), REPORT_STATE: makeMockKv(true) };
      const reqFlaky = await callWorker('/api/reports/otp/request', { mobile: '9888888882' }, '203.0.113.82', flakyEnv);
      expect(reqFlaky.status).toBe(200);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      const warnLine = String(warnSpy.mock.calls[0][0]);
      const parsedWarn = JSON.parse(warnLine) as Record<string, unknown>;
      expect(parsedWarn.event).toBe('kv.write_failed');
      expect(parsedWarn.errorName).toBe('Error');
      expect(warnLine).not.toContain('9888888882');
      expect(warnLine).not.toContain('cool:');
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('supports HEAD on health endpoints with empty body and hardened API headers only', async () => {
    const envWithAssets = {
      ...makeEnv({ FLABS_CLIENT_ID: 'client-id-head' }),
      ASSETS: {
        async fetch() {
          return new Response('<html>Asset OK</html>', { status: 200 });
        },
      },
    };

    const headRes = await callWorker('/api/reports/health', null, '203.0.113.90', envWithAssets, {}, 'HEAD');
    expect(headRes.status).toBe(200);
    expect(await headRes.text()).toBe('');
    expect(headRes.headers.get('Content-Type')).toBe('application/json');
    expect(headRes.headers.get('X-Request-ID')).toBeTruthy();
    expect(headRes.headers.get('Server-Timing')).toMatch(/^total;dur=\d+\.\d+, upstream;dur=\d+\.\d+$/);
    expect(headRes.headers.get('Access-Control-Allow-Methods')).toContain('HEAD');
    expect(headRes.headers.get('Strict-Transport-Security')).toBe('max-age=31536000; includeSubDomains');
    expect(headRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(headRes.headers.get('Content-Security-Policy')).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(headRes.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(headRes.headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');

    const headAliasRes = await callWorker('/health', null, '203.0.113.90', { ...envWithAssets, ASSETS: undefined }, {}, 'HEAD');
    expect(headAliasRes.status).toBe(200);
    expect(await headAliasRes.text()).toBe('');
    expect(headAliasRes.headers.get('Content-Type')).toBe('application/json');

    // PDF responses also carry hardening headers
    const listRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.90');
    const { reports } = (await listRes.json()) as { reports: Array<{ fileToken: string }> };
    const pdfRes = await callWorker('/api/reports/file', { fileToken: reports[0].fileToken }, '203.0.113.90');
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('Content-Security-Policy')).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(pdfRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(pdfRes.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(pdfRes.headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
    expect(pdfRes.headers.get('Strict-Transport-Security')).toBe('max-age=31536000; includeSubDomains');

    // ASSETS passthrough responses are not overridden with API hardening headers
    const assetRes = await callWorker('/index.html', null, '203.0.113.90', envWithAssets, {}, 'GET');
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers.get('Content-Security-Policy')).toBeNull();
    expect(assetRes.headers.get('X-Frame-Options')).toBeNull();
    expect(assetRes.headers.get('Cross-Origin-Resource-Policy')).toBeNull();
  });

  it('gates localhost CORS behind ALLOW_LOCAL_ORIGINS while keeping same-origin requests working', async () => {
    const deniedRes = await callWorker(
      '/api/reports/health',
      null,
      '203.0.113.91',
      makeEnv(),
      { Origin: 'http://localhost:5173' },
      'GET',
    );
    expect(deniedRes.headers.get('Access-Control-Allow-Origin')).toBe('https://sawariyadiagnostics.com');

    const deniedFalseRes = await callWorker(
      '/api/reports/health',
      null,
      '203.0.113.91',
      makeEnv({ ALLOW_LOCAL_ORIGINS: 'false' }),
      { Origin: 'http://localhost:5173' },
      'GET',
    );
    expect(deniedFalseRes.headers.get('Access-Control-Allow-Origin')).toBe('https://sawariyadiagnostics.com');

    const allowedRes = await callWorker(
      '/api/reports/health',
      null,
      '203.0.113.91',
      makeEnv({ ALLOW_LOCAL_ORIGINS: 'true' }),
      { Origin: 'http://localhost:5173' },
      'GET',
    );
    expect(allowedRes.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');

    const sameOriginLocalReq = new Request('http://localhost:5173/api/reports/health', {
      method: 'GET',
      headers: { Origin: 'http://localhost:5173', 'CF-Connecting-IP': '203.0.113.91' },
    });
    const sameOriginRes = await worker.fetch(sameOriginLocalReq, makeEnv() as never);
    expect(sameOriginRes.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
  });

  it('rejects oversized PDF responses (>10 MB) with 502 via Content-Length and streaming cap', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const listRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.92');
      const { reports } = (await listRes.json()) as { reports: Array<{ fileToken: string }> };

      // Declared Content-Length > 10 MB cancels body and returns 502
      let clCancelled = false;
      state.nextPdfResponse = () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('%PDF-1.4'));
            },
            cancel() {
              clCancelled = true;
            },
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Length': String(10 * 1024 * 1024 + 1),
            },
          },
        );
      const clRes = await callWorker('/api/reports/file', { fileToken: reports[0].fileToken }, '203.0.113.92');
      expect(clRes.status).toBe(502);
      expect(clRes.headers.get('Retry-After')).toBe('5');
      expect(clCancelled).toBe(true);

      // Streamed body exceeding 10 MB without Content-Length cancels stream and returns 502
      let streamCancelled = false;
      state.nextPdfResponse = () => {
        let emitted = 0;
        const chunk = new Uint8Array(1024 * 1024);
        chunk.set(new TextEncoder().encode('%PDF-'), 0);
        return new Response(
          new ReadableStream<Uint8Array>({
            pull(controller) {
              if (emitted < 20) {
                emitted += 1;
                controller.enqueue(chunk);
              } else {
                controller.close();
              }
            },
            cancel() {
              streamCancelled = true;
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/pdf' } },
        );
      };
      const streamRes = await callWorker('/api/reports/file', { fileToken: reports[0].fileToken }, '203.0.113.92');
      expect(streamRes.status).toBe(502);
      expect(streamRes.headers.get('Retry-After')).toBe('5');
      expect(streamCancelled).toBe(true);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('rejects non-https report URLs even when ALLOWED_REPORT_PREFIXES is configured', async () => {
    state.reportsByLab['68c2b27bef5480d06eccd24d'] = [
      {
        _id: 'http-report-1',
        reportUrl: 'http://insecure.example/report/1.pdf',
        reportDate: '2026-12-21T18:56:11.222Z',
        labName: 'Sawariya Diagnostic Lab',
        patientName: 'TEST',
        tests: ['CBC'],
      },
      {
        _id: 'https-report-1',
        reportUrl: `${baseUrl}/report/ok.pdf`,
        reportDate: '2026-12-21T18:56:11.222Z',
        labName: 'Sawariya Diagnostic Lab',
        patientName: 'TEST',
        tests: ['CBC'],
      },
    ];
    const env = makeEnv({
      ALLOWED_REPORT_PREFIXES: `http://insecure.example/report/,${baseUrl}/report/`,
    });
    const listRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.93', env);
    expect(listRes.status).toBe(200);
    const { reports } = (await listRes.json()) as { reports: Array<{ id: string }> };
    expect(reports.map((r) => r.id)).toEqual(['https-report-1']);
  });

  it('returns healthy branch reports via Promise.allSettled when one branch fails and 502 if all fail', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      state.reportsByLab['69d3ce248ab0cfd527d04f08'] = [
        {
          _id: 'branch2-report',
          reportUrl: `${baseUrl}/report/branch2.pdf`,
          reportDate: '2026-12-22T10:00:00.000Z',
          labName: 'ADAMPUR DADHI',
          patientName: 'ANITA',
          tests: ['TSH'],
        },
      ];
      state.failReportsLabs.add('68c2b27bef5480d06eccd24d');

      const partialRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.94');
      expect(partialRes.status).toBe(200);
      const partialJson = (await partialRes.json()) as { reports: Array<{ id: string }> };
      expect(partialJson.reports.map((r) => r.id)).toEqual(['branch2-report']);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      const warnLine = String(warnSpy.mock.calls[0][0]);
      const parsedWarn = JSON.parse(warnLine) as Record<string, unknown>;
      expect(parsedWarn.event).toBe('upstream.branch_reports_error');
      expect(warnLine).not.toContain('pat-jwt-valid');

      // All branches failing returns 502
      state.error500ReportsLabs.add('69d3ce248ab0cfd527d04f08');
      const allFailRes = await callWorker('/api/reports/list', { patientToken: 'pat-jwt-valid' }, '203.0.113.94');
      expect(allFailRes.status).toBe(502);
      expect(allFailRes.headers.get('Retry-After')).toBe('5');
    } finally {
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('rejects multi-byte UTF-8 request body exceeding 2048 bytes with 413', async () => {
    // 800 Devanagari chars = 819 UTF-16 code units (< 2048), but > 2400 UTF-8 bytes (> 2048)
    const multiByteBody = JSON.stringify({ mobile: '8307633852', note: 'अ'.repeat(800) });
    expect(multiByteBody.length).toBeLessThan(2048);
    expect(new TextEncoder().encode(multiByteBody).byteLength).toBeGreaterThan(2048);

    const req = new Request('https://sawariyadiagnostics.com/api/reports/otp/request', {
      method: 'POST',
      headers: {
        Origin: 'https://sawariyadiagnostics.com',
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '203.0.113.95',
      },
      body: multiByteBody,
    });
    const res = await worker.fetch(req, makeEnv() as never);
    expect(res.status).toBe(413);
  });

  it('evicts oldest used OTP tokens via FIFO instead of clearing all replay locks', async () => {
    state.fastMockVerify = true;
    const fifoEnv = makeEnv({ FLABS_CLIENT_ID: 'client-id-fifo' });
    // Fill 1001 unique OTP tokens (MAX_MAP_ENTRIES = 1000 triggers FIFO eviction of oldest 10%)
    for (let i = 0; i <= 1000; i += 1) {
      const ip = `192.0.2.${Math.floor(i / 20)}`;
      const res = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: `fifo-tok-${i}` }, ip, fifoEnv);
      expect(res.status).toBe(200);
    }

    // Recent tokens (e.g. #500 and #1000) remain locked against replay
    const replayRecent = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: 'fifo-tok-1000' }, '192.0.2.200', fifoEnv);
    expect(replayRecent.status).toBe(401);
    const replayMid = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: 'fifo-tok-500' }, '192.0.2.200', fifoEnv);
    expect(replayMid.status).toBe(401);

    // Oldest token (#0) was evicted to bound memory
    const evictedRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken: 'fifo-tok-0' }, '192.0.2.200', fifoEnv);
    expect(evictedRes.status).toBe(200);
  });

  it('records 365-day hashed KV audit logs and filters shared family reports by patientNameMatch', async () => {
    const kvWrites: Array<{ key: string; value: string; ttl?: number }> = [];
    const auditKv = {
      async get() {
        return null;
      },
      async put(key: string, value: string, opts?: { expirationTtl?: number }) {
        kvWrites.push({ key, value, ttl: opts?.expirationTtl });
      },
    };

    state.reportsByLab['68c2b27bef5480d06eccd24d'] = [
      {
        _id: 'rep-runa',
        reportUrl: `${baseUrl}/report/rep-runa.pdf`,
        reportDate: '2026-12-21T18:56:11.222Z',
        labName: 'Sawariya Diagnostic Lab',
        patientName: 'RUNA DEVI',
        tests: ['HAEMOGRAM (CBC+ESR)'],
      },
      {
        _id: 'rep-amit',
        reportUrl: `${baseUrl}/report/rep-amit.pdf`,
        reportDate: '2026-12-22T10:00:00.000Z',
        labName: 'Sawariya Diagnostic Lab',
        patientName: 'AMIT KUMAR',
        tests: ['HIV SCREENING'],
      },
    ];

    const envWithKv = { ...makeEnv({ FLABS_CLIENT_ID: 'client-id-audit' }), REPORT_STATE: auditKv };
    const reqRes = await callWorker('/api/reports/otp/request', { mobile: '8307633859' }, '203.0.113.210', envWithKv);
    expect(reqRes.status).toBe(200);
    const { otpToken } = (await reqRes.json()) as { otpToken: string };

    const verRes = await callWorker('/api/reports/otp/verify', { otp: '2052', otpToken }, '203.0.113.210', envWithKv);
    expect(verRes.status).toBe(200);
    const { patientToken } = (await verRes.json()) as { patientToken: string };

    const filteredRes = await callWorker(
      '/api/reports/list',
      { patientToken, patientNameMatch: 'runa' },
      '203.0.113.210',
      envWithKv,
    );
    expect(filteredRes.status).toBe(200);
    const filteredJson = (await filteredRes.json()) as {
      reports: Array<{ patientName: string; fileToken: string }>;
    };
    expect(filteredJson.reports).toHaveLength(1);
    expect(filteredJson.reports[0].patientName).toBe('RUNA DEVI');

    const dlRes = await callWorker(
      '/api/reports/file',
      { fileToken: filteredJson.reports[0].fileToken, filename: 'Sawariya-Report-2026-12-21.pdf' },
      '203.0.113.210',
      envWithKv,
    );
    expect(dlRes.status).toBe(200);

    const auditEntries = kvWrites.filter((entry) => entry.key.startsWith('audit:'));
    expect(auditEntries.length).toBe(4);
    for (const entry of auditEntries) {
      expect(entry.ttl).toBe(365 * 24 * 60 * 60);
      expect(entry.value).not.toContain('8307633859');
      expect(entry.value).not.toContain('203.0.113.210');
    }
  });
});
