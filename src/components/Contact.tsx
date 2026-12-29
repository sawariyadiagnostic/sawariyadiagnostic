'use client';

import { useState } from 'react';
import { siteConfig, telHref } from '@/config/site';
import { Clock, PhoneCall, MapPin, Navigation, ExternalLink, Mail, Phone } from 'lucide-react';
import { Button } from './ui/button';
import { footer } from '@/data/website-content';

export function Contact() {
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  return (
    <section id="contact" className="relative py-14 sm:py-16 lg:py-20 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-blue-50/90 border-0 px-3.5 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5 text-[#1D5B9B]" />
            <span className="text-xs font-bold text-[#1D5B9B] uppercase tracking-wider">Central Laboratory Location</span>
          </div>
          
          <h2 className="text-[clamp(1.75rem,1.2rem+2.5vw,2.75rem)] font-black text-slate-900 tracking-[-0.02em] leading-tight">
            Visit Our Lab
          </h2>
          
          <p className="text-sm sm:text-base text-slate-600 font-normal leading-[1.6]">
            Walk in on Loharu Road for blood tests, report help, or sample drop-off.
          </p>
        </div>

        {/* Interactive Google Map Embed & Location Card (Single outer card) */}
        <div className="max-w-5xl mx-auto mb-4 relative z-10">
          <div className="bg-white rounded-2xl overflow-hidden shadow-[0_8px_30px_rgb(15,23,42,0.05)] border border-slate-200/80 p-5 sm:p-8">
            <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              
              {/* Location Details (5 cols) */}
              <div className="lg:col-span-5 space-y-4 sm:space-y-5 min-w-0">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border-0 text-emerald-800 text-xs font-bold tabular-nums">
                    <span className="flex h-2 w-2 relative shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                    </span>
                    <span>Lab Open 24×7</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Lab Desk &amp; Directions
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] font-normal">
                    In-house blood testing on Loharu Road with no out-of-town shipping delay.
                  </p>
                </div>

                <div className="space-y-3.5 text-xs sm:text-sm text-slate-700 border-y border-slate-100 py-4">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 border-0 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4 text-[#1D5B9B]" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-600 block text-xs uppercase tracking-wider mb-0.5">Center Address</span>
                      <span className="text-slate-900 font-semibold leading-[1.6] break-words">{footer.contact.address}</span>
                      <span className="text-xs text-slate-600 block mt-0.5 font-medium">Opposite R.S. Sangwan Hospital • 1st Floor</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 border-0 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-emerald-700" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-600 block text-xs uppercase tracking-wider mb-0.5">Operating Hours</span>
                      <span className="text-[#1D5B9B] font-bold block leading-[1.6] tabular-nums">{siteConfig.claims.operatingHours}</span>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                    <a
                      href={telHref(siteConfig.contact.phone)}
                      className="min-h-[44px] p-3 rounded-xl bg-slate-50/70 hover:bg-blue-50/70 border-0 transition-colors group block cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                        <PhoneCall className="w-3.5 h-3.5 text-[#1D5B9B]" />
                        <span>Lab Reception Desk</span>
                      </div>
                      <div className="font-bold text-slate-900 group-hover:text-[#1D5B9B] text-xs sm:text-sm mt-0.5 tabular-nums">
                        {siteConfig.contact.phone}
                      </div>
                    </a>

                    <a
                      href={telHref(siteConfig.contact.emergencyPhone)}
                      className="min-h-[44px] p-3 rounded-xl bg-slate-50/70 hover:bg-blue-50/70 border-0 transition-colors group block cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                        <Phone className="w-3.5 h-3.5 text-[#1D5B9B]" />
                        <span>Secondary Lab Line</span>
                      </div>
                      <div className="font-bold text-slate-900 group-hover:text-[#1D5B9B] text-xs sm:text-sm mt-0.5 tabular-nums">
                        {siteConfig.contact.emergencyPhone}
                      </div>
                    </a>
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0 pt-0.5 text-xs">
                    <Mail className="w-4 h-4 text-slate-600 shrink-0" />
                    <span className="text-slate-600 font-medium">Official Lab Email:</span>
                    <a href={`mailto:${siteConfig.contact.email}`} className="text-[#1D5B9B] font-semibold hover:underline truncate">
                      {siteConfig.contact.email}
                    </a>
                  </div>
                </div>

                <div className="w-full pt-1">
                  <Button
                    asChild
                    className="action-button btn-primary squircle-btn apple-pressable min-h-11 sm:min-h-12 h-auto px-5 sm:px-7 text-xs sm:text-sm font-bold rounded-xl shadow-sm active:scale-[0.96] w-full sm:w-auto max-w-full cursor-pointer"
                  >
                    <a href={footer.contact.mapsLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center justify-center gap-2 max-w-full">
                      <Navigation className="w-4 h-4 shrink-0" />
                      <span>Open Google Maps Directions</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </Button>
                </div>
              </div>

              {/* Embedded Google Map Iframe (7 cols) */}
              <div className="lg:col-span-7">
                <div className="w-full h-[320px] sm:h-[400px] rounded-2xl overflow-hidden border border-slate-200/80 relative bg-slate-50">
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 z-[5] bg-slate-100 flex flex-col items-center justify-center gap-2 text-slate-600 pointer-events-none transition-opacity duration-300 ${
                      isMapLoaded ? 'opacity-0' : 'opacity-100 animate-pulse'
                    }`}
                  >
                    <MapPin className="w-7 h-7 text-slate-600" />
                    <span className="text-xs font-semibold">Loading map…</span>
                  </div>
                  <div className="absolute top-3 right-3 z-10 pointer-events-auto">
                    <a
                      href={footer.contact.mapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl squircle-btn apple-pressable bg-white/95 backdrop-blur-md text-xs font-semibold text-[#1D5B9B] shadow-md hover:bg-white hover:text-blue-800 transition-colors border border-slate-200/60 active:scale-[0.96]"
                      aria-label="View larger map in Google Maps"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>View larger map</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <iframe
                    title="Sawariya Diagnostic Lab Google Maps Location"
                    src={footer.contact.mapsEmbedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={true}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    onLoad={() => setIsMapLoaded(true)}
                    className="w-full h-full block"
                  />
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
