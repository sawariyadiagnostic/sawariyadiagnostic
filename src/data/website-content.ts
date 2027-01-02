
import { siteConfig } from '../config/site';
import {
  CalendarCheck,
  Home,
  Microscope,
  FileCheck,
  Clock,
  Users,
  Shield,
  Droplets,
  Gauge,
  SlidersHorizontal,
  FlaskConical,
  Thermometer,
  HeartPulse,
  TestTube2,
} from 'lucide-react';

export const navigation = {
  links: [
    { label: 'Tests', href: 'tests' },
    { label: 'About', href: 'about' },
    { label: 'Services', href: 'services' },
    { label: 'Our Team', href: 'team' },
    { label: 'Contact', href: 'contact' },
  ]
};

export const about = {
  journeySteps: [
    {
      icon: CalendarCheck,
      title: 'Appointment Request',
      description: 'Contact the lab to ask about appointment options',
      color: 'accent-teal',
    },
    {
      icon: Home,
      title: 'Sample Collection',
      description: 'Home collection can be requested through the appointment desk',
      color: 'accent-blue',
    },
    {
      icon: Microscope,
      title: 'Lab Analysis',
      description: "Samples handled according to the lab's documented process",
      color: 'accent-emerald',
    },
    {
      icon: FileCheck,
      title: 'Report Assistance',
      description: 'Call or WhatsApp the lab desk for help with your report',
      color: 'accent-purple',
    },
  ],
  features: [
    'Documented laboratory process',
    'Reports verified within 12 hours',
    'Home collection 07:00 AM–07:00 PM',
    'Affordable pricing',
    'Home sample collection',
    'Report Assistance',
  ]
};

export const contact = {
  infoCards: [
    {
      icon: FileCheck,
      title: 'Choose Your Tests',
      description: 'Select from our individual diagnostic test menu.',
      color: 'accent-teal',
    },
    {
      icon: Home,
      title: 'Home or Lab Visit',
      description: 'Get sample collected at home or visit our nearest center',
      color: 'accent-blue',
    },
    {
      icon: Clock,
      title: 'Report Assistance',
      description: 'Call or WhatsApp the lab desk for help with your report',
      color: 'accent-emerald',
    },
  ]
};

export const hero = {
  trustIndicators: [
    {
      icon: Clock,
      title: 'Home Collection Hours',
      subtitle: 'Home collection 07:00 AM–07:00 PM',
      color: 'accent-emerald'
    },
    {
      icon: Shield,
      title: 'Documented process',
      subtitle: 'Reports verified within 12 hours',
      color: 'accent-blue'
    },
    {
      icon: Users,
      title: 'Lab contact',
      subtitle: 'Reports verified within 12 hours',
      color: 'accent-purple'
    }
  ]
};

export const footer = {
  description: `${siteConfig.name} provides patient-focused diagnostic testing and home sample collection in ${siteConfig.location.city}.`,
  quickLinks: [
    { label: 'Home', href: 'hero' },
    { label: 'About Us', href: 'about' },
    { label: 'Services', href: 'services' },
    { label: 'Test Menu', href: 'tests' },
    { label: 'Contact & Map', href: 'contact' },
  ],
  services: [
    { label: 'Blood Tests', href: 'tests', query: 'blood' },
    { label: 'Thyroid Tests', href: 'tests', query: 'thyroid' },
    { label: 'Cholesterol Tests', href: 'tests', query: 'cholesterol' },
    { label: 'Blood Glucose Tests', href: 'tests', query: 'glucose' },
    { label: 'Home Collection', href: 'home-collection', query: undefined },
  ],
  contact: {
    address: siteConfig.location.address,
    phone: siteConfig.contact.phone,
    emergencyPhone: siteConfig.contact.emergencyPhone,
    whatsapp: siteConfig.contact.whatsapp,
    email: siteConfig.contact.email,
    mapsLink: siteConfig.location.mapsUrl,
    mapsEmbedUrl: "https://maps.google.com/maps?q=28.594492,76.260972&z=16&output=embed"
  }
};

