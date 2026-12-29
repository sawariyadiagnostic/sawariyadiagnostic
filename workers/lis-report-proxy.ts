/**
 * Cloudflare Worker: Sawariya Diagnostic Flabs API Proxy & Webhook Router.
 * Keeps all Flabs credentials, Turnstile secrets, and webhook tokens strictly server-side.
 */

import {
  type Env,
  type RequestTrace,
  UPSTREAM_RETRY_AFTER_SEC,
  cancelUnreadBody,
  checkWindowLimit,
  fetchWithLabToken,
  getValidatedFlabsBaseUrl,
  isTimeoutError,
  logTrace,
  normalizeIndianMobile,
  nowMs,
  parseJsonBody,
  pruneMap,
  pruneSet,
  resolveBranchIds,
  safeErrorName,
  safeKvGet,
  safeKvPut,
  safeReadErrorDetail,
  safeReadJson,
  sanitizeRequestId,
  sanitizeTraceparent,
  sha256Hex,
  signHmacPayload,
  timedFetch,
  verifyHmacPayload,
  withObservabilityHeaders,
} from './flabs-shared';
import { handleCrmRequest } from './flabs-crm';
import { handleFlabsWebhook } from './flabs-webhooks';
import { verifyTurnstileToken } from './turnstile';

export type { Env, ReportKvStore } from './flabs-shared';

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

const DEFAULT_REPORT_PREFIX = 'https://flabs-lab.s3.ap-south-1.amazonaws.com/report/';
const REPORT_FILE_PURPOSE = 'sawariya-report-file-v1';
const MAX_BODY_BYTES = 2048;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const OTP_COOLDOWN_MS = 60_000;
const IP_WINDOW_MS = 10 * 60_000;
const MAX_IP_OTP_REQUESTS = 5;
const MAX_IP_REQUESTS = 30;
const MAX_WRONG_OTP_ATTEMPTS = 5;
const FILE_TOKEN_TTL_MS = 15 * 60_000;
const OTP_LOCKOUT_RETRY_AFTER_SEC = 600;
const AUDIT_LOG_TTL_SEC = 365 * 24 * 60 * 60;

async function recordComplianceAuditEvent(
  env: Env,
  trace: RequestTrace,
  event: 'audit.otp_request' | 'audit.otp_verify' | 'audit.reports_list' | 'audit.report_download',
  clientIp: string,
  subjectRaw: string,
  outcome: 'success' | 'rejected' | 'error',
  status: number,
): Promise<void> {
  try {
    const ipHash = (await sha256Hex(clientIp || 'unknown')).slice(0, 16);
    const subjectHash = subjectRaw ? (await sha256Hex(subjectRaw)).slice(0, 16) : 'none';
    const ts = new Date().toISOString();
    logTrace(outcome === 'success' ? 'info' : 'warn', event, trace, { status });
    if (env.REPORT_STATE) {
      await env.REPORT_STATE.put(
        `audit:${ts.slice(0, 10)}:${trace.requestId}`,
        JSON.stringify({ ts, event, outcome, status, ipHash, subjectHash }),
        { expirationTtl: AUDIT_LOG_TTL_SEC },
      );
    }
  } catch {
    // Non-blocking audit trail write
  }
}

const ipGeneralAttempts = new Map<string, { count: number; resetAt: number }>();
const ipOtpAttempts = new Map<string, { count: number; resetAt: number }>();
const mobileCooldowns = new Map<string, number>();
const otpFailureCounts = new Map<string, number>();
const usedOtpTokens = new Set<string>();

function isAllowedReportUrl(rawUrl: string, env: Env): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const raw = env.ALLOWED_REPORT_PREFIXES?.trim();
  const prefixes = raw
    ? raw
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    : [DEFAULT_REPORT_PREFIX];
  return prefixes.some((prefix) => rawUrl.startsWith(prefix));
}

