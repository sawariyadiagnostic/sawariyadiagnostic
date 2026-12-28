/**
 * Shared Cloudflare Worker primitives for Sawariya Flabs integrations:
 * Auth token caching, branch discovery, HMAC token signing, KV state, and tracing.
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
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
  FLABS_WEBHOOK_TOKEN?: string;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  REPORT_STATE?: ReportKvStore;
}

export interface FlabsBranch {
  branchID: string;
  name: string;
  contact?: number;
  address?: string;
  serviceablePincodes: string[];
}

export interface BookingSnapshot {
  leadId: string;
  preBookingID?: string;
  crmUniqueID?: string;
  integratorID: string;
  branchID: string;
  bookingType: string;
  bookingStatus: string;
  preferredDate?: string;
  preferredSlot?: string;
  scheduledAt: string;
  billID?: string;
  phleboStatus?: string | null;
  phlebotomist?: { name: string; contact?: number } | null;
  reportReady?: boolean;
  lastEventType?: string;
  updatedAt: string;
}

export type LogLevel = 'info' | 'warn' | 'error';

export interface RequestTrace {
  requestId: string;
  traceparent: string | null;
  route: string;
  startedAt: number;
  upstreamMs: number;
}

export type RespondFn = (
  payload: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
) => Response;

export const DEFAULT_FLABS_BASE_URL = 'https://v2.flabs.in';
export const UPSTREAM_RETRY_AFTER_SEC = 5;
const MAX_MAP_ENTRIES = 1000;
const REQUEST_ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const TRACEPARENT_RE = /^(?!00-0{32}-)(?!.*-0{16}-)00-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}$/i;

const labTokenCache = new Map<string, { token: string; expiresAt: number }>();
const branchCache = new Map<string, { branches: FlabsBranch[]; expiresAt: number }>();

export function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function sanitizeRequestId(raw: string | null): string {
  const trimmed = raw?.trim() || '';
  return REQUEST_ID_RE.test(trimmed) ? trimmed : crypto.randomUUID();
}

export function sanitizeTraceparent(raw: string | null): string | null {
  const trimmed = raw?.trim() || '';
  return TRACEPARENT_RE.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function safeErrorName(err: unknown): string {
  if (err instanceof Error && err.name) return err.name.slice(0, 64);
  if (err && typeof err === 'object' && typeof (err as { name?: unknown }).name === 'string') {
    return ((err as { name: string }).name || 'Error').slice(0, 64);
  }
  return 'UnknownError';
}

export function isTimeoutError(err: unknown): boolean {
  const name = safeErrorName(err);
  return name === 'TimeoutError' || name === 'AbortError';
}

export function logTrace(
  level: LogLevel,
  event: string,
  trace: RequestTrace,
  extra?: { status?: number; upstreamStatus?: number; errorName?: string },
): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    service: 'lis-report-proxy',
    event,
    requestId: trace.requestId,
    route: trace.route,
    durationMs: Math.round(Math.max(0, nowMs() - trace.startedAt)),
    ...(extra?.status !== undefined ? { status: extra.status } : {}),
    ...(extra?.upstreamStatus !== undefined ? { upstreamStatus: extra.upstreamStatus } : {}),
    ...(extra?.errorName !== undefined ? { errorName: extra.errorName } : {}),
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

export function buildTraceHeaders(trace: RequestTrace): Record<string, string> {
  return trace.traceparent
    ? { 'X-Request-ID': trace.requestId, traceparent: trace.traceparent }
    : { 'X-Request-ID': trace.requestId };
}

export function withObservabilityHeaders(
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

export async function timedFetch(
  input: string,
  init: RequestInit,
  trace: RequestTrace,
): Promise<Response> {
  const t0 = nowMs();
  try {
    return await fetch(input, init);
  } finally {
    trace.upstreamMs += Math.max(0, nowMs() - t0);
  }
}

export function pruneMap<K, V>(map: Map<K, V>): void {
  if (map.size < MAX_MAP_ENTRIES) return;
  const oldestKey = map.keys().next().value;
  if (oldestKey !== undefined) map.delete(oldestKey);
}

export function pruneSet<T>(set: Set<T>): void {
  if (set.size < MAX_MAP_ENTRIES) return;
  const evictCount = Math.max(1, Math.floor(MAX_MAP_ENTRIES * 0.1));
  let removed = 0;
  for (const key of set) {
    set.delete(key);
    removed += 1;
    if (removed >= evictCount) break;
  }
}

export function checkWindowLimit(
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
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((record.resetAt - now) / 1000)),
    };
  }
  record.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function normalizeIndianMobile(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

export async function safeKvGet(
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

export async function safeKvPut(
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
    logTrace('warn', 'kv.write_failed', trace, { errorName: safeErrorName(err) });
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function getSigningKey(purpose: string, secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`${purpose}:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signHmacPayload(
  purpose: string,
  data: Record<string, unknown>,
  secret: string,
  ttlMs: number,
): Promise<string> {
  const payload = JSON.stringify({ ...data, exp: Date.now() + ttlMs });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const key = await getSigningKey(purpose, secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyHmacPayload<T extends object>(
  purpose: string,
  token: string,
  secret: string,
): Promise<T | null> {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  try {
    const key = await getSigningKey(purpose, secret);
    const sigBytes = fromBase64Url(parts[1]);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      new TextEncoder().encode(parts[0]),
    );
    if (!ok) return null;
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0]))) as T & {
      exp?: unknown;
    };
    if (typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function cancelUnreadBody(res: Response): Promise<void> {
  try {
    await res.body?.cancel();
  } catch {
    // Ignore stream cancellation failures
  }
}

export async function safeReadJson<T>(res: Response, trace: RequestTrace): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    logTrace('warn', 'upstream.invalid_json', trace, { status: 502, upstreamStatus: res.status });
    return null;
  }
}

export async function safeReadErrorDetail(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return '';
  let detail = '';
  try {
    const parsed = JSON.parse(text) as { error?: { details?: string } | string; message?: string };
    if (typeof parsed.error === 'object' && parsed.error?.details) detail = parsed.error.details;
    else if (typeof parsed.error === 'string' && parsed.error) detail = parsed.error;
    else if (typeof parsed.message === 'string' && parsed.message) detail = parsed.message;
  } catch {
    if (!text.trimStart().startsWith('<')) detail = text.trim().slice(0, 160);
  }
  if (detail && /Bearer\s+|amazonaws\.com|https?:\/\//i.test(detail)) return '';
  return detail;
}

export function getValidatedFlabsBaseUrl(env: Env): string | null {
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

export function getFlabsBaseUrl(env: Env): string {
  const base = getValidatedFlabsBaseUrl(env);
  if (!base) throw new Error('Invalid FLABS_BASE_URL');
  return base;
}

export async function getFlabsLabToken(
  env: Env,
  trace: RequestTrace,
  forceRefresh = false,
): Promise<string> {
  const base = getFlabsBaseUrl(env);
  const cacheKey = `${base}:${env.FLABS_CLIENT_ID}`;
  const cached = labTokenCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) return cached.token;
  const res = await timedFetch(
    `${base}/client/auth/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildTraceHeaders(trace) },
      body: JSON.stringify({ clientID: env.FLABS_CLIENT_ID, clientSecret: env.FLABS_CLIENT_SECRET }),
      signal: AbortSignal.timeout(10_000),
    },
    trace,
  );
  if (!res.ok) {
    await cancelUnreadBody(res);
    logTrace('error', 'upstream.auth_failed', trace, { upstreamStatus: res.status });
    throw new Error(`Lab auth failed (${res.status})`);
  }
  const data = await safeReadJson<{ authToken?: string; token?: string; expiresIn?: number }>(
    res,
    trace,
  );
  const token = data?.authToken || data?.token;
  if (!token) throw new Error('Missing Flabs authToken');
  const ttlMs = Math.max(60_000, ((data?.expiresIn || 600) - 60) * 1000);
  pruneMap(labTokenCache);
  labTokenCache.set(cacheKey, { token, expiresAt: Date.now() + ttlMs });
  return token;
}

export async function fetchWithLabToken(
  env: Env,
  path: string,
  init: { method: 'GET' | 'POST' | 'PUT'; headers?: Record<string, string>; body?: string },
  trace: RequestTrace,
): Promise<Response> {
  const base = getFlabsBaseUrl(env);
  let labToken = await getFlabsLabToken(env, trace, false);
  let res = await timedFetch(
    `${base}${path}`,
    {
      method: init.method,
      headers: { Authorization: `Bearer ${labToken}`, ...buildTraceHeaders(trace), ...init.headers },
      body: init.body,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    },
    trace,
  );
  if (res.status === 401) {
    await cancelUnreadBody(res);
    labToken = await getFlabsLabToken(env, trace, true);
    res = await timedFetch(
      `${base}${path}`,
      {
        method: init.method,
        headers: {
          Authorization: `Bearer ${labToken}`,
          ...buildTraceHeaders(trace),
          ...init.headers,
        },
        body: init.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(10_000),
      },
      trace,
    );
  }
  return res;
}

export async function resolveBranches(env: Env, trace: RequestTrace): Promise<FlabsBranch[]> {
  const base = getFlabsBaseUrl(env);
  const cacheKey = `${base}:${env.FLABS_CLIENT_ID}`;
  const cached = branchCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) return cached.branches;

  const res = await fetchWithLabToken(env, '/client/labs', { method: 'GET' }, trace);
  if (!res.ok) {
    await cancelUnreadBody(res);
    logTrace('error', 'upstream.labs_failed', trace, { upstreamStatus: res.status });
    throw new Error('Unable to fetch lab branches');
  }
  const data = await safeReadJson<{ branches?: Array<Partial<FlabsBranch>> }>(res, trace);
  const branches: FlabsBranch[] = (data?.branches || [])
    .filter((b): b is Partial<FlabsBranch> & { branchID: string } => typeof b.branchID === 'string' && Boolean(b.branchID.trim()))
    .map((b) => ({
      branchID: b.branchID.trim(),
      name: typeof b.name === 'string' ? b.name.trim() : 'Sawariya Diagnostic Lab',
      ...(typeof b.contact === 'number' ? { contact: b.contact } : {}),
      ...(typeof b.address === 'string' ? { address: b.address.trim() } : {}),
      serviceablePincodes: Array.isArray(b.serviceablePincodes)
        ? b.serviceablePincodes.map((p) => String(p).trim()).filter(Boolean)
        : [],
    }));
  if (!branches.length) throw new Error('No active lab branches returned');
  pruneMap(branchCache);
  branchCache.set(cacheKey, { branches, expiresAt: Date.now() + 15 * 60_000 });
  return branches;
}

export const MAIN_BRANCH_ID = '68c2b27bef5480d06eccd24d';

export async function resolveBranchIds(env: Env, trace: RequestTrace): Promise<string[]> {
  if (env.FLABS_LAB_IDS?.trim()) {
    return env.FLABS_LAB_IDS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const branches = await resolveBranches(env, trace);
  return branches.map((b) => b.branchID);
}

/** Returns Sawariya Diagnostic Lab main branch first unless overridden by FLABS_LAB_IDS. */
export async function resolvePrimaryBranchId(env: Env, trace: RequestTrace): Promise<string> {
  const ids = await resolveBranchIds(env, trace);
  return ids.includes(MAIN_BRANCH_ID) ? MAIN_BRANCH_ID : ids[0];
}

export async function parseJsonBody(
  request: Request,
  maxBytes: number,
): Promise<{ body?: Record<string, unknown>; errorStatus?: number; errorMessage?: string }> {
  const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return { errorStatus: 415, errorMessage: 'Content-Type must be application/json.' };
  }
  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (contentLength > maxBytes) {
    return { errorStatus: 413, errorMessage: 'Request payload too large.' };
  }
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > maxBytes) {
      return { errorStatus: 413, errorMessage: 'Request payload too large.' };
    }
    const parsed: unknown = rawBody ? JSON.parse(rawBody) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { errorStatus: 400, errorMessage: 'Invalid JSON request payload.' };
    }
    return { body: parsed as Record<string, unknown> };
  } catch {
    return { errorStatus: 400, errorMessage: 'Invalid JSON request payload.' };
  }
}
