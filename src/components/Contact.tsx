'use client';

import { siteConfig, telHref } from '@/config/site';
import { Clock, PhoneCall, MapPin, Navigation, ExternalLink, Mail, Phone } from 'lucide-react';
import { footer } from '@/data/website-content';

export function Contact() {
  return (
    <section id="contact" className="relative py-14 sm:py-16 lg:py-20 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-blue-50/90 border-0 px-3.5 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5 text-[#1D5B9B]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#1D5B9B] uppercase tracking-wider">Central Laboratory Location</span>
          </div>

          <h2 className="text-[clamp(1.75rem,1.2rem+2.5vw,2.75rem)] font-black text-slate-900 tracking-[-0.02em] leading-tight">
            Visit Our Lab
          </h2>

          <p className="text-sm sm:text-base text-slate-600 font-normal leading-[1.6]">
            Walk in on Loharu Road for blood tests, report help, or sample drop-off.
          </p>
        </div>

        {/* Single Clean Location & Contact Card (Directions-only — no embedded map iframe) */}
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(15,23,42,0.05)] border border-slate-200/80 p-5 sm:p-8 space-y-6">
            {/* Live status pill */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border-0 text-emerald-800 text-xs font-bold tabular-nums">
                <span className="flex h-2 w-2 relative shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span>Lab Open 24×7</span>
              </div>
            </div>

            {/* Address & Home Collection Window */}
            <div className="grid sm:grid-cols-2 gap-5 border-y border-slate-100 py-5 text-xs sm:text-sm">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border-0 flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4 text-[#1D5B9B]" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <span className="font-bold text-slate-600 block text-xs uppercase tracking-wider">Center Address</span>
                  <span className="text-slate-900 font-semibold leading-[1.6] block break-words">
                    {footer.contact.address}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border-0 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <span className="font-bold text-slate-600 block text-xs uppercase tracking-wider">Home Collection Hours</span>
                  <span className="text-[#1D5B9B] font-bold block leading-[1.6] tabular-nums">
                    Home collection: 07:00 AM–07:00 PM
                  </span>
                </div>
              </div>
            </div>

            {/* Phone Tap Rows */}
            <div className="grid sm:grid-cols-2 gap-3">
              <a
                href={telHref(siteConfig.contact.phone)}
                className="min-h-[44px] p-3.5 rounded-xl bg-slate-50/70 hover:bg-blue-50/70 border-0 transition-colors group flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                    <PhoneCall className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                    <span>Lab Reception Desk</span>
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-[#1D5B9B] text-sm mt-0.5 tabular-nums">
                    {siteConfig.contact.phone}
                  </div>
                </div>
              </a>

              <a
                href={telHref(siteConfig.contact.emergencyPhone)}
                className="min-h-[44px] p-3.5 rounded-xl bg-slate-50/70 hover:bg-blue-50/70 border-0 transition-colors group flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                    <Phone className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                    <span>Secondary Lab Line</span>
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-[#1D5B9B] text-sm mt-0.5 tabular-nums">
                    {siteConfig.contact.emergencyPhone}
                  </div>
                </div>
              </a>
            </div>

            {/* Email + Single Clinical-Blue Google Maps Directions Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="inline-flex min-h-[44px] items-center gap-2 text-xs sm:text-sm font-semibold text-[#1D5B9B] hover:underline truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
              >
                <Mail className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                <span className="truncate">{siteConfig.contact.email}</span>
              </a>

              <a
                href={footer.contact.mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] sm:min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 px-5 sm:px-6 rounded-xl bg-[#1D5B9B] hover:bg-blue-800 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Get Directions on Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
