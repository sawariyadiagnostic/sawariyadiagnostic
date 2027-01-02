import { CENTRAL_LAB_HUB, OUTSTATION_COLLECTION_POLICY } from './serviceCoverage';

export type FaqCategoryId =
  | 'timings-coverage'
  | 'booking-pricing'
  | 'fasting-prep'
  | 'reports-privacy';

export interface FaqCategoryMeta {
  id: FaqCategoryId;
  label: string;
  description: string;
}

export interface FaqItem {
  id: string;
  category: FaqCategoryId;
  question: string;
  answer: string;
  keywords: readonly string[];
  relatedLink?: {
    label: string;
    href: string;
  };
}

export const FAQ_CATEGORIES: readonly FaqCategoryMeta[] = [
  {
    id: 'timings-coverage',
    label: 'Home Collection & Areas',
    description: 'Lab timings, single-prick draws, and village/city corridors.',
  },
  {
    id: 'booking-pricing',
    label: 'Booking & Bundle Pricing',
    description: 'Published rates, pay-after-collection, and panel consolidation.',
  },
  {
    id: 'fasting-prep',
    label: 'Fasting & Medicines',
    description: 'Water, morning chai, and doctor-first medication safety.',
  },
  {
    id: 'reports-privacy',
    label: 'Reports & Privacy',
    description: 'Turnaround windows, OTP online downloads, and patient data rights.',
  },
] as const;

