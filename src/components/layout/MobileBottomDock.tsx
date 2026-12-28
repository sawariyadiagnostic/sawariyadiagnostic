// File: src/components/layout/MobileBottomDock.tsx
'use client';

import { useEffect, useState } from 'react';
import { FileText, Home, PhoneCall, MessageCircle, Sparkles } from 'lucide-react';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { useRequisition } from '../requisition/RequisitionContext';
import { ReportDownloadModal } from '../ui/ReportDownloadModal';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { formatInr } from '@/lib/utils';

export interface MobileBottomDockProps {
  selectedCount?: number;
  totalPrice?: number;
  isAnyModalOpen?: boolean;
  onOpenReportModal?: () => void;
  onOpenVisitModal?: () => void;
  onOpenCartModal?: () => void;
}

export function MobileBottomDock({
  selectedCount: propSelectedCount,
  totalPrice: propTotalPrice,
  isAnyModalOpen = false,
  onOpenReportModal,
  onOpenVisitModal,
  onOpenCartModal,
}: MobileBottomDockProps = {}) {
  const isKeyboardOpen = useKeyboardOpen();
  const requisition = useRequisition();
  const [isPastHero, setIsPastHero] = useState(false);

  useEffect(() => {
    const heroCta = document.getElementById('hero-primary-cta');
    if (heroCta && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setIsPastHero(!entry.isIntersecting && entry.boundingClientRect.top < window.innerHeight);
        },
        { threshold: 0.05 },
      );
      observer.observe(heroCta);
      return () => observer.disconnect();
    }

    const handleScroll = () => {
      setIsPastHero(window.scrollY > 420);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const liveSelectedCount = requisition.selectedPanels.length + requisition.selectedTests.length;
  const liveTotalPrice =
    requisition.selectedPanels.reduce((sum, panel) => sum + panel.transparentPrice, 0) +
    requisition.selectedTests.reduce((sum, test) => sum + test.price, 0);

  const selectedCount = propSelectedCount ?? liveSelectedCount;
  const totalPrice = propTotalPrice ?? liveTotalPrice;

  // Hide dock when virtual keyboard, requisition drawer, or another modal is open
  if (isKeyboardOpen || isAnyModalOpen || requisition.isOpen) {
    return null;
  }

  const handlePrimaryVisitOrCart = () => {
    if (selectedCount > 0) {
      if (onOpenCartModal) {
        onOpenCartModal();
      } else {
        requisition.setOpen(true);
      }
    } else if (onOpenVisitModal) {
      onOpenVisitModal();
    } else {
      window.dispatchEvent(new CustomEvent('sawariya:open-booking'));
      const el = document.getElementById('home-collection');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const phoneHref = telHref(siteConfig.contact.phone);
  const handleWhatsApp = () => {
    const url = whatsappHref('Hello Sawariya Diagnostic Lab, I need assistance with a diagnostic test or home collection.');
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <nav
      aria-label="Mobile Quick Actions"
      aria-hidden={!isPastHero}
      className={`fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] inset-x-0 z-[120] px-2.5 sm:px-3 md:hidden transition-[transform,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
        isPastHero
          ? 'visible translate-y-0 opacity-100 pointer-events-none'
          : 'invisible translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none'
      }`}
    >
      <div className={`mx-auto max-w-md ${isPastHero ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        <div
          data-squircle="26"
          className="squircle-tray flex items-center justify-between gap-1 rounded-[26px] p-1.5 border-0 shadow-2xl"
          style={{
            background:
              'radial-gradient(circle at 85% 15%, rgba(21, 94, 154, 0.28), transparent 55%), rgba(16, 42, 67, 0.94)',
            backdropFilter: 'blur(24px) saturate(190%)',
            WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          }}
        >
          {/* 1. Reports Button (Frosted Sapphire Pill) */}
          {onOpenReportModal ? (
            <button
              type="button"
              data-squircle="18"
              tabIndex={isPastHero ? 0 : -1}
              onClick={onOpenReportModal}
              aria-label="Report assistance"
              className="squircle-dock-btn apple-pressable flex items-center justify-center gap-1 rounded-[18px] bg-white/[0.08] min-h-11 px-2.5 py-2.5 text-xs font-extrabold text-white hover:bg-white/[0.14] cursor-pointer shrink-0"
            >
              <FileText className="h-4 w-4 text-blue-300 shrink-0" />
              <span>Reports</span>
            </button>
          ) : (
            <ReportDownloadModal
              trigger={
                <button
                  type="button"
                  data-squircle="18"
                  tabIndex={isPastHero ? 0 : -1}
                  className="squircle-dock-btn apple-pressable flex items-center justify-center gap-1 rounded-[18px] bg-white/[0.08] min-h-11 px-2.5 py-2.5 text-xs font-extrabold text-white hover:bg-white/[0.14] cursor-pointer shrink-0"
                  aria-label="Report assistance"
                >
                  <FileText className="h-4 w-4 text-blue-300 shrink-0" />
                  <span>Reports</span>
                </button>
              }
            />
          )}

          {/* 2. Primary Action: Book Visit or Review Cart in Flat Brand Crimson */}
          <button
            type="button"
            data-squircle="18"
            tabIndex={isPastHero ? 0 : -1}
            onClick={handlePrimaryVisitOrCart}
            aria-label={selectedCount > 0 ? `Review test request, ${selectedCount} selected` : 'Book Visit'}
            className="squircle-dock-btn apple-pressable flex flex-1 items-center justify-center gap-1 rounded-[18px] min-h-11 px-2 min-[360px]:px-2.5 py-2.5 text-[11px] min-[360px]:text-xs font-black text-white shadow-md cursor-pointer min-w-0 bg-[var(--brand-red-600)] hover:bg-[var(--brand-red-700)] transition-colors"
            style={{
              border: '1px solid var(--brand-red-600)',
              boxShadow: '0 4px 16px -2px rgba(198, 40, 40, 0.35)',
            }}
          >
            {selectedCount > 0 ? (
              <>
                <Sparkles className="hidden min-[360px]:inline-block h-3.5 w-3.5 shrink-0 text-[#FFD98A]" />
                <span className="tabular-nums whitespace-nowrap font-black">
                  Review ({selectedCount}) {formatInr(totalPrice)}
                </span>
              </>
            ) : (
              <>
                <Home className="h-4 w-4 shrink-0 stroke-[2.4]" />
                <span className="truncate">Book Visit</span>
              </>
            )}
          </button>

          {/* 3. Direct Call Button with Warm Amber Gold Accent */}
          <a
            href={phoneHref}
            data-squircle="18"
            tabIndex={isPastHero ? 0 : -1}
            aria-label="Call Sawariya Diagnostic Lab"
            className="squircle-dock-btn apple-pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[18px] bg-white/[0.08] text-[#FFD98A] hover:bg-white/[0.15]"
          >
            <PhoneCall className="h-4 w-4" />
          </a>

          {/* 4. Peacock Emerald WhatsApp Button */}
          <button
            type="button"
            data-squircle="18"
            tabIndex={isPastHero ? 0 : -1}
            onClick={handleWhatsApp}
            aria-label="Chat on WhatsApp"
            className="squircle-dock-btn apple-pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[18px] text-white shadow-md cursor-pointer"
            style={{
              background: 'linear-gradient(145deg, #059669 0%, #04724D 100%)',
              boxShadow: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.35)',
            }}
          >
            <MessageCircle className="h-5 w-5 fill-white/15" />
          </button>
        </div>
      </div>
    </nav>
  );
}

export default MobileBottomDock;
