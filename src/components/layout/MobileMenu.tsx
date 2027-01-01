'use client';

import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { FileDown, Phone, ShieldCheck, Home, MessageCircle, ChevronRight, MapPin, HelpCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { Logo } from '../ui/Logo';
import { navigation } from '@/data/website-content';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  scrollToSection: (sectionId: string) => void;
  onOpenReportModal?: () => void;
}

export function MobileMenu({ isOpen, onClose, scrollToSection, onOpenReportModal }: MobileMenuProps) {
  const handleWhatsApp = () => {
    const url = whatsappHref('Hi, I want to book a test at Sawariya Diagnostic.');
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-label="Mobile navigation"
        className="mobile-menu-panel lg:hidden fixed top-0 right-0 left-auto h-[100dvh] w-[340px] max-w-[88vw] translate-x-0 translate-y-0 rounded-none border-l border-slate-200/90 bg-white p-0 shadow-[-20px_0_50px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden"
      >
        <div className="flex-1 overflow-y-auto px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top,0px))]">
          <div className="flex items-center justify-between pb-4 pr-12 border-b border-slate-200/70">
            <div>
              <Logo variant="horizontal" size="xs" showTagline={true} />
              <DialogTitle className="sr-only">Mobile navigation</DialogTitle>
              <DialogDescription className="sr-only">Navigate to sections and contact actions</DialogDescription>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="flex flex-col space-y-1 pt-3.5">
            {navigation.links.map((link) => (
              <button
                key={link.href}
                type="button"
                onClick={() => {
                  scrollToSection(link.href);
                }}
                className="squircle-btn apple-pressable flex items-center justify-between px-3.5 py-3 min-h-11 text-slate-800 hover:text-[#1D5B9B] hover:bg-slate-100/70 active:bg-slate-200/70 rounded-[14px] font-semibold text-sm transition-colors active:scale-[0.97] border border-transparent cursor-pointer group"
              >
                <span className="group-hover:translate-x-0.5 transition-transform">{link.label}</span>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#1D5B9B] transition-colors shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>

          {/* Action Stack: 1 Solid Primary CTA + Outline WhatsApp + Uniform Neutral Secondary Links */}
          <div className="mt-5 space-y-2 pt-4 border-t border-slate-200/70">
            <Button
              type="button"
              className="w-full btn-primary squircle-btn apple-pressable min-h-12 h-auto text-sm font-bold shadow-sm rounded-[14px] active:scale-[0.96] cursor-pointer"
              onClick={() => {
                scrollToSection('home-collection');
              }}
            >
              <Home className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
              Book Home Collection
            </Button>

            <button
              type="button"
              onClick={handleWhatsApp}
              className="action-button squircle-btn apple-pressable w-full min-h-12 h-auto text-sm font-bold rounded-[14px] border-2 border-emerald-700 bg-white text-emerald-700 hover:bg-emerald-50 flex items-center justify-center gap-2 active:scale-[0.96] transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp lab contact</span>
            </button>

            <a
              href="./service-areas.html"
              onClick={onClose}
              className="action-button squircle-btn apple-pressable w-full min-h-11 h-auto px-3.5 py-2.5 rounded-[14px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MapPin className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>Service Areas &amp; Villages</span>
            </a>

            <a
              href="./faq.html"
              onClick={onClose}
              className="action-button squircle-btn apple-pressable w-full min-h-11 h-auto px-3.5 py-2.5 rounded-[14px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>Patient Questions &amp; FAQs</span>
            </a>

            <button
              type="button"
              className="action-button squircle-btn apple-pressable w-full min-h-11 h-auto px-3.5 py-2.5 rounded-[14px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.96] cursor-pointer transition-colors"
              onClick={() => {
                if (onOpenReportModal) {
                  onOpenReportModal();
                } else {
                  onClose();
                }
              }}
            >
              <FileDown className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>Report Assistance</span>
            </button>
          </div>
        </div>

        <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/90 px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#1D5B9B] font-bold">
            <span>Diagnostic Laboratory</span>
            <span className="text-[11px] text-slate-600 font-medium">Charkhi Dadri</span>
          </div>

          <a
            href={telHref(siteConfig.contact.phone)}
            className="flex items-center justify-center gap-2 bg-[#0A1128] hover:bg-[#112240] squircle-btn apple-pressable text-white rounded-[14px] py-3 px-4 min-h-11 text-xs font-bold active:scale-[0.96] transition-colors tabular-nums"
          >
            <Phone className="w-4 h-4 text-[#FFD98A] shrink-0" aria-hidden="true" />
            <span>Contact lab: {siteConfig.contact.phone}</span>
          </a>

          <div className="flex items-center justify-center flex-wrap gap-1.5 text-[11px] text-slate-600 font-medium text-center leading-snug tabular-nums">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>Home collection 07:00 AM–07:00 PM • Lab open 24×7</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
