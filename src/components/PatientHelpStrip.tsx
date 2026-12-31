import { ArrowRight, HelpCircle, MapPin, ShieldCheck } from 'lucide-react';

export function PatientHelpStrip() {
  return (
    <section
      id="patient-guides"
      aria-labelledby="patient-guides-heading"
      className="relative bg-slate-50/60 py-10 sm:py-12 border-t border-slate-200/70"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border-0 bg-blue-50/90 px-3 py-1">
              <HelpCircle className="h-3.5 w-3.5 text-[#1D5B9B]" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#1D5B9B]">
                Patient Questions &amp; Guides
              </span>
            </div>
            <h2
              id="patient-guides-heading"
              className="text-lg sm:text-xl font-black text-slate-900 tracking-[-0.02em] leading-tight"
            >
              Answers on Fasting, Home Collection &amp; Reports
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-[1.6]">
              Browse full FAQs on timings, OTP report downloads, bundle savings, and privacy—or jump directly to our preparation and coverage guides.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="./faq.html"
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-[#1D5B9B] hover:bg-blue-800 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors"
            >
              <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Read Patient FAQs</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <a
              href="./preparation-guide.html"
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 px-3.5 py-2.5 text-xs font-bold text-slate-800 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>Fasting &amp; Chai Guide</span>
            </a>
            <a
              href="./service-areas.html"
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 px-3.5 py-2.5 text-xs font-bold text-slate-800 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>185+ Areas</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
