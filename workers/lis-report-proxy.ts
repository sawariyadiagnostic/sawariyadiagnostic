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
  ALLOW_LOCAL_ORIGINS?: string;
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
]);

const LOCAL_ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
]);

const DEFAULT_FLABS_BASE_URL = 'https://v2.flabs.in';
const DEFAULT_REPORT_PREFIX = 'https://flabs-lab.s3.ap-south-1.amazonaws.com/report/';
const MAX_BODY_BYTES = 2048;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const OTP_COOLDOWN_MS = 60_000;
const IP_WINDOW_MS = 10 * 60_000;
const MAX_IP_OTP_REQUESTS = 5;
const MAX_IP_REQUESTS = 30;
const MAX_WRONG_OTP_ATTEMPTS = 5;
const FILE_TOKEN_TTL_MS = 15 * 60_000;
const UPSTREAM_RETRY_AFTER_SEC = 5;
const OTP_LOCKOUT_RETRY_AFTER_SEC = 600;
const REQUEST_ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const TRACEPARENT_RE = /^(?!00-0{32}-)(?!.*-0{16}-)00-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}$/i;

type LogLevel = 'info' | 'warn' | 'error';

interface LogMeta {
  requestId: string;
  route: string;
  status?: number;
  upstreamStatus?: number;
  durationMs?: number;
  errorName?: string;
}

interface RequestTrace {
  requestId: string;
  traceparent: string | null;
  route: string;
  startedAt: number;
  upstreamMs: number;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
}

function sanitizeRequestId(raw: string | null): string {
  const trimmed = raw?.trim() || '';
  return REQUEST_ID_RE.test(trimmed) ? trimmed : crypto.randomUUID();
}

function sanitizeTraceparent(raw: string | null): string | null {
  const trimmed = raw?.trim() || '';
  return TRACEPARENT_RE.test(trimmed) ? trimmed.toLowerCase() : null;
}

function safeErrorName(err: unknown): string {
  if (err instanceof Error && err.name) return err.name.slice(0, 64);
  if (err && typeof err === 'object' && typeof (err as { name?: unknown }).name === 'string') {
    return ((err as { name: string }).name || 'Error').slice(0, 64);
  }
  return 'UnknownError';
}

function isTimeoutError(err: unknown): boolean {
  const name = safeErrorName(err);
  return name === 'TimeoutError' || name === 'AbortError';
}

function logJson(level: LogLevel, event: string, meta: LogMeta): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    service: 'lis-report-proxy',
    event,
    requestId: meta.requestId,
    route: meta.route,
    ...(meta.status !== undefined ? { status: meta.status } : {}),
    ...(meta.upstreamStatus !== undefined ? { upstreamStatus: meta.upstreamStatus } : {}),
    ...(meta.durationMs !== undefined ? { durationMs: Math.round(meta.durationMs) } : {}),
    ...(meta.errorName !== undefined ? { errorName: meta.errorName } : {}),
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

function logTrace(
  level: LogLevel,
  event: string,
  trace: RequestTrace,
  extra?: { status?: number; upstreamStatus?: number; errorName?: string },
): void {
  logJson(level, event, {
    requestId: trace.requestId,
    route: trace.route,
    durationMs: nowMs() - trace.startedAt,
    ...extra,
  });
}

function buildTraceHeaders(trace: RequestTrace): Record<string, string> {
  return trace.traceparent
    ? { 'X-Request-ID': trace.requestId, traceparent: trace.traceparent }
    : { 'X-Request-ID': trace.requestId };
}

function withObservabilityHeaders(
  headers: Record<string, string>,
  trace: RequestTrace,
  extra?: Record<string, string>,
): Record<string, string> {
  const totalMs = Math.max(0, nowMs() - trace.startedAt);
  const upstreamMs = Math.max(0, trace.upstreamMs);
  return {
    ...headers,
    ...extra,
    'X-Request-ID': trace.requestId,
    'Server-Timing': `total;dur=${totalMs.toFixed(1)}, upstream;dur=${upstreamMs.toFixed(1)}`,
  };
}

async function timedFetch(input: string, init: RequestInit, trace: RequestTrace): Promise<Response> {
  const t0 = nowMs();
  try {
    return await fetch(input, init);
  } finally {
    trace.upstreamMs += Math.max(0, nowMs() - t0);
  }
}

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

