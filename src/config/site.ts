export const siteConfig = {
  name: 'Sawariya Diagnostic Lab',
  shortName: 'Sawariya Diagnostic',
  tagline: 'Detect • Diagnose • Deliver',
  publicBasePath: '/',
  legalReviewStatus: 'owner-review-required',
  location: {
    address: '1st Floor, Opposite R.S. Sangwan Hospital, Loharu Road, Charkhi Dadri, Haryana 127306',
    city: 'Charkhi Dadri',
    region: 'Haryana',
    postalCode: '127306',
    country: 'IN',
    mapsUrl: 'https://maps.app.goo.gl/Kcxzwy1dq65FB6g8A',
  },
  contact: {
    phone: import.meta.env.VITE_LAB_PHONE || '+91 99919 41207',
    emergencyPhone: import.meta.env.VITE_EMERGENCY_PHONE || '+91 70152 90782',
    whatsapp: import.meta.env.VITE_LAB_WHATSAPP || '919991941207',
    email: import.meta.env.VITE_LAB_EMAIL || 'info@sawariyadiagnostics.com',
  },
  brand: { red: '#C62828', blue: '#155E9A', brown: '#7A4B2A', navy: '#102A43', cream: '#F8FAFC' },
  integrations: {
    bookingUrl: import.meta.env.VITE_BOOKING_URL || '',
    calNamespace: 'sawariya-booking',
    calLink: 'sawariya-lab/30min',
  },
  claims: {
    accreditation: import.meta.env.VITE_ACCREDITATION_CLAIM || 'Accreditation details available on request',
    operatingHours: import.meta.env.VITE_OPERATING_HOURS || 'Home collection: 07:00 AM–07:00 PM • Lab open 24*7',
    reportTurnaround: import.meta.env.VITE_REPORT_TAT || 'Reports verified within 12 hours',
    serviceArea: import.meta.env.VITE_SERVICE_AREA || 'Charkhi Dadri and nearby areas',
  },
} as const;

export function validateSiteConfig(config = siteConfig) {
  const required = [
    config.name,
    config.shortName,
    config.location.address,
    config.location.city,
    config.location.region,
    config.location.postalCode,
    config.contact.phone,
    config.contact.emergencyPhone,
    config.contact.whatsapp,
    config.contact.email,
  ];
  if (required.some((value) => !value.trim())) throw new Error('Required public site configuration is missing');
  if (!config.publicBasePath.startsWith('/') || !config.publicBasePath.endsWith('/')) throw new Error('Invalid public base path');
  if (!config.integrations.calNamespace.trim() || !config.integrations.calLink.trim()) throw new Error('Appointment provider is not configured');
  if (!config.claims.operatingHours.trim()) throw new Error('Operating hours are missing');
  if (config.legalReviewStatus !== 'owner-review-required') throw new Error('Legal review status must remain explicit');
  if (config.location.country !== 'IN') throw new Error('Unsupported site country');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(config.contact.email)) throw new Error('Invalid public contact email');
  if (config.contact.phone.replace(/\D/g, '').length < 10) throw new Error('Invalid public lab phone');
  if (config.contact.emergencyPhone.replace(/\D/g, '').length < 10) throw new Error('Invalid public emergency phone');
  if (config.contact.whatsapp.replace(/\D/g, '').length < 10) throw new Error('Invalid public WhatsApp number');
  return config;
}

validateSiteConfig();

export function buildTestShareUrl(testId: string, origin = window.location.origin) {
  const url = new URL(siteConfig.publicBasePath, origin);
  url.hash = `/test/${encodeURIComponent(testId)}`;
  return url.toString();
}

export function telHref(value: string) {
  if (value.startsWith('YOUR_')) return undefined;
  const sanitized = value.replace(/[^\d+]/g, '');
  return sanitized.length >= 10 ? `tel:${sanitized}` : undefined;
}

export function whatsappHref(message: string) {
  if (siteConfig.contact.whatsapp.startsWith('YOUR_')) return undefined;
  const digits = siteConfig.contact.whatsapp.replace(/\D/g, '');
  if (digits.length < 10) return undefined;
  const cleanMessage = [...message]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return (code >= 32 && code !== 127) || code === 9 || code === 10;
    })
    .join('')
    .slice(0, 4000);
  return `https://wa.me/${digits}?text=${encodeURIComponent(cleanMessage)}`;
}
