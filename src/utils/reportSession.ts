export const REPORT_FETCH_TIMEOUT_MS = 12_000;
export const REPORT_IDLE_LOCK_MS = 15 * 60_000;
export const REPORT_SESSION_CHANNEL = 'sawariya-report-session';

export function createTimeoutSignal(timeoutMs = REPORT_FETCH_TIMEOUT_MS): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return { signal: AbortSignal.timeout(timeoutMs), cleanup: () => undefined };
  }
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => {
    const timeoutError = new Error('Request timed out');
    timeoutError.name = 'TimeoutError';
    controller.abort(timeoutError);
  }, timeoutMs);
  return {
    signal: controller.signal,
    cleanup: () => globalThis.clearTimeout(timer),
  };
}

export function isTimeoutError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: unknown }).name;
  return name === 'TimeoutError' || name === 'AbortError';
}

export function formatReportFetchError(err: unknown, fallback: string): string {
  if (isTimeoutError(err)) {
    return 'Request timed out. Please check your connection and try again, or contact the lab desk.';
  }
  return err instanceof Error ? err.message : fallback;
}

export function normalizeMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

export function maskMobileNumber(raw: string): string {
  const digits = normalizeMobileInput(raw);
  if (digits.length < 4) return '+91 ••••••••••';
  return `+91 ••••••${digits.slice(-4)}`;
}

export function maskPatientName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Patient';
  return trimmed
    .split(/\s+/)
    .map((part) => (part.length <= 1 ? '•' : `${part[0]}${'•'.repeat(Math.min(3, part.length - 1))}`))
    .join(' ');
}

export function formatRemainingTime(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
