// File: src/components/Footer.tsx
'use client';

import { useState, lazy, Suspense } from 'react';
import {
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  FileText,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import type { PolicyType } from './ui/LegalModal';
import { ReportDownloadModal } from './ui/ReportDownloadModal';
import { siteConfig, telHref } from '@/config/site';

const LegalModal = lazy(() =>
  import('./ui/LegalModal').then((module) => ({ default: module.LegalModal }))
);

export interface FooterProps {
  onOpenReportModal?: () => void;
  onSelectTopic?: (topicKeyword: string) => void;
  onOpenLegalModal?: (section: 'privacy' | 'terms' | 'charter') => void;
}

export function Footer({
  onOpenReportModal,
  onSelectTopic,
  onOpenLegalModal,
}: FooterProps) {
  const [internalLegalModal, setInternalLegalModal] = useState<PolicyType>(null);
  const dnaMarkWebp = `${import.meta.env.BASE_URL}brand/sawariya-dna-mark.webp`;
  const dnaMarkPng = `${import.meta.env.BASE_URL}brand/sawariya-dna-mark.png`;

  const handleLegalClick = (section: 'privacy' | 'terms' | 'charter') => {
    if (onOpenLegalModal) {
      onOpenLegalModal(section);
    } else {
      setInternalLegalModal(section);
    }
  };

  return (
    <>
      <footer
        id="site-footer"
        className="relative overflow-hidden bg-[#102A43] text-slate-200 border-t border-white/10 pt-12 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] md:pb-12"
      >
        {/* Top Brand Spectrum Specular Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#155E9A]/70 via-[#C62828]/50 to-transparent"
        />

        {/* Ambient Hero-Synchronized Organic Mesh Background Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-[#155E9A]/16 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#C62828]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/3 h-72 w-72 rounded-full bg-[#7A4B2A]/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          {/* Main 2-Column Desktop / Focused Mobile Grid */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            {/* COLUMN 1: Brand Identity, In-House Authority & Quick Actions (6 Cols on Desktop) */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 border border-white/20 p-2 shadow-inner">
                  <picture className="contents">
                    <source srcSet={dnaMarkWebp} type="image/webp" />
                    <img
                      src={dnaMarkPng}
                      alt="Sawariya Diagnostic Lab DNA Emblem"
                      width={17}
                      height={32}
                      className="h-full w-auto object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                </div>
                <div>
                  <div className="font-heading text-xl font-black tracking-tight text-white">
                    SAWARIYA
                  </div>
                  <div className="text-xs font-extrabold tracking-[0.22em] text-blue-300">
                    DIAGNOSTIC LAB
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold tracking-wider text-[#FFD98A]">
                    Detect <span className="text-slate-400">|</span> Diagnose{' '}
                    <span className="text-slate-400">|</span> Deliver
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Charkhi Dadri's central pathology hub. In-house CLIA hormone assays,
                5-part hematology & biochemistry on Loharu Road with zero out-of-town sample transit degradation.
              </p>

              {/* Primary Action Pills (Hero-Aligned Frosted Glass Style) */}
              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenReportModal ? (
                  <button
                    type="button"
                    data-squircle="14"
                    onClick={onOpenReportModal}
                    className="apple-pressable squircle-btn btn-specular-sapphire inline-flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-xs font-extrabold text-white active:scale-[0.96] transition-transform cursor-pointer"
                  >
                    <FileText className="h-4 w-4 text-[#FFD98A]" />
                    <span>Report Assistance</span>
                  </button>
                ) : (
                  <ReportDownloadModal
                    trigger={
                      <button
                        type="button"
                        data-squircle="14"
                        className="apple-pressable squircle-btn btn-specular-sapphire inline-flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-xs font-extrabold text-white active:scale-[0.96] transition-transform cursor-pointer"
                      >
                        <FileText className="h-4 w-4 text-[#FFD98A]" />
                        <span>Report Assistance</span>
                      </button>
                    }
                  />
                )}

                <a
                  href={siteConfig.location.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-squircle="14"
                  className="apple-pressable squircle-btn inline-flex items-center gap-1.5 rounded-[14px] bg-white/10 border border-white/15 px-4 py-2.5 text-xs font-bold text-slate-100 hover:bg-white/15 hover:border-blue-400/40 active:scale-[0.96] transition-transform cursor-pointer"
                >
                  <MapPin className="h-4 w-4 text-blue-300" />
                  <span>Google Maps</span>
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
              </div>

              {/* Sample Cold-Chain & Local Processing Note */}
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs text-slate-300 space-y-1">
                <div className="flex items-center gap-2 font-bold text-slate-200">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>On-Site Specimen Preservation</span>
                </div>
                <p className="text-[11.5px] text-slate-400 leading-relaxed">
                  All routine blood and hormone samples are processed directly at our Loharu Road facility. Zero long-distance transit preserves sample stability and test accuracy.
                </p>
              </div>
            </div>

            {/* COLUMN 2: Contact & Availability Bento Cards (6 Cols on Desktop) */}
            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Contact & Central Hub Availability
              </h3>

              {/* 2-Column Phone Cards with Hero Theme Synergy */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={telHref(siteConfig.contact.phone)}
                  data-squircle="14"
                  className="apple-pressable squircle-btn rounded-[14px] bg-white/[0.05] border border-blue-400/30 p-3 hover:bg-white/[0.09] active:scale-[0.96] transition-all"
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-300">
                    <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">{siteConfig.contact.phone}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-white">
                    Home Collection
                  </div>
                  <div className="text-[10px] text-slate-400">Primary Booking Line</div>
                </a>

                <a
                  href={telHref(siteConfig.contact.emergencyPhone)}
                  data-squircle="14"
                  className="apple-pressable squircle-btn rounded-[14px] bg-white/[0.05] border border-[#D7C7B8]/30 p-3 hover:bg-white/[0.09] active:scale-[0.96] transition-all"
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFD98A]">
                    <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">{siteConfig.contact.emergencyPhone}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-white">
                    Lab Reception Desk
                  </div>
                  <div className="text-[10px] text-slate-400">Lab & Report Queries</div>
                </a>
              </div>

              {/* Address & Timings Glass Card */}
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-blue-300 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white">1st Floor, Opp. R.S. Sangwan Hospital</span>
                    <span className="block text-slate-300 mt-0.5">
                      Loharu Road, Charkhi Dadri, Haryana 127306
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-white/8 pt-2.5">
                  <Clock className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-emerald-300">
                      Home collection: 07:00 AM–07:00 PM
                    </span>
                    <span className="block text-[11px] text-slate-300 mt-0.5">
                      Lab open 24*7 • Reports verified within 12 hours; routine CBC in 2–4 hours
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 border-t border-white/8 pt-2.5">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    className="text-slate-300 hover:text-white truncate transition-colors"
                  >
                    {siteConfig.contact.email}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Legal & Governance Bar */}
          <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p className="text-center sm:text-left text-xs text-slate-300">
              © {new Date().getFullYear()} Sawariya Diagnostic Lab. All patient diagnostic reports are strictly confidential.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium text-slate-300">
              <button
                type="button"
                onClick={() => handleLegalClick('privacy')}
                className="min-h-11 px-2 py-2 text-center hover:text-blue-300 transition-colors cursor-pointer apple-pressable active:scale-[0.96]"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => handleLegalClick('terms')}
                className="min-h-11 px-2 py-2 text-center hover:text-blue-300 transition-colors cursor-pointer apple-pressable active:scale-[0.96]"
              >
                Terms & Patient Rights
              </button>
              <button
                type="button"
                onClick={() => handleLegalClick('charter')}
                className="min-h-11 px-2 py-2 text-center hover:text-[#FFD98A] transition-colors cursor-pointer apple-pressable active:scale-[0.96]"
              >
                Quality Charter & Health Camps
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Modal */}
      {internalLegalModal && (
        <Suspense fallback={null}>
          <LegalModal
            type={internalLegalModal}
            onClose={() => setInternalLegalModal(null)}
          />
        </Suspense>
      )}
    </>
  );
}

export default Footer;