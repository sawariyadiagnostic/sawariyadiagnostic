import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface LogoProps {
  variant?: 'horizontal' | 'full' | 'badge' | 'compact';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  inverted?: boolean;
  showTagline?: boolean;
  taglineClassName?: string;
}

const DNA_MARK_NATURAL_WIDTH = 800;
const DNA_MARK_NATURAL_HEIGHT = 1501;
const getDnaMarkWidth = (height: number) =>
  Math.round((height * DNA_MARK_NATURAL_WIDTH) / DNA_MARK_NATURAL_HEIGHT);
// React 18 warns on camelCase `fetchPriority` for <img>; pass lowercase attribute directly.
const HIGH_FETCH_PRIORITY = { fetchpriority: 'high' } as const;

/**
 * Premium Logo for Sawariya Diagnostic
 * Uses sophisticated typography and the new Teal/Emerald theme.
 * - SAWARIYA -> laboratory red
 * - DIAGNOSTIC LAB -> diagnostic blue
 * - Detect / Diagnose / Deliver -> warm brown
 */
export function Logo({
  variant = 'horizontal',
  size = 'md',
  className = '',
  inverted = false,
  showTagline = true,
  taglineClassName = '',
}: LogoProps) {
  // Brand colors
  const brandColor = inverted ? 'text-[#E54848]' : 'text-[#A61E1E]';
  const diagColor = inverted ? 'text-[#B9D9FF]' : 'text-[#155E9A]';
  const taglineColor = inverted ? 'text-[#E8C8AE]' : 'text-[#7A4B2A]';
  const accentColor = inverted ? 'text-[#E8C8AE]' : 'text-[#7A4B2A]';

  const sizeConfigs = {
    xs: {
      brand: 'text-base sm:text-lg font-black tracking-tight leading-none',
      diag: 'text-xs sm:text-sm font-bold tracking-widest leading-none',
      tagline: 'text-[8px] xs:text-[9px]',
      icon: 'h-[42px] w-auto sm:h-[48px]',
      iconPx: 48,
    },
    sm: {
      brand: 'text-lg sm:text-xl md:text-2xl font-black tracking-tight leading-none',
      diag: 'text-xs sm:text-sm md:text-base font-bold tracking-widest leading-none',
      tagline: 'text-[8.5px] xs:text-[9.5px] sm:text-[10.5px]',
      icon: 'h-[48px] w-auto sm:h-[54px] md:h-[60px]',
      iconPx: 60,
    },
    md: {
      brand: 'text-xl sm:text-2xl md:text-[26px] font-black tracking-tight leading-none',
      diag: 'text-sm sm:text-base md:text-[17px] font-bold tracking-widest leading-tight',
      tagline: 'text-[10px] sm:text-xs',
      icon: 'h-[54px] w-auto sm:h-[60px] md:h-[66px]',
      iconPx: 66,
    },
    lg: {
      brand: 'text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-none',
      diag: 'text-base sm:text-xl lg:text-2xl font-bold tracking-widest leading-none',
      tagline: 'text-xs sm:text-sm',
      icon: 'h-[72px] w-auto sm:h-[84px] md:h-[96px]',
      iconPx: 96,
    },
    xl: {
      brand: 'text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-none',
      diag: 'text-xl sm:text-2xl lg:text-3xl font-bold tracking-widest leading-none',
      tagline: 'text-sm sm:text-base',
      icon: 'h-[84px] w-auto sm:h-[96px] md:h-[108px]',
      iconPx: 108,
    },
  };

  const cfg = sizeConfigs[size];
  const dnaMarkWebp = `${import.meta.env.BASE_URL}brand/sawariya-dna-mark.webp`;
  const dnaMarkPng = `${import.meta.env.BASE_URL}brand/sawariya-dna-mark.png`;

  // Compact variant for narrow spaces
  if (variant === 'compact') {
    return (
      <div className={`inline-flex flex-col leading-tight select-none ${className}`}>
        <span className={`font-sans ${brandColor} ${cfg.brand}`}>
          SAWARIYA
        </span>
        <span className={`font-sans uppercase ${diagColor} ${cfg.diag}`}>
          DIAGNOSTIC
        </span>
      </div>
    );
  }

  // Full Stacked Centered Text (Hero, Footer, or Modals)
  if (variant === 'full') {
    return (
      <div className={`flex flex-col items-center text-center select-none ${className}`}>
        <div className="flex flex-col items-center leading-none space-y-1">
          <picture className="contents">
            <source srcSet={dnaMarkWebp} type="image/webp" />
            <img
              src={dnaMarkPng}
              alt=""
              width={getDnaMarkWidth(cfg.iconPx)}
              height={cfg.iconPx}
              {...HIGH_FETCH_PRIORITY}
              className={`${cfg.icon} mb-2 object-contain`}
              aria-hidden="true"
            />
          </picture>
          <span className={`font-black tracking-tight font-sans text-2xl sm:text-3xl lg:text-4xl ${brandColor}`}>
            SAWARIYA
          </span>
          <span className={`font-bold tracking-widest uppercase font-sans text-base sm:text-lg lg:text-xl ${diagColor}`}>
            DIAGNOSTIC LAB
          </span>
        </div>
        
        {showTagline && (
          <div className="mt-3 flex flex-col items-center">
            <p className={`font-semibold tracking-wide ${taglineColor} ${cfg.tagline}`}>
              Detect <span className="text-slate-400 font-normal">|</span> Diagnose <span className="text-slate-400 font-normal">|</span> Deliver
            </p>
            {/* Minimalist Sub-bar */}
            <div className="flex items-center gap-2 mt-2 w-full max-w-[200px]">
              <div className={`h-[1px] flex-1 ${inverted ? 'bg-white/20' : 'bg-slate-200'}`} />
              <ShieldCheck className={`w-3.5 h-3.5 ${accentColor}`} />
              <div className={`h-[1px] flex-1 ${inverted ? 'bg-white/20' : 'bg-slate-200'}`} />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Badge layout
  if (variant === 'badge') {
    return (
      <div className={`inline-flex flex-col bg-white/70 backdrop-blur-md rounded-2xl p-2.5 sm:p-3 border border-white/80 shadow-[0_4px_16px_rgba(0,0,0,0.04)] select-none text-left leading-none ${className}`}>
        <span className="font-black tracking-tight text-[#C62828] text-sm sm:text-base">
          SAWARIYA
        </span>
        <span className="font-bold tracking-widest uppercase text-[10px] sm:text-xs text-[#155E9A] mt-0.5">
          DIAGNOSTIC LAB
        </span>
        <span className="text-[8.5px] font-semibold text-slate-500 mt-1.5 flex items-center gap-1">
          <ShieldCheck className="w-2.5 h-2.5 text-[#7A4B2A]" />
          Detect • Diagnose • Deliver
        </span>
      </div>
    );
  }

  // Default: Horizontal Brand Wordmark
  return (
    <div className={`inline-flex flex-col text-left leading-none select-none ${className}`}>
      <div className="inline-grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-[6px] sm:gap-2">
        <div className="relative aspect-[213/400] self-stretch shrink-0">
          <picture className="contents">
            <source srcSet={dnaMarkWebp} type="image/webp" />
            <img
              src={dnaMarkPng}
              alt=""
              width={getDnaMarkWidth(60)}
              height={60}
              {...HIGH_FETCH_PRIORITY}
              className="absolute inset-0 h-full w-full object-contain"
              aria-hidden="true"
            />
          </picture>
        </div>
        <div className="min-w-0 flex flex-col items-start justify-center leading-none">
          <span className={`font-sans tracking-tight ${brandColor} ${cfg.brand}`}>SAWARIYA</span>
          <span className={`mt-0.5 font-sans uppercase ${diagColor} ${cfg.diag}`}>DIAGNOSTIC LAB</span>
          {showTagline && (
            <span className={`mt-1.5 font-semibold tracking-wide truncate max-w-full ${taglineColor} ${cfg.tagline} ${taglineClassName}`}>
              Detect <span className="opacity-40">|</span> Diagnose <span className="opacity-40">|</span> Deliver
            </span>
          )}
        </div>
      </div>
      

    </div>
  );
}
