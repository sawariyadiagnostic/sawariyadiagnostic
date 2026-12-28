/**
 * Server-side Cloudflare Turnstile verification (fail-closed when configured).
 */

import { type Env, type RequestTrace, logTrace, timedFetch } from './flabs-shared';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const DEFAULT_TURNSTILE_HOSTNAMES = ['sawariyadiagnostics.com', 'www.sawariyadiagnostics.com'];

interface TurnstileVerifyResult {
  verified: boolean;
  skipped?: boolean;
  error?: string;
}

function getAllowedHostnames(env: Env): Set<string> {
  const configured = (env.TURNSTILE_HOSTNAMES || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  const hosts = configured.length > 0 ? configured : DEFAULT_TURNSTILE_HOSTNAMES;
  if (env.ALLOW_LOCAL_ORIGINS === 'true') {
    return new Set([...hosts, 'localhost', '127.0.0.1']);
  }
  return new Set(hosts);
}

/** Validates a Turnstile response token when TURNSTILE_SECRET is configured. */
export async function verifyTurnstileToken(params: {
  token: unknown;
  expectedAction: string;
  clientIp: string;
  env: Env;
  trace: RequestTrace;
}): Promise<TurnstileVerifyResult> {
  const secret = params.env.TURNSTILE_SECRET?.trim();
  if (!secret) return { verified: true, skipped: true };

  const token = typeof params.token === 'string' ? params.token.trim() : '';
  if (!token || token.length > 2048) {
    return { verified: false, error: 'Please complete the human verification challenge first.' };
  }

  const allowedHosts = getAllowedHostnames(params.env);
  const form = new URLSearchParams({ secret, response: token });
  if (params.clientIp && params.clientIp !== 'unknown') {
    form.set('remoteip', params.clientIp);
  }

  try {
    const res = await timedFetch(
      TURNSTILE_VERIFY_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: AbortSignal.timeout(10_000),
      },
      params.trace,
    );
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      logTrace('warn', 'turnstile.upstream_error', params.trace, { upstreamStatus: res.status });
      return { verified: false, error: 'Human verification check failed. Please retry.' };
    }
    const result = (await res.json()) as {
      success?: unknown;
      action?: unknown;
      hostname?: unknown;
    };
    const hostOk =
      typeof result.hostname === 'string' && allowedHosts.has(result.hostname.toLowerCase());
    if (result.success !== true || result.action !== params.expectedAction || !hostOk) {
      logTrace('warn', 'turnstile.rejected', params.trace, { status: 403 });
      return { verified: false, error: 'Human verification check failed. Please try again.' };
    }
    return { verified: true };
  } catch {
    logTrace('warn', 'turnstile.network_error', params.trace, { status: 403 });
    return { verified: false, error: 'Human verification check unavailable. Please try again.' };
  }
}
