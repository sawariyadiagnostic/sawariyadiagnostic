import { useState } from 'react';
import { ChevronDown, HelpCircle, MessageCircle } from 'lucide-react';
import { siteConfig, whatsappHref } from '@/config/site';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const PATIENT_FAQS: FaqItem[] = [
  {
    id: 'hours-coverage',
    question: 'What are the lab timings and home sample collection areas in Charkhi Dadri?',
    answer:
      'Our central laboratory at 1st Floor, Opposite R.S. Sangwan Hospital, Loharu Road, Charkhi Dadri is open 24×7. Home sample collection runs daily from 07:00 AM–07:00 PM across Charkhi Dadri city and 185+ towns & villages across Dadri, Loharu, Mahendragarh & Narnaul.',
  },
  {
    id: 'report-delivery',
    question: 'When are diagnostic reports ready and how do I receive them?',
    answer:
      'Routine blood counts such as Complete Hemogram (CBC + ESR) are typically ready in 2–4 hours, and reports are verified within 12 hours. Digital PDF reports are available via OTP-verified online download, at our lab desk, or on WhatsApp by explicit patient request.',
  },
  {
    id: 'fasting-prep',
    question: 'Do I need to fast before my blood test?',
    answer:
      'Fasting depends on the investigation. Lipid Profile and Fasting Glucose generally require 8–12 hours of overnight fasting with plain water allowed, while Complete Hemogram (CBC + ESR) does not require fasting. Never stop diabetes tablets, insulin, BP, or thyroid medication without checking with your prescribing doctor first.',
  },
  {
    id: 'prescription-whatsapp',
    question: 'Can I send a doctor prescription photo to confirm test rates?',
    answer:
      'Yes. Tap "Send Prescription for Quote" to share your doctor slip on WhatsApp. Prescription images are used solely to confirm your test pricing and home collection timing, and are deleted from reception devices within 30 days.',
  },
  {
    id: 'single-prick',
    question: 'Can multiple tests be collected in a single home visit?',
    answer:
      'Yes. Multiple tests in a panel are taken using the required single-use vacuum tubes during one doorstep visit and carried in temperature-monitored cold-chain boxes to our Loharu Road central lab.',
  },
  {
    id: 'extended-corridors',
    question: 'Do you cover Delhi, Gurugram, Loharu, Mahendragarh, Narnaul & other districts?',
    answer:
      'Yes. Beyond Charkhi Dadri, home sample collection is active across Loharu, Mahendragarh, Narnaul, Bhiwani, Rewari, Jhajjar, Rohtak, Gurugram, and Delhi—and any order of ₹1,000 or more qualifies for home collection requests across Haryana, Delhi, and Rajasthan (subject to slot and route confirmation). A smaller branch lab for Mahendragarh & Narnaul is currently in preparation and not yet open for in-person lab visits.',
  },
];

export function PatientFaqSection() {
  const [openId, setOpenId] = useState<string>(PATIENT_FAQS[0].id);
  const whatsappQuestionUrl = whatsappHref(
    'Hello Sawariya Diagnostic Lab, I have a question about a test, preparation instructions, or home sample collection.',
  );

  return (
    <section id="faq" aria-labelledby="faq-heading" className="relative bg-slate-50/60 py-14 sm:py-16 lg:py-20 border-t border-slate-200/70">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-10 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border-0 bg-blue-50/90 px-3.5 py-1">
            <HelpCircle className="h-3.5 w-3.5 text-[#1D5B9B]" aria-hidden="true" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#1D5B9B]">Patient Questions</span>
          </div>
          <h2 id="faq-heading" className="text-[clamp(1.5rem,1.1rem+2vw,2.25rem)] font-black text-slate-900 tracking-[-0.02em] leading-tight">
            Before You Request a Test
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-[1.6]">
            Clear answers on home collection timings, fasting preparation, and report verification at {siteConfig.name}.
          </p>
        </div>

        <div className="space-y-3">
          {PATIENT_FAQS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-button-${item.id}`;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgb(15,23,42,0.04)] overflow-hidden transition-colors hover:border-[#1D5B9B]/40"
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="w-full min-h-12 px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer text-slate-900 font-bold text-sm leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#1D5B9B] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="px-4 sm:px-5 pb-4 pt-3 text-xs sm:text-sm text-slate-600 leading-[1.6] border-t border-slate-100 bg-slate-50/40"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {whatsappQuestionUrl && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="./preparation-guide.html"
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-[14px] bg-white hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 text-xs sm:text-sm font-bold text-[#1D5B9B] transition-colors"
            >
              <span>Read Fasting &amp; Preparation Guide →</span>
            </a>
            <a
              href={whatsappQuestionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-[14px] bg-slate-100 hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 text-xs sm:text-sm font-bold text-[#102A43] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#04724D]" aria-hidden="true" />
              <span>Ask another question on WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
