/**
 * Cloudflare Worker: Flabs Patient OTP Report Proxy
 *
 * Keeps FLABS_CLIENT_ID and FLABS_CLIENT_SECRET strictly server-side.
 * Production multi-edge deployments should bind Cloudflare Rate Limiting or KV
 * to share OTP attempt and IP throttling state across edge PoPs.
 */

export interface ReportKvStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface Env {
  FLABS_CLIENT_ID: string;
  FLABS_CLIENT_SECRET: string;
  FLABS_BASE_URL?: string;
  FLABS_LAB_IDS?: string;
  ALLOWED_REPORT_PREFIXES?: string;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  REPORT_STATE?: ReportKvStore;
}

interface RawFlabsReport {
  _id?: unknown;
  reportUrl?: unknown;
  reportDate?: unknown;
  labName?: unknown;
  patientName?: unknown;
  tests?: unknown;
}

const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://sawariyadiagnostics.com',
  'https://www.sawariyadiagnostics.com',
  'https://sawariyadiagnostic.github.io',
  'https://sawariyadiagnostics.in',
  'https://www.sawariyadiagnostics.in',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
]);

const DEFAULT_REPORT_PREFIX = 'https://flabs-lab.s3.ap-south-1.amazonaws.com/report/';
const MAX_BODY_BYTES = 2048;
const OTP_COOLDOWN_MS = 60_000;
const IP_WINDOW_MS = 10 * 60_000;
const MAX_IP_OTP_REQUESTS = 5;
const MAX_IP_REQUESTS = 30;
const MAX_WRONG_OTP_ATTEMPTS = 5;
const FILE_TOKEN_TTL_MS = 15 * 60_000;

const ipGeneralAttempts = new Map<string, { count: number; resetAt: number }>();
const ipOtpAttempts = new Map<string, { count: number; resetAt: number }>();
const mobileCooldowns = new Map<string, number>();
const otpFailureCounts = new Map<string, number>();
const usedOtpTokens = new Set<string>();
const labTokenCache = new Map<string, { token: string; expiresAt: number }>();
const branchCache = new Map<string, { ids: string[]; expiresAt: number }>();
const MAX_MAP_ENTRIES = 1000;

function pruneMap<K, V>(map: Map<K, V>): void {
  if (map.size < MAX_MAP_ENTRIES) return;
  const oldestKey = map.keys().next().value;
  if (oldestKey !== undefined) map.delete(oldestKey);
}

