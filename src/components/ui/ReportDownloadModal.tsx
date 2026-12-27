import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileDown,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const REPORT_PROXY_BASE = (import.meta.env.VITE_REPORT_PROXY_URL || '').replace(/\/$/, '');

interface PatientReportItem {
  id: string;
  patientName: string;
  labName: string;
  reportDate: string;
  tests: string[];
  fileToken: string;
}

function normalizeMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

function formatReportDate(iso: string): { display: string; fileDate: string } {
  if (!iso) return { display: 'Recent report', fileDate: new Date().toISOString().slice(0, 10) };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { display: iso.slice(0, 10), fileDate: iso.slice(0, 10) };
  }
  const display = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
  const fileDate = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
  return { display, fileDate };
}

export function ReportDownloadModal({
  trigger,
  open,
  onOpenChange,
}: {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof open === 'boolean';
  const currentOpen = isControlled ? open : internalOpen;

  const [step, setStep] = useState<'mobile' | 'otp' | 'reports'>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [reports, setReports] = useState<PatientReportItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [resendSec, setResendSec] = useState(0);

  const whatsappUrl = whatsappHref('Hello Sawariya Diagnostic, I need help accessing a laboratory report.');
  const canShareFile = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (resendSec <= 0) return;
    const timer = window.setTimeout(() => setResendSec((sec) => Math.max(0, sec - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSec]);

  const resetSessionState = () => {
    setStep('mobile');
    setMobile('');
    setOtp('');
    setOtpToken('');
    setReports([]);
    setBusy(false);
    setDownloadingId(null);
    setErrorMsg('');
    setStatusMsg('');
    setResendSec(0);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetSessionState();
    }
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const requestOtp = async (targetMobile: string) => {
    const clean = normalizeMobileInput(targetMobile);
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`${REPORT_PROXY_BASE}/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: clean }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        otpToken?: string;
        cooldownSec?: number;
        error?: string;
      };
      if (!res.ok || !data.otpToken) {
        throw new Error(data.error || 'Could not send OTP right now. Please contact the lab desk.');
      }
      setOtpToken(data.otpToken);
      setOtp('');
      setStep('otp');
      setResendSec(data.cooldownSec || 60);
      setStatusMsg(`4-digit OTP sent to +91 ${clean}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Report service is temporarily unavailable. Please contact our desk on WhatsApp or phone.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!REPORT_PROXY_BASE) return;
    await requestOtp(mobile);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!REPORT_PROXY_BASE || !otpToken) return;
    const cleanOtp = otp.replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(cleanOtp)) {
      setErrorMsg('Please enter the 4-digit OTP sent to your mobile.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const verRes = await fetch(`${REPORT_PROXY_BASE}/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: cleanOtp, otpToken }),
      });
      const verData = (await verRes.json().catch(() => ({}))) as { patientToken?: string; error?: string };
      if (!verRes.ok || !verData.patientToken) {
        throw new Error(verData.error || 'Invalid OTP. Please check the code and try again.');
      }

      const listRes = await fetch(`${REPORT_PROXY_BASE}/reports/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientToken: verData.patientToken }),
      });
      const listData = (await listRes.json().catch(() => ({}))) as {
        reports?: PatientReportItem[];
        error?: string;
      };
      if (!listRes.ok) {
        throw new Error(listData.error || 'Could not load reports right now. Please contact the lab desk.');
      }

      setReports(Array.isArray(listData.reports) ? listData.reports : []);
      setOtp('');
      setOtpToken('');
      setStep('reports');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to complete OTP check. Please contact our desk on WhatsApp or phone.',
      );
    } finally {
      setBusy(false);
    }
  };

  const fetchPdfBlob = async (report: PatientReportItem): Promise<{ blob: Blob; filename: string }> => {
    const { fileDate } = formatReportDate(report.reportDate);
    const filename = `Sawariya-Report-${fileDate}.pdf`;
    const res = await fetch(`${REPORT_PROXY_BASE}/reports/file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileToken: report.fileToken, filename }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || 'Unable to download PDF right now.');
    }
    const blob = await res.blob();
    return { blob, filename };
  };

  const handleDownloadPdf = async (report: PatientReportItem) => {
    setDownloadingId(report.id);
    setErrorMsg('');
    try {
      const { blob, filename } = await fetchPdfBlob(report);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMsg('PDF downloaded. Check your Downloads folder or tap Share PDF.');
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to download PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSharePdf = async (report: PatientReportItem) => {
    if (!canShareFile) return;
    setDownloadingId(report.id);
    setErrorMsg('');
    try {
      const { blob, filename } = await fetchPdfBlob(report);
      const file = new File([blob], filename, { type: 'application/pdf' });
      await navigator.share({
        title: `${report.patientName || 'Patient'} Lab Report`,
        files: [file],
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setErrorMsg('Sharing is unavailable on this browser. Use Download PDF instead.');
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <Dialog open={currentOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-[440px] max-h-[90dvh] overflow-y-auto p-0 bg-white/95 backdrop-blur-2xl ui-panel">
        <div className="bg-[#102A43] p-5 sm:p-6 text-white text-center">
          <FileDown className="w-8 h-8 mx-auto mb-2.5 text-blue-200" />
          <DialogTitle className="text-xl font-bold tracking-tight text-white">Report assistance</DialogTitle>
          <DialogDescription className="text-blue-100/90 text-xs leading-relaxed max-w-xs mx-auto mt-1">
            {REPORT_PROXY_BASE
              ? 'Enter the mobile number registered at the lab to view reports via one-time password. Reports are never stored on this website.'
              : 'The public website does not store or display patient reports. Contact the lab through a verified channel for report assistance.'}
          </DialogDescription>
        </div>

        <div className="p-5 sm:p-6 space-y-3 min-w-0">
          {REPORT_PROXY_BASE && (
            <div className="space-y-3 pb-3 border-b border-slate-200 min-w-0">
              {step === 'mobile' && (
                <form onSubmit={handleRequestOtp} className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="report-mobile-input" className="block text-xs font-bold text-[#102A43]">
                      Registered 10-Digit Mobile Number
                    </label>
                    <div className="flex items-center rounded-[14px] border border-slate-300 bg-white focus-within:border-[#155E9A] focus-within:ring-2 focus-within:ring-[#155E9A]/20 overflow-hidden">
                      <span className="px-3 py-2.5 text-xs font-bold text-slate-600 bg-slate-50 border-r border-slate-200 select-none">
                        +91
                      </span>
                      <input
                        id="report-mobile-input"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="e.g. 9991941207"
                        className="w-full min-h-11 px-3 py-2 text-sm text-[#102A43] bg-transparent outline-none"
                        required
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    disabled={busy}
                    className="action-button w-full min-h-12 h-auto btn-primary squircle-btn apple-pressable rounded-[16px] font-bold text-sm active:scale-[0.96]"
                  >
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                    <span>{busy ? 'Sending OTP...' : 'Send Verification OTP'}</span>
                  </Button>
                </form>
              )}

              {step === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="report-otp-input" className="block text-xs font-bold text-[#102A43]">
                      Enter 4-Digit OTP
                    </label>
                    <input
                      id="report-otp-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="4-digit SMS code"
                      className="w-full min-h-11 px-3 py-2 rounded-[14px] border border-slate-300 text-sm text-[#102A43] tracking-widest font-semibold focus:border-[#155E9A] focus:outline-none"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={busy}
                    className="action-button w-full min-h-12 h-auto btn-primary squircle-btn apple-pressable rounded-[16px] font-bold text-sm active:scale-[0.96]"
                  >
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                    <span>{busy ? 'Checking OTP...' : 'Verify & View Reports'}</span>
                  </Button>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('mobile');
                        setOtp('');
                        setErrorMsg('');
                      }}
                      className="min-h-11 px-2 inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#102A43] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Change number</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || resendSec > 0}
                      onClick={() => requestOtp(mobile)}
                      className="min-h-11 px-2 font-bold text-[#155E9A] disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {resendSec > 0 ? `Resend in ${resendSec}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}

              {step === 'reports' && (
                <div className="space-y-3 min-w-0">
                  {reports.length > 0 ? (
                    <ul className="space-y-2.5">
                      {reports.map((report) => {
                        const { display } = formatReportDate(report.reportDate);
                        const isBusy = downloadingId === report.id;
                        return (
                          <li
                            key={report.id}
                            className="rounded-[16px] border border-slate-200 bg-slate-50/90 p-3.5 space-y-2.5 min-w-0"
                          >
                            <div className="flex items-start justify-between gap-2 min-w-0">
                              <div className="min-w-0">
                                <p className="text-sm font-extrabold text-[#102A43] truncate">
                                  {report.patientName || 'Patient Report'}
                                </p>
                                <p className="text-[11px] font-medium text-slate-600 truncate">
                                  {report.labName} • {display}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10.5px] font-bold text-[#155E9A]">
                                {report.tests.length} {report.tests.length === 1 ? 'test' : 'tests'}
                              </span>
                            </div>

                            {report.tests.length > 0 && (
                              <p className="text-[11px] text-slate-600 leading-relaxed break-words">
                                {report.tests.slice(0, 6).join(', ')}
                                {report.tests.length > 6 ? ` +${report.tests.length - 6} more` : ''}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              <Button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDownloadPdf(report)}
                                className="action-button flex-1 min-h-11 h-auto btn-primary squircle-btn apple-pressable rounded-[12px] text-xs font-bold"
                              >
                                {isBusy ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
                                <span>{isBusy ? 'Preparing PDF...' : 'Download PDF'}</span>
                              </Button>
                              {canShareFile && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  disabled={isBusy}
                                  onClick={() => handleSharePdf(report)}
                                  className="action-button min-h-11 h-auto btn-outline squircle-btn apple-pressable rounded-[12px] text-xs font-bold px-3"
                                >
                                  <Share2 className="w-3.5 h-3.5 mr-1.5 text-[#155E9A]" />
                                  <span>Share PDF</span>
                                </Button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="rounded-[16px] border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-slate-700 leading-relaxed">
                      <p className="font-bold text-[#102A43] mb-1">No report PDF unlocked yet</p>
                      <p>
                        Testing may still be in progress (reports are ready within 12 hours), or a payment balance may be pending at the lab desk. Reach our team below for immediate assistance.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenChange(false)}
                    className="w-full min-h-11 rounded-[12px] border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Clear &amp; Close
                  </button>
                </div>
              )}

              {statusMsg && !errorMsg && (
                <p role="status" className="text-xs font-medium text-[#155E9A]">
                  {statusMsg}
                </p>
              )}
              {errorMsg && (
                <p role="alert" className="text-xs font-semibold text-[#C62828] bg-red-50 border border-red-200 rounded-[12px] p-2.5">
                  {errorMsg}
                </p>
              )}
            </div>
          )}

          <Button asChild className="action-button w-full min-h-12 h-auto btn-primary squircle-btn apple-pressable rounded-[16px] font-bold text-sm active:scale-[0.96]">
            <a href={telHref(siteConfig.contact.phone)}><Phone className="w-4 h-4 mr-2" />Call report desk</a>
          </Button>
          <Button asChild variant="outline" className="action-button btn-outline squircle-btn apple-pressable w-full min-h-12 h-auto rounded-[16px] font-bold text-sm active:scale-[0.96]">
            <a href={`mailto:${siteConfig.contact.email}`}><Mail className="w-4 h-4 mr-2 text-[#155E9A]" />Email the lab</a>
          </Button>
          <Button asChild variant="outline" className="action-button btn-outline squircle-btn apple-pressable w-full min-h-12 h-auto rounded-[16px] font-bold text-sm active:scale-[0.96]">
            <a href={whatsappUrl || telHref(siteConfig.contact.phone)} target={whatsappUrl ? '_blank' : undefined} rel={whatsappUrl ? 'noopener noreferrer' : undefined}>
              <MessageCircle className="w-4 h-4 mr-2 text-[#128C7E]" />Ask on WhatsApp
            </a>
          </Button>
          <p className="text-[11px] text-center text-slate-500 pt-1">Report availability and identity verification are handled by the lab team.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
