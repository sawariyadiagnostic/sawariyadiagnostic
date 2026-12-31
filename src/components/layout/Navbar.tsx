'use client';

import { siteConfig, telHref, whatsappHref } from '@/config/site';
import { Menu, X, FileDown, Phone, MapPin, HelpCircle } from 'lucide-react';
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
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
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
          <div className="flex items-center gap-1 min-[380px]:gap-2 shrink-0 text-[10.5px] sm:text-xs">
            <a
              href={telHref(siteConfig.contact.phone)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-1.5 text-[#FFC300] font-bold hover:underline transition-colors tabular-nums"
              aria-label={`Call lab at ${siteConfig.contact.phone}`}
            >
              <Phone className="w-3 h-3 text-[#FFC300] shrink-0" />
              <span className="hidden sm:inline">{siteConfig.contact.phone}</span>
              <span className="sm:hidden">Call</span>
            </a>
            <span className="text-white/30 shrink-0">|</span>
            <a
              href={whatsappHref('Hello Sawariya Diagnostic Lab, I would like to ask about diagnostic tests or home sample collection.')}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-1.5 text-emerald-300 font-bold hover:underline transition-colors"
              aria-label="Chat on WhatsApp"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Main Frosted Glass Navbar */}
      <div className={`sticky top-0 left-0 right-0 w-full z-[110] min-h-[64px] sm:min-h-[72px] py-2 flex items-center px-3.5 sm:px-6 lg:px-8 transition-surface duration-300 sticky-header-glass ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-[24px] saturate-[180%] border-b border-slate-200/80 shadow-[0_4px_24px_rgba(15,23,42,0.06)]'
          : 'bg-white/92 backdrop-blur-2xl border-b border-slate-200/60 shadow-2xs'
      }`}>
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 min-w-0">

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

          {/* Desktop Navigation Links + Inline Service Areas Link */}
          <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1">
            {navigation.links.map((link) => (
              <button
                key={link.href}
                type="button"
                onClick={() => scrollToSection(link.href)}
                className="ui-control-button squircle-btn apple-pressable h-auto min-h-11 px-3 xl:px-3.5 py-2 rounded-[12px] text-sm font-semibold tracking-tight text-slate-800 hover:text-blue-700 hover:bg-slate-100/70 transition-surface duration-200 cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {link.label}
              </button>
            ))}
            <a
              href="./service-areas.html"
              className="hidden xl:inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-[12px] text-sm font-semibold tracking-tight text-slate-700 hover:text-blue-700 hover:bg-blue-50/70 transition-surface duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              <span>Service Areas</span>
            </a>
            <a
              href="./faq.html"
              className="hidden xl:inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-[12px] text-sm font-semibold tracking-tight text-slate-700 hover:text-blue-700 hover:bg-blue-50/70 transition-surface duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              <span>FAQs</span>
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
                  className="action-button squircle-btn apple-pressable inline-flex items-center gap-1.5 text-xs font-semibold min-h-11 h-auto px-3.5 sm:px-4 rounded-[12px] bg-white border border-slate-300 text-slate-800 hover:border-blue-700 hover:bg-blue-50/50 hover:text-blue-700 transition-surface active:scale-[0.96] cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-blue-700" />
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