function checkWindowLimit(
  store: Map<string, { count: number; resetAt: number }>,
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const record = store.get(key);
  if (!record || now > record.resetAt) {
    pruneMap(store);
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (record.count >= limit) return false;
  record.count += 1;
  return true;
}

function normalizeIndianMobile(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function safeKvGet(kv: ReportKvStore | undefined, key: string): Promise<string | null> {
  if (!kv) return null;
  try {
    return await kv.get(key);
  } catch {
    return null;
  }
}

async function safeKvPut(
  kv: ReportKvStore | undefined,
  key: string,
  value: string,
  expirationTtl: number,
): Promise<void> {
  if (!kv) return;
  try {
    await kv.put(key, value, { expirationTtl });
  } catch {
    // Degrade gracefully to in-memory state if KV quota or transient write fails
  }
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function getSigningKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(`sawariya-report-file-v1:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function signFileToken(reportUrl: string, secret: string): Promise<string> {
  const payload = JSON.stringify({ u: reportUrl, exp: Date.now() + FILE_TOKEN_TTL_MS });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const key = await getSigningKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifyFileToken(token: string, secret: string): Promise<string | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;
  try {
    const key = await getSigningKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      new TextEncoder().encode(payloadB64),
    );
    if (!ok) return null;
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as {
      u?: unknown;
      exp?: unknown;
    };
    if (typeof decoded.u !== 'string' || typeof decoded.exp !== 'number') return null;
    if (Date.now() > decoded.exp) return null;
    return decoded.u;
  } catch {
    return null;
  }
}

function getAllowedPrefixes(env: Env): string[] {
  const raw = env.ALLOWED_REPORT_PREFIXES?.trim();
  if (!raw) return [DEFAULT_REPORT_PREFIX];
  return raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
}

function isAllowedReportUrl(rawUrl: string, env: Env): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  const prefixes = getAllowedPrefixes(env);
  const matchesPrefix = prefixes.some((prefix) => rawUrl.startsWith(prefix));
  if (!matchesPrefix) return false;
  if (!env.ALLOWED_REPORT_PREFIXES && parsed.protocol !== 'https:') return false;
  return parsed.protocol === 'https:' || parsed.protocol === 'http:';
}

async function safeReadErrorDetail(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return '';
  try {
    const parsed = JSON.parse(text) as {
      error?: { details?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === 'object' && parsed.error?.details) return parsed.error.details;
    if (typeof parsed.error === 'string' && parsed.error) return parsed.error;
    if (typeof parsed.message === 'string' && parsed.message) return parsed.message;
  } catch {
    if (!text.trimStart().startsWith('<')) return text.trim().slice(0, 160);
  }
  return '';
}

function getFlabsBaseUrl(env: Env): string {
  return (env.FLABS_BASE_URL || 'https://v2.flabs.in').replace(/\/$/, '');
}

async function getFlabsLabToken(env: Env, forceRefresh = false): Promise<string> {
  const base = getFlabsBaseUrl(env);
  const cacheKey = `${base}:${env.FLABS_CLIENT_ID}`;
  const cached = labTokenCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.token;
  }
  const res = await fetch(`${base}/client/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clientID: env.FLABS_CLIENT_ID,
      clientSecret: env.FLABS_CLIENT_SECRET,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Lab auth failed (${res.status})`);
  }
  const data = (await res.json()) as { authToken?: string; token?: string; expiresIn?: number };
  const token = data.authToken || data.token;
  if (!token) throw new Error('Missing Flabs authToken');
  const ttlMs = Math.max(60_000, ((data.expiresIn || 600) - 60) * 1000);
  pruneMap(labTokenCache);
  labTokenCache.set(cacheKey, { token, expiresAt: Date.now() + ttlMs });
  return token;
}

async function fetchWithLabToken(
  env: Env,
  path: string,
  init: { method: 'GET' | 'POST'; headers?: Record<string, string>; body?: string },
): Promise<Response> {
  const base = getFlabsBaseUrl(env);
  let labToken = await getFlabsLabToken(env, false);
  let res = await fetch(`${base}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${labToken}`,
      ...(init.headers || {}),
    },
    body: init.body,
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 401) {
    await res.body?.cancel().catch(() => undefined);
    labToken = await getFlabsLabToken(env, true);
    res = await fetch(`${base}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${labToken}`,
        ...(init.headers || {}),
      },
      body: init.body,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
  }
  return res;
}

async function resolveBranchIds(env: Env): Promise<string[]> {
  if (env.FLABS_LAB_IDS?.trim()) {
    return env.FLABS_LAB_IDS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const base = getFlabsBaseUrl(env);
  const cacheKey = `${base}:${env.FLABS_CLIENT_ID}`;
  const cached = branchCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) return cached.ids;

  const res = await fetchWithLabToken(env, '/client/labs', { method: 'GET' });
  if (!res.ok) throw new Error('Unable to fetch lab branches');
  const data = (await res.json()) as { branches?: Array<{ branchID?: string }> };
  const ids = (data.branches || [])
    .map((b) => (typeof b.branchID === 'string' ? b.branchID.trim() : ''))
    .filter(Boolean);
  if (!ids.length) throw new Error('No active lab branches returned');
  pruneMap(branchCache);
  branchCache.set(cacheKey, { ids, expiresAt: Date.now() + 15 * 60_000 });
  return ids;
}

function sanitizeFilename(raw: unknown, fallbackDate: string): string {
  if (typeof raw === 'string' && raw.trim()) {
    const cleaned = raw.trim().replace(/[^A-Za-z0-9._-]/g, '-');
    if (cleaned.endsWith('.pdf') && cleaned.length <= 80) return cleaned;
  }
  return `Sawariya-Report-${fallbackDate}.pdf`;
}

function extractReportArray(payload: unknown): RawFlabsReport[] {
  if (Array.isArray(payload)) return payload as RawFlabsReport[];
  if (payload && typeof payload === 'object') {
    const obj = payload as { reports?: unknown; data?: unknown };
    if (Array.isArray(obj.reports)) return obj.reports as RawFlabsReport[];
    if (Array.isArray(obj.data)) return obj.data as RawFlabsReport[];
  }
  return [];
}

function jsonResponse(payload: unknown, status: number, corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const requestUrl = new URL(request.url);
    const path = requestUrl.pathname;

    if (env.ASSETS && !path.startsWith('/api/reports')) {
      return env.ASSETS.fetch(request);
    }

    const origin = request.headers.get('Origin') || '';
    const corsOrigin =
      origin === requestUrl.origin || DEFAULT_ALLOWED_ORIGINS.has(origin)
        ? origin
        : 'https://sawariyadiagnostics.com';

    const corsHeaders: Record<string, string> = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method === 'GET' && (path.endsWith('/api/reports/health') || path === '/health')) {
      return jsonResponse(
        {
          ok: true,
          configured: Boolean(env.FLABS_CLIENT_ID && env.FLABS_CLIENT_SECRET),
          kvBound: Boolean(env.REPORT_STATE),
        },
        200,
        corsHeaders,
      );
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed.' }, 405, corsHeaders);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!checkWindowLimit(ipGeneralAttempts, clientIp, MAX_IP_REQUESTS, IP_WINDOW_MS)) {
      return jsonResponse(
        { error: 'Too many requests. Please wait 10 minutes or contact lab reception on WhatsApp.' },
        429,
        corsHeaders,
      );
    }

    if (!env.FLABS_CLIENT_ID || !env.FLABS_CLIENT_SECRET) {
      return jsonResponse(
        { error: 'Online report service is not configured. Please contact lab reception directly.' },
        503,
        corsHeaders,
      );
    }

    const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return jsonResponse({ error: 'Content-Type must be application/json.' }, 415, corsHeaders);
    }

    const contentLength = Number(request.headers.get('Content-Length') || '0');
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload too large.' }, 413, corsHeaders);
    }

    let body: Record<string, unknown>;
    try {
      const rawBody = await request.text();
      if (rawBody.length > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Request payload too large.' }, 413, corsHeaders);
      }
      body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400, corsHeaders);
    }

    try {
      // 1. Request OTP
      if (path.endsWith('/otp/request')) {
        const mobile = normalizeIndianMobile(typeof body.mobile === 'string' ? body.mobile : '');
        if (!/^[6-9]\d{9}$/.test(mobile)) {
          return jsonResponse({ error: 'Please enter a valid 10-digit Indian mobile number.' }, 400, corsHeaders);
        }

        const base = getFlabsBaseUrl(env);
        const cooldownKey = `${base}:${mobile}`;
        const kvCooldownKey = `cool:${await sha256Hex(cooldownKey)}`;
        const lastSentAt = mobileCooldowns.get(cooldownKey);
        const kvCooling = await safeKvGet(env.REPORT_STATE, kvCooldownKey);
        if (kvCooling || (lastSentAt && Date.now() - lastSentAt < OTP_COOLDOWN_MS)) {
          return jsonResponse(
            { error: 'Please wait 60 seconds before requesting another OTP.' },
            429,
            corsHeaders,
          );
        }

        if (!checkWindowLimit(ipOtpAttempts, `${base}:${clientIp}`, MAX_IP_OTP_REQUESTS, IP_WINDOW_MS)) {
          return jsonResponse(
            { error: 'Too many OTP requests. Please wait 10 minutes or contact lab reception.' },
            429,
            corsHeaders,
          );
        }

        const upstream = await fetchWithLabToken(env, '/client/patient/getLoginOTP', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contact: mobile }),
        });

        if (!upstream.ok) {
          const detail = await safeReadErrorDetail(upstream);
          if (upstream.status >= 500) {
            return jsonResponse(
              { error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' },
              502,
              corsHeaders,
            );
          }
          return jsonResponse(
            { error: detail || 'Could not send verification OTP for this mobile number.' },
            upstream.status === 400 ? 400 : 502,
            corsHeaders,
          );
        }

        const data = (await upstream.json()) as { otpToken?: string };
        if (!data.otpToken) {
          return jsonResponse({ error: 'Upstream service returned an incomplete OTP response.' }, 502, corsHeaders);
        }

        pruneMap(mobileCooldowns);
        mobileCooldowns.set(cooldownKey, Date.now());
        await safeKvPut(env.REPORT_STATE, kvCooldownKey, '1', 60);
        return jsonResponse(
          { otpToken: data.otpToken, expiresInSec: 600, cooldownSec: 60 },
          200,
          corsHeaders,
        );
      }

      // 2. Verify OTP
      if (path.endsWith('/otp/verify')) {
        const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
        const otpToken = typeof body.otpToken === 'string' ? body.otpToken.trim() : '';
        if (!/^\d{4,6}$/.test(otp) || !otpToken) {
          return jsonResponse({ error: 'Please enter the 4-digit OTP you received.' }, 400, corsHeaders);
        }

        const tokenDigest = await sha256Hex(otpToken);
        const kvUsedKey = `used:${tokenDigest}`;
        const kvFailKey = `fail:${tokenDigest}`;

        if (usedOtpTokens.has(otpToken) || (await safeKvGet(env.REPORT_STATE, kvUsedKey)) === '1') {
          return jsonResponse(
            { error: 'This OTP session has already been used. Please request a new OTP.' },
            401,
            corsHeaders,
          );
        }

        const kvFails = Number((await safeKvGet(env.REPORT_STATE, kvFailKey)) || '0');
        const priorFailures = Math.max(otpFailureCounts.get(otpToken) || 0, Number.isFinite(kvFails) ? kvFails : 0);
        if (priorFailures >= MAX_WRONG_OTP_ATTEMPTS) {
          return jsonResponse(
            { error: 'Too many incorrect OTP attempts. Please request a new OTP.' },
            429,
            corsHeaders,
          );
        }

        const upstream = await fetchWithLabToken(env, '/client/patient/verifyLoginOTP', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ otp, otpToken }),
        });

        if (!upstream.ok) {
          const detail = await safeReadErrorDetail(upstream);
          if (upstream.status === 401) {
            return jsonResponse(
              { error: 'Verification session expired or invalid. Please request a new OTP.' },
              401,
              corsHeaders,
            );
          }
          if (upstream.status === 400) {
            const nextFails = priorFailures + 1;
            pruneMap(otpFailureCounts);
            otpFailureCounts.set(otpToken, nextFails);
            await safeKvPut(env.REPORT_STATE, kvFailKey, String(nextFails), 600);
            return jsonResponse(
              { error: detail || 'Invalid OTP. Please check the code and try again.' },
              400,
              corsHeaders,
            );
          }
          return jsonResponse(
            { error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' },
            502,
            corsHeaders,
          );
        }

        const data = (await upstream.json()) as { patientToken?: string };
        if (!data.patientToken) {
          return jsonResponse({ error: 'Missing patient verification token from lab system.' }, 502, corsHeaders);
        }

        if (usedOtpTokens.size >= MAX_MAP_ENTRIES) usedOtpTokens.clear();
        usedOtpTokens.add(otpToken);
        otpFailureCounts.delete(otpToken);
        await safeKvPut(env.REPORT_STATE, kvUsedKey, '1', 600);

        return jsonResponse({ patientToken: data.patientToken, expiresInSec: 1800 }, 200, corsHeaders);
      }

      // 3. List Patient Reports across active branches
      if (path.endsWith('/reports/list') || path.endsWith('/reports')) {
        const patientToken = typeof body.patientToken === 'string' ? body.patientToken.trim() : '';
        if (!patientToken) {
          return jsonResponse({ error: 'Verification session is required.' }, 400, corsHeaders);
        }

        const branchIds = await resolveBranchIds(env);
        const branchResponses = await Promise.all(
          branchIds.map(async (labId) => {
            const res = await fetchWithLabToken(
              env,
              `/client/patient/getReports?labID=${encodeURIComponent(labId)}`,
              {
                method: 'GET',
                headers: { 'patient-authorization': `Bearer ${patientToken}` },
              },
            );
            return { labId, res };
          }),
        );

        const unauthorized = branchResponses.find((r) => r.res.status === 401);
        if (unauthorized && branchResponses.every((r) => !r.res.ok)) {
          return jsonResponse(
            { error: 'Your report session expired. Please verify your mobile number again.' },
            401,
            corsHeaders,
          );
        }

        if (branchResponses.every((r) => !r.res.ok)) {
          return jsonResponse(
            { error: 'Unable to fetch reports right now. Please contact lab reception on WhatsApp or phone.' },
            502,
            corsHeaders,
          );
        }

        const seenIds = new Set<string>();
        const normalized: Array<{
          id: string;
          patientName: string;
          labName: string;
          reportDate: string;
          tests: string[];
          fileToken: string;
        }> = [];

        for (const { res } of branchResponses) {
          if (!res.ok) continue;
          const payload = await res.json();
          const items = extractReportArray(payload);
          for (const item of items) {
            const id = typeof item._id === 'string' ? item._id.trim() : '';
            const reportUrl = typeof item.reportUrl === 'string' ? item.reportUrl.trim() : '';
            if (!reportUrl || !isAllowedReportUrl(reportUrl, env)) continue;
            const dedupeKey = id || reportUrl;
            if (seenIds.has(dedupeKey)) continue;
            seenIds.add(dedupeKey);

            const tests = Array.isArray(item.tests)
              ? item.tests.map((t) => (typeof t === 'string' ? t.trim() : '')).filter(Boolean)
              : [];

            normalized.push({
              id: dedupeKey,
              patientName: typeof item.patientName === 'string' ? item.patientName.trim() : '',
              labName: typeof item.labName === 'string' ? item.labName.trim() : 'Sawariya Diagnostic Lab',
              reportDate: typeof item.reportDate === 'string' ? item.reportDate.trim() : '',
              tests,
              fileToken: await signFileToken(reportUrl, env.FLABS_CLIENT_SECRET),
            });
          }
        }

        normalized.sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
        return jsonResponse({ reports: normalized }, 200, corsHeaders);
      }

      // 4. Stream Verified PDF Report via HMAC-signed fileToken
      if (path.endsWith('/reports/file') || path.endsWith('/file')) {
        const fileToken = typeof body.fileToken === 'string' ? body.fileToken.trim() : '';
        if (!fileToken) {
          return jsonResponse({ error: 'Missing report download token.' }, 400, corsHeaders);
        }

        const reportUrl = await verifyFileToken(fileToken, env.FLABS_CLIENT_SECRET);
        if (!reportUrl || !isAllowedReportUrl(reportUrl, env)) {
          return jsonResponse(
            { error: 'Download link expired or invalid. Please refresh your reports list.' },
            401,
            corsHeaders,
          );
        }

        const pdfRes = await fetch(reportUrl, {
          method: 'GET',
          redirect: 'manual',
          signal: AbortSignal.timeout(15_000),
        });
        if (!pdfRes.ok) {
          return jsonResponse(
            { error: 'Unable to load PDF report from storage. Please contact lab reception.' },
            502,
            corsHeaders,
          );
        }

        const pdfBytes = await pdfRes.arrayBuffer();
        const header = new TextDecoder().decode(new Uint8Array(pdfBytes.slice(0, 5)));
        if (header !== '%PDF-') {
          return jsonResponse(
            { error: 'Invalid PDF response from report storage. Please contact lab reception.' },
            502,
            corsHeaders,
          );
        }

        const filename = sanitizeFilename(body.filename, new Date().toISOString().slice(0, 10));
        return new Response(pdfBytes, {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${filename}"`,
          },
        });
      }

      return jsonResponse({ error: 'Unknown report route.' }, 404, corsHeaders);
    } catch {
      return jsonResponse(
        { error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' },
        502,
        corsHeaders,
      );
    }
  },
};