async function readPdfBytesCapped(pdfRes: Response, maxBytes: number): Promise<ArrayBuffer | null> {
  const rawLength = pdfRes.headers.get('Content-Length');
  if (rawLength !== null && rawLength.trim() !== '') {
    const declared = Number(rawLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await cancelUnreadBody(pdfRes);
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

function buildSecurityHeaders(request: Request, requestUrl: URL, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const isAllowedOrigin =
    origin === requestUrl.origin ||
    DEFAULT_ALLOWED_ORIGINS.has(origin) ||
    (env.ALLOW_LOCAL_ORIGINS === 'true' && LOCAL_ALLOWED_ORIGINS.has(origin));
  const corsOrigin = isAllowedOrigin ? origin : 'https://sawariyadiagnostics.com';

  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, OPTIONS',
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
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const requestUrl = new URL(request.url);
    const path = requestUrl.pathname;

    if (env.ASSETS && !path.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const trace: RequestTrace = {
      requestId: sanitizeRequestId(request.headers.get('X-Request-ID')),
      traceparent: sanitizeTraceparent(request.headers.get('traceparent')),
      route: path,
      startedAt: nowMs(),
      upstreamMs: 0,
    };

    const corsHeaders = buildSecurityHeaders(request, requestUrl, env);
    const respond = (payload: unknown, status: number, extraHeaders?: Record<string, string>) =>
      new Response(JSON.stringify(payload), {
        status,
        headers: {
          ...withObservabilityHeaders(corsHeaders, trace, extraHeaders),
          'Content-Type': 'application/json',
        },
      });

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

    try {
      // Server-to-server Flabs webhooks authenticate via shared secret instead of browser IP throttling
      if (path.startsWith('/api/webhooks/flabs')) {
        return await handleFlabsWebhook({ request, requestUrl, env, trace, respond });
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

      if (!env.FLABS_CLIENT_ID || !env.FLABS_CLIENT_SECRET || !getValidatedFlabsBaseUrl(env)) {
        if (!env.FLABS_CLIENT_ID || !env.FLABS_CLIENT_SECRET) {
          logTrace('error', 'config.missing_credentials', trace, { status: 503 });
        } else {
          logTrace('error', 'config.invalid_base_url', trace, { status: 503 });
        }
        return respond(
          { error: 'Online report service is not configured. Please contact lab reception directly.' },
          503,
        );
      }

      if (path.startsWith('/api/crm/')) {
        return await handleCrmRequest({ request, requestUrl, env, trace, clientIp, respond });
      }

      if (request.method !== 'POST') {
        return respond({ error: 'Method not allowed.' }, 405);
      }

      const parsedBody = await parseJsonBody(request, MAX_BODY_BYTES);
      if (!parsedBody.body) {
        return respond({ error: parsedBody.errorMessage }, parsedBody.errorStatus || 400);
      }
      const body = parsedBody.body;
      const base = getValidatedFlabsBaseUrl(env)!;

      // 1. Request OTP (protected by Turnstile when TURNSTILE_SECRET is configured)
      if (path.endsWith('/otp/request')) {
        const mobile = normalizeIndianMobile(typeof body.mobile === 'string' ? body.mobile : '');
        if (!/^[6-9]\d{9}$/.test(mobile)) {
          return respond({ error: 'Please enter a valid 10-digit Indian mobile number.' }, 400);
        }

        const turnstile = await verifyTurnstileToken({
          token: body.turnstileToken,
          expectedAction: 'otp_request',
          clientIp,
          env,
          trace,
        });
        if (!turnstile.verified) {
          return respond({ error: turnstile.error || 'Verification failed.' }, 403);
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
          logTrace(upstream.status >= 500 ? 'error' : 'warn', 'upstream.otp_request_failed', trace, {
            status,
            upstreamStatus: upstream.status,
          });
          if (upstream.status >= 500) {
            return respond(
              { error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' },
              502,
              retryAfter,
            );
          }
          return respond(
            { error: detail || 'Could not send verification OTP for this mobile number.' },
            status,
            status === 502 ? retryAfter : undefined,
          );
        }

        const data = await safeReadJson<{ otpToken?: string }>(upstream, trace);
        if (!data?.otpToken) {
          logTrace('error', 'upstream.otp_missing_token', trace, { status: 502, upstreamStatus: upstream.status });
          return respond({ error: 'Upstream service returned an incomplete OTP response.' }, 502, retryAfter);
        }

        pruneMap(mobileCooldowns);
        mobileCooldowns.set(cooldownKey, Date.now());
        await safeKvPut(env.REPORT_STATE, kvCooldownKey, '1', 60, trace);
        await recordComplianceAuditEvent(env, trace, 'audit.otp_request', clientIp, mobile, 'success', 200);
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
          return respond({ error: 'This OTP session has already been used. Please request a new OTP.' }, 401);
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
          return respond(
            { error: 'Lab report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.' },
            502,
            retryAfter,
          );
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
        await recordComplianceAuditEvent(env, trace, 'audit.otp_verify', clientIp, tokenDigest, 'success', 200);

        return respond({ patientToken: data.patientToken, expiresInSec: 1800 }, 200);
      }

      // 3. List Patient Reports across active branches
      if (path.endsWith('/reports/list') || path.endsWith('/reports')) {
        const patientToken = typeof body.patientToken === 'string' ? body.patientToken.trim() : '';
        const patientNameMatch = typeof body.patientNameMatch === 'string' ? body.patientNameMatch.trim().toLowerCase() : '';
        if (!patientToken) {
          return respond({ error: 'Verification session is required.' }, 400);
        }

        const branchIds = await resolveBranchIds(env, trace);
        const settledBranches = await Promise.allSettled(
          branchIds.map(async (labId) => ({
            labId,
            res: await fetchWithLabToken(
              env,
              `/client/patient/getReports?labID=${encodeURIComponent(labId)}`,
              {
                method: 'GET',
                headers: { 'patient-authorization': `Bearer ${patientToken}` },
              },
              trace,
            ),
          })),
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
          logTrace('error', 'upstream.reports_failed', trace, {
            status: 502,
            upstreamStatus: branchResponses[0]?.res.status,
          });
          return respond(
            { error: 'Unable to fetch reports right now. Please contact lab reception on WhatsApp or phone.' },
            502,
            { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) },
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
          if (!res.ok) {
            await cancelUnreadBody(res);
            continue;
          }
          const payload = await safeReadJson<unknown>(res, trace);
          if (!payload) continue;
          for (const item of extractReportArray(payload)) {
            const id = typeof item._id === 'string' ? item._id.trim() : '';
            const reportUrl = typeof item.reportUrl === 'string' ? item.reportUrl.trim() : '';
            if (!reportUrl || !isAllowedReportUrl(reportUrl, env)) continue;
            const dedupeKey = id || reportUrl;
            if (seenIds.has(dedupeKey)) continue;
            seenIds.add(dedupeKey);

            const patientName = typeof item.patientName === 'string' ? item.patientName.trim() : '';
            if (patientNameMatch.length >= 2 && !patientName.toLowerCase().includes(patientNameMatch)) {
              continue;
            }

            normalized.push({
              id: dedupeKey,
              patientName,
              labName: typeof item.labName === 'string' ? item.labName.trim() : 'Sawariya Diagnostic Lab',
              reportDate: typeof item.reportDate === 'string' ? item.reportDate.trim() : '',
              tests: Array.isArray(item.tests)
                ? item.tests.map((t) => (typeof t === 'string' ? t.trim() : '')).filter(Boolean)
                : [],
              fileToken: await signHmacPayload(
                REPORT_FILE_PURPOSE,
                { u: reportUrl },
                env.FLABS_CLIENT_SECRET,
                FILE_TOKEN_TTL_MS,
              ),
            });
          }
        }

        normalized.sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
        await recordComplianceAuditEvent(env, trace, 'audit.reports_list', clientIp, patientToken, 'success', 200);
        return respond({ reports: normalized }, 200);
      }

      // 4. Stream Verified PDF Report via HMAC-signed fileToken
      if (path.endsWith('/reports/file') || path.endsWith('/file')) {
        const fileToken = typeof body.fileToken === 'string' ? body.fileToken.trim() : '';
        if (!fileToken) {
          return respond({ error: 'Missing report download token.' }, 400);
        }

        const verified = await verifyHmacPayload<{ u?: unknown }>(
          REPORT_FILE_PURPOSE,
          fileToken,
          env.FLABS_CLIENT_SECRET,
        );
        const reportUrl = typeof verified?.u === 'string' ? verified.u : '';
        if (!reportUrl || !isAllowedReportUrl(reportUrl, env)) {
          return respond({ error: 'Download link expired or invalid. Please refresh your reports list.' }, 401);
        }

        const pdfRes = await timedFetch(
          reportUrl,
          { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(15_000) },
          trace,
        );
        const retryAfter = { 'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC) };
        if (!pdfRes.ok) {
          await cancelUnreadBody(pdfRes);
          logTrace('error', 'upstream.pdf_failed', trace, { status: 502, upstreamStatus: pdfRes.status });
          return respond(
            { error: 'Unable to load PDF report from storage. Please contact lab reception.' },
            502,
            retryAfter,
          );
        }

        const pdfBytes = await readPdfBytesCapped(pdfRes, MAX_PDF_BYTES);
        if (!pdfBytes) {
          logTrace('error', 'upstream.pdf_too_large', trace, { status: 502, upstreamStatus: pdfRes.status });
          return respond(
            { error: 'PDF report exceeds maximum allowed size. Please contact lab reception.' },
            502,
            retryAfter,
          );
        }
        const header = new TextDecoder().decode(new Uint8Array(pdfBytes, 0, Math.min(5, pdfBytes.byteLength)));
        if (header !== '%PDF-') {
          logTrace('error', 'upstream.pdf_invalid', trace, { status: 502, upstreamStatus: pdfRes.status });
          return respond(
            { error: 'Invalid PDF response from report storage. Please contact lab reception.' },
            502,
            retryAfter,
          );
        }

        const filename = sanitizeFilename(body.filename, new Date().toISOString().slice(0, 10));
        await recordComplianceAuditEvent(env, trace, 'audit.report_download', clientIp, reportUrl, 'success', 200);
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