export const PATIENT_FAQS: readonly FaqItem[] = [
  {
    id: 'hours-coverage',
    category: 'timings-coverage',
    question: 'What are the lab timings and home sample collection areas in Charkhi Dadri?',
    answer: `Our central laboratory at ${CENTRAL_LAB_HUB.address} is open 24×7. Home sample collection runs daily from ${CENTRAL_LAB_HUB.homeCollectionHours} across Charkhi Dadri city and 185+ towns & villages across Dadri, Loharu, Mahendragarh & Narnaul.`,
    keywords: ['timings', 'hours', 'open', 'charkhi dadri', 'address', '24x7', 'home collection'],
    relatedLink: {
      label: 'Check 185+ service areas →',
      href: './service-areas.html',
    },
  },
  {
    id: 'extended-corridors',
    category: 'timings-coverage',
    question: 'Do you cover Delhi, Gurugram, Loharu, Mahendragarh, Narnaul & other districts?',
    answer: `Yes. Beyond Charkhi Dadri, home sample collection is active across Loharu, Mahendragarh, Narnaul, Bhiwani, Rewari, Jhajjar, Rohtak, Gurugram, and Delhi—and any order of ₹${OUTSTATION_COLLECTION_POLICY.minimumOrderInr.toLocaleString('en-IN')} or more qualifies for home collection requests across Haryana, Delhi, and Rajasthan (subject to slot and route confirmation). A smaller branch lab for Mahendragarh & Narnaul is currently in preparation and not yet open for in-person lab visits.`,
    keywords: ['delhi', 'gurugram', 'loharu', 'mahendragarh', 'narnaul', 'bhiwani', 'rewari', 'jhajjar', 'rohtak', 'outstation', '1000'],
    relatedLink: {
      label: 'Browse regional corridor pages →',
      href: './service-areas.html',
    },
  },
  {
    id: 'single-prick',
    category: 'timings-coverage',
    question: 'Can multiple tests be collected in a single home visit?',
    answer:
      'Yes. Multiple tests in a panel are taken using the required single-use vacuum tubes during one doorstep visit and carried in temperature-monitored cold-chain boxes to our Loharu Road central lab.',
    keywords: ['single prick', 'vacutainer', 'multiple tests', 'cold chain', 'home visit'],
  },
  {
    id: 'payment-and-rates',
    category: 'booking-pricing',
    question: 'How do transparent prices and payment work for home collection?',
    answer:
      'All 12 clinical panels and 90 individual tests display published laboratory tariffs upfront (with outsourced partner-lab tests clearly labeled). No advance online payment is required when requesting a home collection slot—patients can pay after sample collection via Cash or UPI, with the final bill confirmed at the lab desk.',
    keywords: ['price', 'cost', 'cash', 'upi', 'pay', 'charges', 'fee'],
    relatedLink: {
      label: 'Browse published tests & panels →',
      href: './#tests',
    },
  },
  {
    id: 'bundle-consolidation',
    category: 'booking-pricing',
    question: 'Why did my selected subtotal decrease when I added a Clinical Panel?',
    answer:
      'Individual catalog tests function as basic units inside our multi-analyte clinical panels. When you select overlapping individual tests (such as CBC or Platelet Count) and then add a covering panel like Complete Hemogram (CBC + ESR), the booking tray automatically replaces those individual tests with the bundled panel rate so you are never charged twice.',
    keywords: ['bundle', 'panel', 'price drop', 'subtotal', 'cbc', 'hemogram', 'consolidation'],
    relatedLink: {
      label: 'See Complete Hemogram (CBC + ESR) →',
      href: './panel-hemogram.html',
    },
  },
  {
    id: 'prescription-whatsapp',
    category: 'booking-pricing',
    question: 'Can I send a doctor prescription photo to confirm test rates?',
    answer:
      'Yes. Tap "Send Prescription for Quote" to share your doctor slip on WhatsApp. Prescription images are used solely to confirm your test pricing and home collection timing, and are deleted from reception devices within 30 days.',
    keywords: ['prescription', 'whatsapp', 'quote', 'slip', 'photo'],
  },
  {
    id: 'fasting-prep',
    category: 'fasting-prep',
    question: 'Do I need to fast before my blood test?',
    answer:
      'Fasting depends on the investigation. Lipid Profile and Fasting Glucose generally require 8–12 hours of overnight fasting with plain water allowed, while Complete Hemogram (CBC + ESR) and Thyroid Profile (T3, T4, TSH) do not require strict fasting. Never stop diabetes tablets, insulin, BP, or thyroid medication without checking with your prescribing doctor first.',
    keywords: ['fasting', 'bhukhe pet', 'glucose', 'lipid', 'thyroid', 'medicine', 'insulin'],
    relatedLink: {
      label: 'Read full fasting & morning chai guide →',
      href: './preparation-guide.html',
    },
  },
  {
    id: 'water-and-chai',
    category: 'fasting-prep',
    question: 'Can I drink plain water or morning tea/chai before a fasting sample?',
    answer:
      'Yes to plain water—staying hydrated keeps veins easier to access and does not break fasting. Wait until immediately after your blood draw before drinking tea, chai, coffee, milk, or juice if your test requires fasting, as milk and sugar alter glucose and lipid readings.',
    keywords: ['water', 'chai', 'tea', 'coffee', 'milk', 'morning'],
    relatedLink: {
      label: 'Check panel-by-panel chai rules →',
      href: './preparation-guide.html',
    },
  },
  {
    id: 'report-delivery',
    category: 'reports-privacy',
    question: 'When are diagnostic reports ready and how do I receive them?',
    answer:
      'Routine blood counts such as Complete Hemogram (CBC + ESR) are typically ready in 2–4 hours, and reports are verified within 12 hours. Digital PDF reports are available via OTP-verified online download, at our lab desk, or on WhatsApp by explicit patient request.',
    keywords: ['report', 'otp', 'download', 'pdf', 'time', 'turnaround', 'tat', 'whatsapp'],
  },
  {
    id: 'privacy-grievance',
    category: 'reports-privacy',
    question: 'How are patient reports and booking details kept private, and who handles data requests?',
    answer:
      'Diagnostic reports are confidential and accessed online using phone OTP verification. Your test selection tray on our website uses temporary memory rather than browser storage. For any data access, correction, or erasure request, contact our designated Grievance Officer Rupesh Kadian at info@sawariyadiagnostics.com or +91 83076 33852.',
    keywords: ['privacy', 'dpdp', 'grievance', 'confidential', 'delete', 'data', 'officer'],
  },
];
