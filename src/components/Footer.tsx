// File: src/components/Footer.tsx
'use client';

import { useState, lazy, Suspense } from 'react';
import { Mail } from 'lucide-react';
import type { PolicyType } from './ui/LegalModal';
import { ReportDownloadModal } from './ui/ReportDownloadModal';
import { siteConfig } from '@/config/site';

const LegalModal = lazy(() =>
  import('./ui/LegalModal').then((module) => ({ default: module.LegalModal }))
);

export interface FooterProps {
  onOpenReportModal?: () => void;
  onOpenLegalModal?: (section: 'privacy' | 'terms' | 'charter') => void;
}

export function Footer({
  onOpenReportModal,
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
        className="relative bg-[#102A43] text-slate-200 pt-12 pb-28 md:pb-10"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
            {/* Brand Identity & Single Positioning Statement */}
            <div className="md:col-span-5 space-y-4">
              <div className="inline-grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-3">
                <div className="relative mt-[2px] aspect-[3/4] shrink-0 self-stretch overflow-hidden rounded-[12px] bg-white shadow-sm">
                  <picture className="contents">
                    <source srcSet={dnaMarkWebp} type="image/webp" />
                    <img
                      src={dnaMarkPng}
                      alt="Sawariya Diagnostic Lab DNA Emblem"
                      width={27}
                      height={52}
                      className="absolute inset-0.5 h-[calc(100%-0.25rem)] w-[calc(100%-0.25rem)] object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                </div>
                <div className="flex flex-col justify-between leading-none gap-1">
                  <div className="font-heading text-xl leading-[0.9] font-black tracking-tight text-white">
                    SAWARIYA
                  </div>
                  <div className="text-[11px] leading-none font-extrabold tracking-[0.22em] text-blue-300">
                    DIAGNOSTIC LAB
                  </div>
                  <div className="text-[11px] leading-none font-bold tracking-wider text-[#FFD98A]">
                    Detect <span className="text-slate-300">|</span> Diagnose{' '}
                    <span className="text-slate-300">|</span> Deliver
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-[1.6] max-w-md">
                In-house blood, hormone, and biochemistry lab on Loharu Road, Charkhi Dadri. Samples are tested here without out-of-town shipping.
              </p>
            </div>

            {/* Grouped Navigation: Patient Guides */}
            <nav aria-label="Patient guides" className="md:col-span-3 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Patient Guides
              </h3>
              <ul className="space-y-0.5 text-xs sm:text-sm font-medium text-slate-300">
                <li>
                  <a
                    href="./faq.html"
                    className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors"
                  >
                    Patient FAQs
                  </a>
                </li>
                <li>
                  <a
                    href="./preparation-guide.html"
                    className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors"
                  >
                    Fasting &amp; Prep Guide
                  </a>
                </li>
                <li>
                  <a
                    href="./service-areas.html"
                    className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors"
                  >
                    Service Areas
                  </a>
                </li>
                <li>
                  {onOpenReportModal ? (
                    <button
                      type="button"
                      onClick={onOpenReportModal}
                      className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      Report Assistance
                    </button>
                  ) : (
                    <ReportDownloadModal
                      trigger={
                        <button
                          type="button"
                          className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors cursor-pointer"
                        >
                          Report Assistance
                        </button>
                      }
                    />
                  )}
                </li>
              </ul>
            </nav>

            {/* Grouped Navigation: Policies & Rights */}
            <nav aria-label="Policies and patient rights" className="md:col-span-4 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Policies &amp; Rights
              </h3>
              <ul className="space-y-0.5 text-xs sm:text-sm font-medium text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => handleLegalClick('privacy')}
                    className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLegalClick('terms')}
                    className="min-h-11 inline-flex items-center hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    Terms &amp; Patient Rights
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLegalClick('charter')}
                    className="min-h-11 inline-flex items-center hover:text-[#FFD98A] transition-colors cursor-pointer"
                  >
                    Quality Charter &amp; Health Camps
                  </button>
                </li>
              </ul>
            </nav>
          </div>

          {/* Bottom Legal & Minimal Identity Line */}
          <div className="mt-8 border-t border-white/10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300">
            <p className="text-center sm:text-left text-xs text-slate-300">
              © {new Date().getFullYear()} Sawariya Diagnostic Lab. All patient diagnostic reports are strictly confidential.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <span className="tabular-nums text-slate-300">Charkhi Dadri, Haryana 127306</span>
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="min-h-11 inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{siteConfig.contact.email}</span>
              </a>
            </div>
          </div>
        </div>
      </footer>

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
