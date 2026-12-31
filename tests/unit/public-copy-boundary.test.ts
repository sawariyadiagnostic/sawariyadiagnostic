import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const publicCopyFiles = [
  'src/data/website-content.ts',
  'src/lib/search-fuse.ts',
  'src/components/Hero.tsx',
  'src/components/TestCatalog.tsx',
  'src/components/ui/TestCard.tsx',
  'src/components/catalog/TestDetailModal.tsx',
  'src/components/ClinicalTrustSection.tsx',
  'src/components/Contact.tsx',
  'src/components/Services.tsx',
  'src/components/Team.tsx',
  'src/components/HomeCollection.tsx',
  'src/components/Footer.tsx',
  'src/components/ui/LegalModal.tsx',
  'src/components/ui/ReportDownloadModal.tsx',
  'src/config/site.ts',
  'index.html',
  'metadata.json',
  'public/og-image.svg',
  'public/ai.txt',
].map((file) => resolve(process.cwd(), file));

const publicCopy = publicCopyFiles
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

describe('public copy claim boundary', () => {
  it('uses request language for visitor actions and avoids unsupported handoff labels', () => {
    expect(publicCopy).not.toMatch(/Find Test(?!s by Topic)|Explore Health Packages|Book Doorstep Sample|Book Home Sample Visit|WhatsApp Doctor Consultation|Patient Lab Portal|Call 24\*7 Helpline/i);
    expect(publicCopy).toMatch(/Book Home Collection|Ask the lab|Request home collection|Request a test/i);
  });

  it('does not publish unsupported speed or instant-confirmation promises', () => {
    expect(publicCopy).not.toMatch(/Immediate STAT turnaround|Quick Reports|Quick turnaround time|Instant confirmation/i);
  });

  it('does not publish unsupported performance metrics', () => {
    expect(publicCopy).not.toMatch(/Clinical Accuracy|Patients in 2026|Automated Tests|High-precision analyzers|Validated Profiles|State-of-the-art equipment|Experienced pathologists|(?:7,000|10,000|180)\+/i);
  });

  it('does not publish unapproved operational or laboratory capability claims', () => {
    expect(publicCopy).not.toMatch(/Open 24 hours|trained phlebotomist|automated|\bQC\b|sterile|safe and hygienic|Hygienic Collection|high-throughput|bookingsLast6Months|535 in last 6 months/i);
  });

  it('does not publish unapproved legal, facility, or live-booking promises', () => {
    expect(publicCopy).not.toMatch(/live available time slots|dedicated patient parking|sample collection rooms|Online Appointment & Doctor Desk|Emergency & Lab Director|policy confirms compliance|will never be sold|regular subsidized|free diabetes checks/i);
  });

  it('does not label handoffs as completed services or doctor consultation', () => {
    expect(publicCopy).not.toMatch(/Patient Lab Portal|WhatsApp Doctor Consultation|Chat with Doctor|Call 24\*7 Helpline/i);
  });

  it('does not publish report-like patient fixtures or verification promises', () => {
    expect(publicCopy).not.toMatch(/Sample #SD-|MD Sign-off|QR-Secured|14\.2 g\/dL|2\.4 mIU\/L|92 mg\/dL|Free Home Visit \(₹0\)|>Verified</i);
  });

  it('does not advertise removed public health packages', () => {
    const packageCopyFiles = [
      'src/components/Hero.tsx',
      'src/components/Contact.tsx',
      'src/data/website-content.ts',
      'index.html',
      'public/ai.txt',
      'public/manifest.webmanifest',
      'public/og-image.svg',
    ];
    const copy = packageCopyFiles.map((file) => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n');
    expect(copy).not.toMatch(/health packages?|test or package|package deals|tests • health packages/i);
    expect(readFileSync(resolve(process.cwd(), 'public/ai.txt'), 'utf8')).not.toMatch(/^Services:.*health checkups?/im);
  });

  it('uses base-relative manifest URLs for the GitHub Pages project path', () => {
    const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'public/manifest.webmanifest'), 'utf8'));
    expect(manifest.start_url).toBe('./');
    expect(manifest.icons[0].src).toBe('./brand/icon-192.png');
    expect(manifest.icons[1].src).toBe('./brand/icon-512.png');
    expect(manifest.icons.some((icon: { src: string }) => icon.src.includes('sawariya-dna-original.svg'))).toBe(false);
  });

  it('uses approved operational copy instead of repetitive fallback disclaimers', () => {
    expect(publicCopy).toContain('Home collection: 07:00 AM–07:00 PM');
    expect(publicCopy).toMatch(/open 24×7/i);
    expect(publicCopy).not.toMatch(/walk-in patients|emergency from hospitals|hospital emergencies/i);
    expect(publicCopy).toContain('Reports verified within 12 hours');
    expect(publicCopy).not.toMatch(/Confirm current scope with the lab|Diagnostic facility details to be confirmed|Timing subject to confirmation|Collection process to be confirmed|Availability subject to confirmation|confirm current facility|confirm appointment and collection options/i);
  });

  it('does not expose turnaround implementation fields in public renderers', () => {
    const rendererCopy = [
      'src/lib/search-fuse.ts',
      'src/components/ui/TestCard.tsx',
      'src/components/catalog/TestDetailModal.tsx',
    ].map((file) => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n');
    expect(rendererCopy).not.toContain('turnaroundTime');
    expect(rendererCopy).not.toMatch(/No Fasting Needed|10-12 Hrs Fasting/i);
  });

  it('defers medication and insulin timing to prescribing doctors without unconditional hold orders', () => {
    const clinicalGuidanceFiles = [
      'src/components/HomeCollection.tsx',
      'src/components/PreparationGuidePage.tsx',
      'src/components/FaqPage.tsx',
      'src/data/patientFaq.ts',
      'src/components/PanelLandingPage.tsx',
      'src/components/catalog/ClinicalPanelDetailModal.tsx',
      'src/components/catalog/TestDetailModal.tsx',
      'src/data/preparationGuide.ts',
      'src/data/clinicalPanelManifest.ts',
      'index.html',
    ].map((file) => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n');
    expect(clinicalGuidanceFiles).not.toMatch(/Hold for Breakfast|Hold diabetes insulin|Never skip routine blood pressure medicines|take daily thyroid medicine after the morning draw|Take your daily thyroid medicine.*AFTER the morning blood draw/i);
    expect(clinicalGuidanceFiles).toMatch(/prescribing doctor/i);
  });

  it('normalizes .html suffix in App.tsx so Cloudflare clean URLs render subpages properly', () => {
    const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSource).toContain("replace(/\\.html$/i, '')");
    expect(appSource).toContain("normalizedRoute === 'preparation-guide'");
    expect(appSource).toContain("normalizedRoute === 'faq'");
    expect(appSource).toContain("normalizedRoute === 'service-areas'");
    expect(appSource).toContain('PANEL_PAGES_BY_SLUG.get(normalizedRoute)');
  });

  it('never claims NABL accreditation or ISO 15189 compliance anywhere in public files or legal charters', () => {
    const nonNablFiles = [
      'src/config/site.ts',
      'src/data/privacy-policy.ts',
      'src/data/terms-patient-rights.ts',
      'src/data/quality-community-charter.ts',
      'src/data/locationPages.ts',
      'src/components/LocationLandingPage.tsx',
      'src/data/panelPages.ts',
      'src/components/PanelLandingPage.tsx',
      'src/data/patientFaq.ts',
      'src/components/FaqPage.tsx',
      'docs/legal/privacy-policy.md',
      'docs/legal/terms-and-patient-rights.md',
      'docs/legal/quality-community-charter.md',
      'index.html',
      'public/ai.txt',
      'public/og-image.svg',
    ].map((file) => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n');
    expect(nonNablFiles).not.toMatch(/\bNABL\b|ISO\s*15189|\bAccredited Reference\b|Accreditation details available|accreditation standards|accreditation rules|accreditation audit/i);
  });
});
