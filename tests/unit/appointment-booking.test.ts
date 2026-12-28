import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('appointment booking integration contract', () => {
  const homeCollectionSource = readFileSync(
    resolve(process.cwd(), 'src/components/HomeCollection.tsx'),
    'utf8',
  );
  const bookingCardSource = readFileSync(
    resolve(process.cwd(), 'src/components/booking/HomeVisitBookingCard.tsx'),
    'utf8',
  );
  const contactSource = readFileSync(
    resolve(process.cwd(), 'src/components/Contact.tsx'),
    'utf8',
  );

  it('houses the native Flabs Pre-Booking card in HomeCollection and removes third-party Cal.com embeds', () => {
    expect(homeCollectionSource).toContain('HomeVisitBookingCard');
    expect(homeCollectionSource).not.toContain('@calcom/embed-react');
    expect(homeCollectionSource).not.toContain('cal.com');
    expect(contactSource).not.toContain('HomeVisitBookingCard');
    expect(contactSource).not.toContain('@calcom/embed-react');
  });

  it('provides an in-place expandable booking form with honest static and live Worker paths', () => {
    expect(homeCollectionSource).toContain('const [showBookingForm, setShowBookingForm] = useState(false);');
    expect(homeCollectionSource).toContain('Book home visit or lab slot');
    expect(homeCollectionSource).toContain('Hide booking form');
    expect(bookingCardSource).toContain('/booking/status?trackingToken=');
    expect(bookingCardSource).toContain('TurnstileWidget');
    expect(bookingCardSource).toContain('buildWhatsAppBookingUrl');
    expect(bookingCardSource).not.toMatch(/localStorage|sessionStorage/);
  });

  it('enforces that no component under src/components retains third-party Cal.com embeds', () => {
    const componentDir = resolve(process.cwd(), 'src/components');
    const getTsxFiles = (dir: string): string[] => {
      const entries = readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const fullPath = resolve(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...getTsxFiles(fullPath));
        } else if (/\.(tsx|ts)$/.test(entry.name)) {
          files.push(fullPath);
        }
      }
      return files;
    };

    const filesWithCal = getTsxFiles(componentDir).filter((filePath) =>
      readFileSync(filePath, 'utf8').includes('@calcom/embed-react'),
    );
    expect(filesWithCal).toHaveLength(0);
  });
});
