'use client';

import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { Menu, X, FileDown, Phone } from 'lucide-react';
import { Button } from '../ui/button';
import { Logo } from '../ui/Logo';
import { navigation } from '@/data/website-content';
import { ReportDownloadModal } from '../ui/ReportDownloadModal';

interface NavbarProps {
  isScrolled: boolean;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (isOpen: boolean) => void;
  scrollToSection: (sectionId: string) => void;
}

export function Navbar({ 
  isScrolled, 
  isMobileMenuOpen, 
  setIsMobileMenuOpen, 
  scrollToSection 
}: NavbarProps) {
  return (
    <header className="contents">
      {/* Top Clinical Trust & Operational Status Strip (scrolls naturally so main navbar owns the sticky bar) */}
      <div className="relative z-[111] bg-[#0A1128] text-slate-200 text-[11px] sm:text-xs py-0 sm:py-0.5 px-3 sm:px-4 border-b border-slate-800/80 pt-[env(safe-area-inset-top,0px)]">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <span className="inline-flex items-center gap-1.5 text-white font-bold min-w-0 truncate tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                <span className="hidden lg:inline">Home Collection: 7:00 AM–7:00 PM</span>
                <span className="hidden md:inline lg:hidden">Home: 7 AM–7 PM</span>
                <span className="md:hidden">
                  <span className="hidden sm:inline">Home Collection: </span>
                  <span className="hidden min-[360px]:max-sm:inline">Home: </span>
                  <span>7 AM–7 PM</span>
                </span>
              </span>
            </span>
            <span className="text-white/30 hidden md:inline shrink-0">|</span>
            <span className="text-slate-200 font-medium hidden md:inline lg:hidden whitespace-nowrap shrink-0 tabular-nums">
              Opp. R.S. Sangwan Hospital • 24×7 Lab
            </span>
            <span className="text-slate-200 font-medium hidden lg:inline truncate tabular-nums">
              Opp. R.S. Sangwan Hospital, Loharu Rd • Lab open 24×7
            </span>
          </div>
          <div className="flex items-center gap-1 min-[380px]:gap-2 shrink-0 text-[11px] sm:text-xs">
            <a
              href={telHref(siteConfig.contact.phone)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-1.5 text-[#FFD98A] font-semibold hover:text-white hover:underline transition-colors tabular-nums"
              aria-label={`Call lab at ${siteConfig.contact.phone}`}
            >
              <Phone className="w-3 h-3 text-[#FFD98A] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{siteConfig.contact.phone}</span>
              <span className="sm:hidden">Call</span>
            </a>
            <span className="text-white/30 shrink-0">|</span>
            <a
              href={whatsappHref('Hello Sawariya Diagnostic Lab, I would like to ask about diagnostic tests or home sample collection.')}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-1.5 text-emerald-300 font-semibold hover:text-emerald-200 hover:underline transition-colors"
              aria-label="Chat on WhatsApp"
            >
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Main Frosted White Glass Navbar */}
      <div className={`sticky top-0 left-0 right-0 w-full z-[110] min-h-[64px] sm:min-h-[72px] py-2 flex items-center transition-surface duration-300 sticky-header-glass ${
        isScrolled
          ? 'bg-white/80 backdrop-blur-lg backdrop-saturate-150 border-b border-slate-200/70 shadow-[0_4px_24px_rgba(15,23,42,0.06)]'
          : 'bg-white/80 backdrop-blur-lg backdrop-saturate-150 border-b border-slate-200/50 shadow-2xs'
      }`}>
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 min-w-0">

          {/* Official Typography Logo */}
          <button
            type="button"
            aria-label="Back to top"
            className="ui-control-button cursor-pointer group min-w-0 flex-shrink flex items-center select-none apple-pressable active:scale-[0.98] text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            onClick={() => {
              if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                window.scrollTo({ top: 0, behavior: 'auto' });
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <Logo variant="horizontal" size="sm" showTagline={true} taglineClassName="hidden min-[420px]:block" />
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0">
            {navigation.links.map((link) => (
              <button
                key={link.href}
                type="button"
                onClick={() => scrollToSection(link.href)}
                className="squircle-btn apple-pressable min-h-11 px-2.5 xl:px-3 py-2 rounded-[12px] text-sm font-semibold tracking-tight text-slate-800 hover:text-[#1D5B9B] hover:bg-slate-100/70 transition-surface duration-200 cursor-pointer active:scale-[0.96] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {link.label}
              </button>
            ))}
            <a
              href="./service-areas.html"
              className="hidden xl:inline-flex items-center min-h-11 px-3 py-2 rounded-[12px] text-sm font-semibold tracking-tight text-slate-800 hover:text-[#1D5B9B] hover:bg-slate-100/70 transition-surface duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              Service Areas
            </a>
            <a
              href="./faq.html"
              className="hidden xl:inline-flex items-center min-h-11 px-3 py-2 rounded-[12px] text-sm font-semibold tracking-tight text-slate-800 hover:text-[#1D5B9B] hover:bg-slate-100/70 transition-surface duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              FAQs
            </a>
          </nav>

          {/* Right Side Action CTAs (Clear visual hierarchy: Outline Report Assistance + Solid Crimson Book Home Visit) */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            {/* Report Assistance button (desktop & tablet) */}
            <div className="hidden sm:block">
              <ReportDownloadModal trigger={
                <Button
                  variant="outline"
                  size="sm"
                  className="action-button squircle-btn apple-pressable inline-flex items-center gap-1.5 text-xs font-semibold min-h-11 h-auto px-3.5 sm:px-4 rounded-[12px] bg-white border border-slate-300 text-slate-800 hover:border-[#1D5B9B] hover:bg-blue-50/50 hover:text-[#1D5B9B] transition-surface active:scale-[0.96] cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#1D5B9B]" />
                  <span>Report Assistance</span>
                </Button>
              } />
            </div>

            {/* Primary Book Home Visit CTA (Tablet & Desktop) */}
            <Button
              size="sm"
              className="hidden md:inline-flex btn-primary squircle-btn apple-pressable action-button min-h-11 h-auto px-4 sm:px-5 rounded-[12px] text-xs sm:text-sm font-bold shadow-sm active:scale-[0.96] transition-surface cursor-pointer"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('sawariya:open-booking'));
                const panel = document.getElementById('home-booking-panel');
                if (panel) {
                  panel.scrollIntoView({
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                    block: 'start',
                  });
                } else {
                  scrollToSection('home-collection');
                }
              }}
            >
              <span>Book Home Visit</span>
            </Button>

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="ui-control-button squircle-btn apple-pressable lg:hidden w-11 h-11 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[14px] text-slate-800 bg-white hover:bg-slate-50 transition-surface border border-slate-300 active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-slate-900" /> : <Menu className="w-5 h-5 text-slate-900" />}
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
