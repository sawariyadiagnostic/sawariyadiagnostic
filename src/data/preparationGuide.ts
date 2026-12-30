export interface PreparationRule {
  id: string;
  title: string;
  statusLabel: string;
  tone: 'emerald' | 'crimson' | 'blue' | 'amber';
  summary: string;
}

export interface OpdTimelineStep {
  timeLabel: string;
  title: string;
  detail: string;
  accent: 'blue' | 'amber' | 'emerald';
}

export const PREPARATION_RULES: PreparationRule[] = [
  {
    id: 'plain-water',
    title: 'Plain Drinking Water',
    statusLabel: 'Generally Allowed',
    tone: 'emerald',
    summary:
      '1–2 glasses of plain drinking water are usually allowed during overnight fasting before a blood draw (unless your doctor advises fluid restriction). Good hydration supports smoother, more comfortable sample collection.',
  },
  {
    id: 'chai-coffee-milk',
    title: 'Morning Chai, Coffee, Milk & Juice',
    statusLabel: 'Wait Until After Collection',
    tone: 'crimson',
    summary:
      'Tea, coffee, milk, sugar, and fruit juices affect lipid, glucose, and enzyme assays. For fasting investigations (such as Lipid Profile or Fasting Glucose), enjoy your morning tea or breakfast after your sample is collected.',
  },
  {
    id: 'diabetes-insulin',
    title: 'Diabetes Tablets & Insulin',
    statusLabel: 'Ask Prescribing Doctor First',
    tone: 'amber',
    summary:
      'Never stop, skip, or adjust insulin or diabetes medicines on your own. Fasting while taking blood-sugar medication can trigger low blood sugar (hypoglycemia). Ask your prescribing doctor whether to delay a morning dose until after collection, and book an early 7:00 AM slot.',
  },
  {
    id: 'bp-thyroid-regular-meds',
    title: 'Blood Pressure, Heart & Thyroid Medicines',
    statusLabel: 'Follow Doctor Guidance',
    tone: 'blue',
    summary:
      'Do not pause prescribed BP, heart, thyroid, or chronic-care medications without consulting your prescribing physician. Confirm with your doctor whether your morning dose should be taken with plain water before collection or immediately after, and inform our team of doses taken.',
  },
];

export const OPD_WORKFLOW_STEPS: OpdTimelineStep[] = [
  {
    timeLabel: '07:00 AM–10:30 AM',
    title: 'Morning Doorstep Sample Draw',
    detail:
      'Scheduled home sample collection across Charkhi Dadri and active corridors, using single-use vacutainer tubes sealed in a temperature-monitored cold-chain box.',
    accent: 'blue',
  },
  {
    timeLabel: '11:00 AM',
    title: 'In-House Lab Processing',
    detail:
      'Samples reach our Loharu Road central lab (Opposite R.S. Sangwan Hospital) and are logged and processed on our in-house analyzers without outstation shipping.',
    accent: 'blue',
  },
  {
    timeLabel: '02:00 PM',
    title: 'Clinical Verification & Digital Release',
    detail:
      'Routine blood counts are typically ready in 2–4 hours and verified reports within 2–12 hours, downloadable via OTP-verified online report lookup (or WhatsApp upon explicit patient request).',
    accent: 'amber',
  },
  {
    timeLabel: '05:00 PM',
    title: 'Ready for Evening Clinic Follow-Up',
    detail:
      'Carry your verified digital PDF report on your phone or collect a printed copy from our desk before your evening clinic consultation.',
    accent: 'emerald',
  },
];

export const PREPARATION_DISCLAIMER =
  'General pre-analytical overview for patient convenience only. Medication timing, fasting suitability for diabetics/pregnant patients/children, and fluid intake must always follow instructions from your treating or prescribing doctor.';