function pruneSet<T>(set: Set<T>): void {
  if (set.size < MAX_MAP_ENTRIES) return;
  const evictCount = Math.max(1, Math.floor(MAX_MAP_ENTRIES * 0.1));
  let removed = 0;
  for (const key of set) {
    set.delete(key);
    removed += 1;
    if (removed >= evictCount) break;
  }
}

function checkWindowLimit(
  store: Map<string, { count: number; resetAt: number }>,
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const record = store.get(key);
  if (!record || now > record.resetAt) {
    pruneMap(store);
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (record.count >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((record.resetAt - now) / 1000)) };
  }
  record.count += 1;
  return { allowed: true, retryAfterSec: 0 };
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

async function safeKvGet(
  kv: ReportKvStore | undefined,
  key: string,
  trace: RequestTrace,
): Promise<string | null> {
  if (!kv) return null;
  try {
    return await kv.get(key);
  } catch (err) {
    logTrace('warn', 'kv.read_failed', trace, { errorName: safeErrorName(err) });
    return null;
  }
}

async function safeKvPut(
  kv: ReportKvStore | undefined,
  key: string,
  value: string,
  expirationTtl: number,
  trace: RequestTrace,
): Promise<void> {
  if (!kv) return;
  try {
    await kv.put(key, value, { expirationTtl });
  } catch (err) {
    // Degrade gracefully to in-memory state if KV quota or transient write fails
    logTrace('warn', 'kv.write_failed', trace, { errorName: safeErrorName(err) });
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
  if (parsed.protocol !== 'https:') return false;
  const prefixes = getAllowedPrefixes(env);
  return prefixes.some((prefix) => rawUrl.startsWith(prefix));
}

async function readPdfBytesCapped(pdfRes: Response, maxBytes: number): Promise<ArrayBuffer | null> {
  const rawLength = pdfRes.headers.get('Content-Length');
  if (rawLength !== null && rawLength.trim() !== '') {
    const declared = Number(rawLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await pdfRes.body?.cancel().catch(() => undefined);
      return null;
    }
  }
  if (!pdfRes.body || typeof pdfRes.body.getReader !== 'function') {
    const fallback = await pdfRes.arrayBuffer();
    return fallback.byteLength > maxBytes ? null : fallback;
  }
  const reader = pdfRes.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch (err) {
    await reader.cancel().catch(() => undefined);
    throw err;
  }
  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged.buffer;
}

async function safeReadErrorDetail(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return '';
  let detail = '';
  try {
    const parsed = JSON.parse(text) as {
      error?: { details?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === 'object' && parsed.error?.details) detail = parsed.error.details;
    else if (typeof parsed.error === 'string' && parsed.error) detail = parsed.error;
    else if (typeof parsed.message === 'string' && parsed.message) detail = parsed.message;
  } catch {
    if (!text.trimStart().startsWith('<')) detail = text.trim().slice(0, 160);
  }
  if (detail && /Bearer\s+|amazonaws\.com|https?:\/\//i.test(detail)) return '';
  return detail;
}

function getValidatedFlabsBaseUrl(env: Env): string | null {
  const raw = env.FLABS_BASE_URL?.trim() || DEFAULT_FLABS_BASE_URL;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
}

function getFlabsBaseUrl(env: Env): string {
  const base = getValidatedFlabsBaseUrl(env);
  if (!base) throw new Error('Invalid FLABS_BASE_URL');
  return base;
}

async function cancelUnreadBody(res: Response): Promise<void> {
  try {
    await res.body?.cancel();
  } catch {
    // Ignore stream cancellation failures on already-closed upstream responses
  }
}

async function safeReadJson<T>(res: Response, trace: RequestTrace): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    logTrace('warn', 'upstream.invalid_json', trace, { status: 502, upstreamStatus: res.status });
    return null;
  }
}

async function getFlabsLabToken(env: Env, trace: RequestTrace, forceRefresh = false): Promise<string> {
  const base = getFlabsBaseUrl(env);
  const cacheKey = `${base}:${env.FLABS_CLIENT_ID}`;
  const cached = labTokenCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) return cached.token;
  const res = await timedFetch(`${base}/client/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildTraceHeaders(trace) },
    body: JSON.stringify({ clientID: env.FLABS_CLIENT_ID, clientSecret: env.FLABS_CLIENT_SECRET }),
    signal: AbortSignal.timeout(10_000),
  }, trace);
  if (!res.ok) {
    await cancelUnreadBody(res);
    logTrace('error', 'upstream.auth_failed', trace, { upstreamStatus: res.status });
    throw new Error(`Lab auth failed (${res.status})`);
  }
  const data = await safeReadJson<{ authToken?: string; token?: string; expiresIn?: number }>(res, trace);
  if (!data) throw new Error('Invalid JSON from Flabs auth');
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
  trace: RequestTrace,
): Promise<Response> {
  const base = getFlabsBaseUrl(env);
  let labToken = await getFlabsLabToken(env, trace, false);
  let res = await timedFetch(`${base}${path}`, {
    method: init.method,
    headers: { Authorization: `Bearer ${labToken}`, ...buildTraceHeaders(trace), ...(init.headers || {}) },
    body: init.body,
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  }, trace);
  if (res.status === 401) {
    await res.body?.cancel().catch(() => undefined);
    labToken = await getFlabsLabToken(env, trace, true);
    res = await timedFetch(`${base}${path}`, {
      method: init.method,
      headers: { Authorization: `Bearer ${labToken}`, ...buildTraceHeaders(trace), ...(init.headers || {}) },
      body: init.body,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    }, trace);
  }
  return res;
}

async function resolveBranchIds(env: Env, trace: RequestTrace): Promise<string[]> {
  if (env.FLABS_LAB_IDS?.trim()) {
    return env.FLABS_LAB_IDS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const base = getFlabsBaseUrl(env);
  const cacheKey = `${base}:${env.FLABS_CLIENT_ID}`;
  const cached = branchCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) return cached.ids;

  const res = await fetchWithLabToken(env, '/client/labs', { method: 'GET' }, trace);
  if (!res.ok) {
    await cancelUnreadBody(res);
    logTrace('error', 'upstream.labs_failed', trace, { upstreamStatus: res.status });
    throw new Error('Unable to fetch lab branches');
  }
  const data = await safeReadJson<{ branches?: Array<{ branchID?: string }> }>(res, trace);
  if (!data) throw new Error('Invalid JSON from Flabs branches');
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

    const trace: RequestTrace = {
      requestId: sanitizeRequestId(request.headers.get('X-Request-ID')),
      traceparent: sanitizeTraceparent(request.headers.get('traceparent')),
      route: path,
      startedAt: nowMs(),
      upstreamMs: 0,
    };
    const origin = request.headers.get('Origin') || '';
    const isAllowedOrigin =
      origin === requestUrl.origin ||
      DEFAULT_ALLOWED_ORIGINS.has(origin) ||
      (env.ALLOW_LOCAL_ORIGINS === 'true' && LOCAL_ALLOWED_ORIGINS.has(origin));
    const corsOrigin = isAllowedOrigin ? origin : 'https://sawariyadiagnostics.com';

    const corsHeaders: Record<string, string> = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin',
    };

    const respond = (payload: unknown, status: number, extraHeaders?: Record<string, string>) =>
      jsonResponse(payload, status, withObservabilityHeaders(corsHeaders, trace, extraHeaders));

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: withObservabilityHeaders(corsHeaders, trace) });
    }

    if (
      (request.method === 'GET' || request.method === 'HEAD') &&
      (path.endsWith('/api/reports/health') || path === '/health')
    ) {
      if (request.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: withObservabilityHeaders(corsHeaders, trace, { 'Content-Type': 'application/json' }),
        });
      }
      return respond(
        {
          ok: true,
          configured: Boolean(env.FLABS_CLIENT_ID && env.FLABS_CLIENT_SECRET),
          kvBound: Boolean(env.REPORT_STATE),
        },
        200,
      );
    }

    if (request.method !== 'POST') {
      return respond({ error: 'Method not allowed.' }, 405);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const ipLimit = checkWindowLimit(ipGeneralAttempts, clientIp, MAX_IP_REQUESTS, IP_WINDOW_MS);
    if (!ipLimit.allowed) {
      return respond(
        { error: 'Too many requests. Please wait 10 minutes or contact lab reception on WhatsApp.' },
        429,
        { 'Retry-After': String(ipLimit.retryAfterSec) },
      );
    }

    if (!env.FLABS_CLIENT_ID || !env.FLABS_CLIENT_SECRET) {
      return respond(
        { error: 'Online report service is not configured. Please contact lab reception directly.' },
        503,
      );
    }

    const base = getValidatedFlabsBaseUrl(env);
    if (!base) {
      logTrace('error', 'config.invalid_base_url', trace, { status: 503 });
      return respond(
        { error: 'Online report service is not configured. Please contact lab reception directly.' },
        503,
      );
    }

    const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return respond({ error: 'Content-Type must be application/json.' }, 415);
    }

    const contentLength = Number(request.headers.get('Content-Length') || '0');
    if (contentLength > MAX_BODY_BYTES) {
      return respond({ error: 'Request payload too large.' }, 413);
    }

    let body: Record<string, unknown>;
    try {
      const rawBody = await request.text();
      if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
        return respond({ error: 'Request payload too large.' }, 413);
      }
      const parsed: unknown = rawBody ? JSON.parse(rawBody) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return respond({ error: 'Invalid JSON request payload.' }, 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return respond({ error: 'Invalid JSON request payload.' }, 400);
    }

    try {
      // 1. Request OTP
      if (path.endsWith('/otp/request')) {
        const mobile = normalizeIndianMobile(typeof body.mobile === 'string' ? body.mobile : '');
        if (!/^[6-9]\d{9}$/.test(mobile)) {
          return respond({ error: 'Please enter a valid 10-digit Indian mobile number.' }, 400);
        }

        const cooldownKey = `${base}:${mobile}`;
        const kvCooldownKey = `cool:${await sha256Hex(cooldownKey)}`;
        const lastSentAt = mobileCooldowns.get(cooldownKey);
        const kvCooling = await safeKvGet(env.REPORT_STATE, kvCooldownKey, trace);
        const inMemCooling = Boolean(lastSentAt && Date.now() - lastSentAt < OTP_COOLDOWN_MS);
        if (kvCooling || inMemCooling) {
          const retryAfterSec =
            inMemCooling && lastSentAt
              ? Math.max(1, Math.ceil((OTP_COOLDOWN_MS - (Date.now() - lastSentAt)) / 1000))
              : Math.ceil(OTP_COOLDOWN_MS / 1000);
          return respond(
            { error: 'Please wait 60 seconds before requesting another OTP.' },
            429,
            { 'Retry-After': String(retryAfterSec) },
          );
        }

        const otpLimit = checkWindowLimit(ipOtpAttempts, `${base}:${clientIp}`, MAX_IP_OTP_REQUESTS, IP_WINDOW_MS);
        if (!otpLimit.allowed) {
          return respond(
            { error: 'Too many OTP requests. Please wait 10 minutes or contact lab reception.' },
            429,
            { 'Retry-After': String(otpLimit.retryAfterSec) },
          );
        }

        const upstream = await fetchWithLabToken(
          env,
          '/client/patient/getLoginOTP',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contact: mobile }),
          },
          trace,
        );

        const retryAfter = { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) };
        if (!upstream.ok) {
          const detail = await safeReadErrorDetail(upstream);
          const status = upstream.status === 400 ? 400 : 502;
          logTrace(upstream.status >= 500 ? 'error' : 'warn', 'upstream.otp_request_failed', trace, { status, upstreamStatus: upstream.status });
          if (upstream.status >= 500) {
            return respond({ error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' }, 502, retryAfter);
          }
          return respond({ error: detail || 'Could not send verification OTP for this mobile number.' }, status, status === 502 ? retryAfter : undefined);
        }

        const data = await safeReadJson<{ otpToken?: string }>(upstream, trace);
        if (!data?.otpToken) {
          logTrace('error', 'upstream.otp_missing_token', trace, { status: 502, upstreamStatus: upstream.status });
          return respond({ error: 'Upstream service returned an incomplete OTP response.' }, 502, retryAfter);
        }

        pruneMap(mobileCooldowns);
        mobileCooldowns.set(cooldownKey, Date.now());
        await safeKvPut(env.REPORT_STATE, kvCooldownKey, '1', 60, trace);
        return respond({ otpToken: data.otpToken, expiresInSec: 600, cooldownSec: 60 }, 200);
      }

      // 2. Verify OTP
      if (path.endsWith('/otp/verify')) {
        const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
        const otpToken = typeof body.otpToken === 'string' ? body.otpToken.trim() : '';
        if (!/^\d{4,6}$/.test(otp) || !otpToken) {
          return respond({ error: 'Please enter the 4-digit OTP you received.' }, 400);
        }

        const tokenDigest = await sha256Hex(otpToken);
        const kvUsedKey = `used:${tokenDigest}`;
        const kvFailKey = `fail:${tokenDigest}`;

        if (usedOtpTokens.has(otpToken) || (await safeKvGet(env.REPORT_STATE, kvUsedKey, trace)) === '1') {
          return respond(
            { error: 'This OTP session has already been used. Please request a new OTP.' },
            401,
          );
        }

        const kvFails = Number((await safeKvGet(env.REPORT_STATE, kvFailKey, trace)) || '0');
        const priorFailures = Math.max(otpFailureCounts.get(otpToken) || 0, Number.isFinite(kvFails) ? kvFails : 0);
        if (priorFailures >= MAX_WRONG_OTP_ATTEMPTS) {
          return respond(
            { error: 'Too many incorrect OTP attempts. Please request a new OTP.' },
            429,
            { 'Retry-After': String(OTP_LOCKOUT_RETRY_AFTER_SEC) },
          );
        }

        const upstream = await fetchWithLabToken(
          env,
          '/client/patient/verifyLoginOTP',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ otp, otpToken }),
          },
          trace,
        );

        const retryAfter = { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) };
        if (!upstream.ok) {
          const detail = await safeReadErrorDetail(upstream);
          if (upstream.status === 401) {
            logTrace('warn', 'upstream.otp_verify_failed', trace, { status: 401, upstreamStatus: upstream.status });
            return respond({ error: 'Verification session expired or invalid. Please request a new OTP.' }, 401);
          }
          if (upstream.status === 400) {
            const nextFails = priorFailures + 1;
            pruneMap(otpFailureCounts);
            otpFailureCounts.set(otpToken, nextFails);
            await safeKvPut(env.REPORT_STATE, kvFailKey, String(nextFails), 600, trace);
            logTrace('warn', 'upstream.otp_verify_failed', trace, { status: 400, upstreamStatus: upstream.status });
            return respond({ error: detail || 'Invalid OTP. Please check the code and try again.' }, 400);
          }
          logTrace('error', 'upstream.otp_verify_failed', trace, { status: 502, upstreamStatus: upstream.status });
          return respond({ error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' }, 502, retryAfter);
        }

        const data = await safeReadJson<{ patientToken?: string }>(upstream, trace);
        if (!data?.patientToken) {
          logTrace('error', 'upstream.verify_missing_token', trace, { status: 502, upstreamStatus: upstream.status });
          return respond({ error: 'Missing patient verification token from lab system.' }, 502, retryAfter);
        }

        pruneSet(usedOtpTokens);
        usedOtpTokens.add(otpToken);
        otpFailureCounts.delete(otpToken);
        await safeKvPut(env.REPORT_STATE, kvUsedKey, '1', 600, trace);

        return respond({ patientToken: data.patientToken, expiresInSec: 1800 }, 200);
      }

      // 3. List Patient Reports across active branches
      if (path.endsWith('/reports/list') || path.endsWith('/reports')) {
        const patientToken = typeof body.patientToken === 'string' ? body.patientToken.trim() : '';
        if (!patientToken) {
          return respond({ error: 'Verification session is required.' }, 400);
        }

        const branchIds = await resolveBranchIds(env, trace);
        const settledBranches = await Promise.allSettled(
          branchIds.map(async (labId) => {
            const res = await fetchWithLabToken(
              env,
              `/client/patient/getReports?labID=${encodeURIComponent(labId)}`,
              {
                method: 'GET',
                headers: { 'patient-authorization': `Bearer ${patientToken}` },
              },
              trace,
            );
            return { labId, res };
          }),
        );

        const branchResponses: Array<{ labId: string; res: Response }> = [];
        for (const outcome of settledBranches) {
          if (outcome.status === 'fulfilled') {
            branchResponses.push(outcome.value);
            if (!outcome.value.res.ok && outcome.value.res.status !== 401) {
              logTrace('warn', 'upstream.branch_reports_failed', trace, {
                upstreamStatus: outcome.value.res.status,
              });
            }
          } else {
            logTrace('warn', 'upstream.branch_reports_error', trace, {
              errorName: safeErrorName(outcome.reason),
            });
          }
        }

        const allFailed = branchResponses.every((r) => !r.res.ok);
        const unauthorized = branchResponses.find((r) => r.res.status === 401);
        if (unauthorized && allFailed) {
          logTrace('warn', 'upstream.reports_unauthorized', trace, { status: 401, upstreamStatus: 401 });
          return respond({ error: 'Your report session expired. Please verify your mobile number again.' }, 401);
        }

        if (allFailed) {
          logTrace('error', 'upstream.reports_failed', trace, { status: 502, upstreamStatus: branchResponses[0]?.res.status });
          return respond({ error: 'Unable to fetch reports right now. Please contact lab reception on WhatsApp or phone.' }, 502, { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) });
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
          if (!res.ok) {
            await cancelUnreadBody(res);
            continue;
          }
          const payload = await safeReadJson<unknown>(res, trace);
          if (!payload) continue;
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
        return respond({ reports: normalized }, 200);
      }

      // 4. Stream Verified PDF Report via HMAC-signed fileToken
      if (path.endsWith('/reports/file') || path.endsWith('/file')) {
        const fileToken = typeof body.fileToken === 'string' ? body.fileToken.trim() : '';
        if (!fileToken) {
          return respond({ error: 'Missing report download token.' }, 400);
        }

        const reportUrl = await verifyFileToken(fileToken, env.FLABS_CLIENT_SECRET);
        if (!reportUrl || !isAllowedReportUrl(reportUrl, env)) {
          return respond(
            { error: 'Download link expired or invalid. Please refresh your reports list.' },
            401,
          );
        }

        const pdfRes = await timedFetch(reportUrl, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(15_000) }, trace);
        const retryAfter = { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) };
        if (!pdfRes.ok) {
          await cancelUnreadBody(pdfRes);
          logTrace('error', 'upstream.pdf_failed', trace, { status: 502, upstreamStatus: pdfRes.status });
          return respond({ error: 'Unable to load PDF report from storage. Please contact lab reception.' }, 502, retryAfter);
        }

        const pdfBytes = await readPdfBytesCapped(pdfRes, MAX_PDF_BYTES);
        if (!pdfBytes) {
          logTrace('error', 'upstream.pdf_too_large', trace, { status: 502, upstreamStatus: pdfRes.status });
          return respond({ error: 'PDF report exceeds maximum allowed size. Please contact lab reception.' }, 502, retryAfter);
        }
        const header = new TextDecoder().decode(new Uint8Array(pdfBytes, 0, Math.min(5, pdfBytes.byteLength)));
        if (header !== '%PDF-') {
          logTrace('error', 'upstream.pdf_invalid', trace, { status: 502, upstreamStatus: pdfRes.status });
          return respond({ error: 'Invalid PDF response from report storage. Please contact lab reception.' }, 502, retryAfter);
        }

        const filename = sanitizeFilename(body.filename, new Date().toISOString().slice(0, 10));
        return new Response(pdfBytes, {
          status: 200,
          headers: withObservabilityHeaders(corsHeaders, trace, {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${filename}"`,
          }),
        });
      }

      return respond({ error: 'Unknown report route.' }, 404);
    } catch (err) {
      const timedOut = isTimeoutError(err);
      const status = timedOut ? 504 : 502;
      logTrace('error', timedOut ? 'upstream.timeout' : 'upstream.error', trace, {
        status,
        errorName: safeErrorName(err),
      });
      return respond(
        {
          error: timedOut
            ? 'Lab report service timed out. Please try again shortly or contact our desk on WhatsApp or phone.'
            : 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.',
        },
        status,
        { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) },
      );
    }
  },
};