export const services = {
  list: [
    {
      title: 'Blood Counts & CBC',
      description: 'Complete 5-part blood count, platelets, ESR & blood-thinning INR checks for anemia, infection, and pre-op screening.',
      icon: Droplets,
      tatLabel: '2–4 hrs',
      searchQuery: 'CBC',
      biomarkers: ['CBC', 'Platelet Count', 'ESR', 'PT / INR'],
    },
    {
      title: 'Diabetes & Blood Sugar',
      description: '3-month average HbA1c plus fasting, post-meal, and random blood sugar checks with clear digital reports.',
      icon: Gauge,
      tatLabel: 'Same day',
      searchQuery: 'Sugar',
      biomarkers: ['HbA1c', 'Fasting Sugar', 'PP Sugar', 'Random Sugar'],
    },
    {
      title: 'Thyroid & Hormones',
      description: 'In-house thyroid TSH, Free T3 & T4, Vitamin D, and Vitamin B12 panels for fatigue, weight, and hormone checks.',
      icon: SlidersHorizontal,
      tatLabel: '12 hrs',
      searchQuery: 'Thyroid',
      biomarkers: ['Thyroid TSH', 'Free T3 & T4', 'Vitamin D', 'Vitamin B12'],
    },
    {
      title: 'Kidney, Liver & Electrolytes',
      description: 'KFT (with eGFR), Direct ISE 4 Electrolytes (+₹200 add-on or ₹350 standalone), LFT (+GGT ₹200) & gout uric acid checks.',
      icon: FlaskConical,
      tatLabel: '4–6 hrs',
      searchQuery: 'KFT',
      biomarkers: ['KFT', 'Electrolytes', 'LFT', 'Uric Acid'],
    },
    {
      title: 'Fever & Infection Tests',
      description: 'Complete fever workup covering malaria antigen, typhoid Widal & Typhi Dot (IgG/IgM), and combined Dengue NS1 + IgG/IgM card.',
      icon: Thermometer,
      tatLabel: '2–6 hrs',
      searchQuery: 'Fever',
      biomarkers: ['Malaria Antigen', 'Widal Typhoid', 'Typhi Dot', 'Dengue Card'],
    },
    {
      title: 'Heart & Cholesterol Risk',
      description: 'Cholesterol, triglycerides, and cardiac Troponin I & T markers run on-site for heart risk and chest-pain workups.',
      icon: HeartPulse,
      tatLabel: '6 hrs',
      searchQuery: 'Lipid',
      biomarkers: ['Cholesterol', 'Triglycerides', 'Troponin I', 'Troponin T'],
    },
    {
      title: 'Allergy, Joint & Inflammation',
      description: 'Quantitative CRP, rheumatoid arthritis factor, Total IgE allergy antibody, and celiac gluten screening.',
      icon: Shield,
      tatLabel: 'Same day',
      searchQuery: 'Serology',
      biomarkers: ['CRP', 'RA Factor', 'Total IgE', 'Celiac (tTG-IgA)'],
    },
    {
      title: 'Blood Group & General Lab',
      description: 'ABO & Rh blood typing, bleeding & clotting time, and pancreatic enzyme checks (amylase & lipase).',
      icon: TestTube2,
      tatLabel: '2–6 hrs',
      searchQuery: 'Blood Group',
      biomarkers: ['Blood Group & Rh', 'BT / CT', 'Serum Amylase', 'Serum Lipase'],
    },
  ]
};

export const homeCollection = {
  title: "Home Collection Service",
  subtitle: "Home collection is available from 07:00 AM to 07:00 PM through the appointment desk.",
  features: [
    "Charkhi Dadri & Surrounding Areas",
    "Early Fasting Slots (From 07:00 AM)",
    "Senior Citizen Priority Care",
    "OTP-Verified Online Report Download"
  ]
};
