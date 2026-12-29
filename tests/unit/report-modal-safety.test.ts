import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/ui/button', () => ({ Button: () => null }));
vi.mock('@/components/ui/dialog', () => ({
  Dialog: () => null,
  DialogContent: () => null,
  DialogDescription: () => null,
  DialogTitle: () => null,
  DialogTrigger: () => null,
}));
vi.mock('@/components/ui/MetricDisplay', () => ({ MetricDisplay: () => null }));
vi.mock('@/config/site', () => ({
  siteConfig: { name: 'Sawariya Diagnostic', contact: { phone: '', email: '' } },
  telHref: () => '',
  whatsappHref: () => '',
}));
vi.mock('@/data/serviceCoverage', () => ({
  OUTSTATION_COLLECTION_POLICY: { minimumOrderInr: 1000 },
}));
vi.mock('@/lib/utils', () => ({ formatInr: (n: number) => `₹${n}` }));

import { needsCitrateTube } from '../../src/utils/clinicalMetadata';
import {
  REPORT_FETCH_TIMEOUT_MS,
  REPORT_IDLE_LOCK_MS,
  REPORT_SESSION_CHANNEL,
  createTimeoutSignal,
  formatRemainingTime,
  formatReportFetchError,
  maskMobileNumber,
  maskPatientName,
} from '../../src/utils/reportSession';

const reportModalSource = readFileSync(
  resolve(process.cwd(), 'src/components/ui/ReportDownloadModal.tsx'),
  'utf8',
);
const drawerSource = readFileSync(
  resolve(process.cwd(), 'src/components/requisition/RequisitionDrawer.tsx'),
  'utf8',
);

describe('needsCitrateTube word-boundary matching', () => {
  it('matches coagulation tests requiring a blue citrate tube', () => {
    expect(needsCitrateTube('PT/INR')).toBe(true);
    expect(needsCitrateTube('Prothrombin Time (PT / INR)')).toBe(true);
    expect(needsCitrateTube('Prothrombin Time')).toBe(true);
    expect(needsCitrateTube('APTT Coagulation Test')).toBe(true);
    expect(needsCitrateTube('D-Dimer')).toBe(true);
  });

  it('does not falsely match non-coagulation tests containing "pt"', () => {
    expect(needsCitrateTube('Leptin')).toBe(false);
    expect(needsCitrateTube('Peptic Ulcer')).toBe(false);
    expect(needsCitrateTube('Receptors')).toBe(false);
    expect(needsCitrateTube('SGPT / ALT (Liver Enzyme)')).toBe(false);
  });
});

describe('ReportDownloadModal safety helpers', () => {
  it('creates an AbortSignal with timeout fallback when AbortSignal.timeout is absent', () => {
    vi.useFakeTimers();
    const originalTimeout = AbortSignal.timeout;
    Object.defineProperty(AbortSignal, 'timeout', { value: undefined, configurable: true });
    try {
      const { signal, cleanup } = createTimeoutSignal(500);
      expect(signal.aborted).toBe(false);
      vi.advanceTimersByTime(500);
      expect(signal.aborted).toBe(true);
      expect((signal.reason as Error)?.name).toBe('TimeoutError');
      cleanup();
    } finally {
      Object.defineProperty(AbortSignal, 'timeout', { value: originalTimeout, configurable: true });
      vi.useRealTimers();
    }
  });

  it('maps timeout and abort errors to clear retry messages', () => {
    const timeoutErr = new Error('Timed out');
    timeoutErr.name = 'TimeoutError';
    expect(formatReportFetchError(timeoutErr, 'fallback')).toMatch(/timed out/i);

    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    expect(formatReportFetchError(abortErr, 'fallback')).toMatch(/timed out/i);

    expect(formatReportFetchError(new Error('Invalid OTP'), 'fallback')).toBe('Invalid OTP');
    expect(formatReportFetchError('unexpected', 'fallback')).toBe('fallback');
  });

  it('masks mobile numbers and patient names and formats session expiry countdown', () => {
    expect(maskMobileNumber('8307633852')).toBe('+91 ••••••3852');
    expect(maskMobileNumber('+91 9991941207')).toBe('+91 ••••••1207');
    expect(maskMobileNumber('12')).toBe('+91 ••••••••••');
    expect(maskPatientName('RUNA DEVI')).toBe('R••• D•••');
    expect(maskPatientName('A')).toBe('•');
    expect(maskPatientName('')).toBe('Patient');
    expect(formatRemainingTime(900)).toBe('15:00');
    expect(formatRemainingTime(65)).toBe('01:05');
    expect(formatRemainingTime(-5)).toBe('00:00');
  });

  it('wires timeout signals, BroadcastChannel lock sync, auto-lock, and accessible focus rings', () => {
    expect(REPORT_FETCH_TIMEOUT_MS).toBe(12_000);
    expect(REPORT_IDLE_LOCK_MS).toBe(15 * 60_000);
    expect(REPORT_SESSION_CHANNEL).toBe('sawariya-report-session');

    expect(reportModalSource).toContain('signal: timeout.signal');
    expect(reportModalSource).toContain('signal: verifyTimeout.signal');
    expect(reportModalSource).toContain('signal: listTimeout.signal');
    expect(reportModalSource).toContain('new BroadcastChannel(REPORT_SESSION_CHANNEL)');
    expect(reportModalSource).toContain('window.confirm(');
    expect(reportModalSource).toContain('focus-visible:ring-2');
    expect(reportModalSource).not.toMatch(/focus:outline-none/);
    expect(reportModalSource).toContain('aria-describedby="report-otp-hint"');
    expect(reportModalSource).toContain('VITE_TURNSTILE_SITE_KEY');
    expect(reportModalSource).toContain('turnstileToken');
    expect(reportModalSource).toContain('patientNameMatch');
    expect(reportModalSource).toContain('By requesting an OTP, you confirm you are the patient or authorized to access reports linked to this number.');
    expect(drawerSource).toContain('aria-modal="true"');
  });
});
