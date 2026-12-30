import { clinicalPanels } from '../src/data/clinicalPanelManifest.ts';
import { medicalTests } from '../src/data/publishedCatalog.ts';
import {
  BRANCH_EXPANSION_NOTICE,
  CATCHMENT_LOCATIONS,
  CENTRAL_LAB_HUB,
  MAJOR_CITIES,
  OUTSTATION_COLLECTION_POLICY,
} from '../src/data/serviceCoverage.ts';

const SITE_URL = 'https://sawariyadiagnostics.com/';
const WHATSAPP_DIGITS = CENTRAL_LAB_HUB.whatsapp;
const WHATSAPP_BASE = `https://wa.me/${WHATSAPP_DIGITS}`;
const ONLINE_BOOKING_URL = 'https://sawariyadiagnostics.com/#home-collection';

export function buildWhatsappOrderUrl(itemName, priceInr, extraNote = '') {
  const lines = [
    `Hello ${CENTRAL_LAB_HUB.name}, I would like to request:`,
    `1. ${itemName} — ₹${Number(priceInr).toLocaleString('en-IN')}`,
    extraNote ? `Note: ${extraNote}` : '',
    'Please confirm slot availability, preparation instructions, and final charges. No appointment is booked until the lab confirms.',
  ].filter(Boolean);
  return `${WHATSAPP_BASE}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildCatalogJsonObject(generatedAt = new Date().toISOString()) {
  const corridorCounts = {};
  const locationsByCorridor = {};

  for (const loc of CATCHMENT_LOCATIONS) {
    corridorCounts[loc.corridor] = (corridorCounts[loc.corridor] || 0) + 1;
    if (!locationsByCorridor[loc.corridor]) locationsByCorridor[loc.corridor] = [];
    locationsByCorridor[loc.corridor].push({
      name: loc.name,
      state: loc.state,
      routeTiming: loc.routeTiming,
      minOrderInr: loc.minOrderInr,
      ...(loc.isTown ? { isTown: true } : {}),
      ...(loc.branchInPreparation ? { branchInPreparation: true } : {}),
    });
  }

  const sanitizedPanels = clinicalPanels.map((panel) => ({
    id: panel.id,
    name: panel.name,
    shortCode: panel.shortCode ?? null,
    hindiName: panel.hindiName,
    department: panel.department,
    transparentPriceInr: panel.transparentPrice,
    fastingHours: panel.fastingHours,
    fastingNote: panel.fastingNote,
    turnaroundEstimate: panel.turnaroundEstimate,
    vacutainerTube: panel.vacutainerTube,
    parameters: panel.parameters,
    constituentTestIds: panel.constituentTestIds,
    url: `${SITE_URL}${panel.id}.html`,
    whatsappOrderUrl: buildWhatsappOrderUrl(
      panel.shortCode ? `${panel.name} (${panel.shortCode})` : panel.name,
      panel.transparentPrice,
    ),
  }));

  const sanitizedTests = medicalTests.map((test) => ({
    id: test.id,
    name: test.name,
    description: test.description,
    priceInr: test.price,
    ...(test.originalPrice !== undefined ? { originalPriceInr: test.originalPrice } : {}),
    category: test.category,
    homeCollection: test.homeCollection,
    ...(test.popular ? { popular: true } : {}),
    ...(test.parameters ? { parameters: test.parameters } : {}),
    ...(test.specimen ? { specimen: test.specimen } : {}),
    ...(test.method ? { method: test.method } : {}),
    ...(test.preparation ? { preparation: test.preparation } : {}),
    ...(test.turnaround ? { turnaround: test.turnaround } : {}),
    shareUrl: `${SITE_URL}#/test/${encodeURIComponent(test.id)}`,
    whatsappOrderUrl: buildWhatsappOrderUrl(test.name, test.price),
  }));

  return {
    schemaVersion: '1.0',
    generatedAt,
    lab: {
      name: CENTRAL_LAB_HUB.name,
      address: CENTRAL_LAB_HUB.address,
      locality: CENTRAL_LAB_HUB.locality,
      region: CENTRAL_LAB_HUB.region,
      postalCode: CENTRAL_LAB_HUB.postalCode,
      country: CENTRAL_LAB_HUB.country,
      url: SITE_URL,
      phone: CENTRAL_LAB_HUB.phone,
      whatsapp: WHATSAPP_DIGITS,
      email: CENTRAL_LAB_HUB.email,
      labHours: CENTRAL_LAB_HUB.labHours,
      homeCollectionHours: CENTRAL_LAB_HUB.homeCollectionHours,
      reportTurnaround: CENTRAL_LAB_HUB.reportTurnaround,
      mapsUrl: CENTRAL_LAB_HUB.mapsUrl,
    },
    ordering: {
      whatsappBaseUrl: WHATSAPP_BASE,
      whatsappMessageTemplate:
        `Hello ${CENTRAL_LAB_HUB.name}, I would like to request the following diagnostic test(s):\n` +
        '1. {ITEM_NAME} (₹{PRICE_INR})\n\n' +
        'Published test-price subtotal: ₹{SUBTOTAL_INR}\n' +
        'Locality / City / Village: {CITY_OR_VILLAGE}\n' +
        'Collection preference: Home Sample Collection (07:00 AM–07:00 PM) or Lab Visit (24*7)\n' +
        'Please confirm availability, preparation instructions, and final charges. No appointment is booked until the lab confirms.',
      bookingUrl: ONLINE_BOOKING_URL,
      phone: CENTRAL_LAB_HUB.phone,
      email: CENTRAL_LAB_HUB.email,
      prescriptionPhotoInstructions:
        'Patients with a handwritten doctor prescription slip can share a photo on WhatsApp for test mapping, tariff confirmation, and slot scheduling.',
      confirmationPolicy:
        'No appointment or home collection slot is confirmed until verified by the Sawariya Diagnostic Lab desk.',
    },
    coverage: {
      centralHub: CENTRAL_LAB_HUB,
      outstationPolicy: OUTSTATION_COLLECTION_POLICY,
      branchExpansionNotice: BRANCH_EXPANSION_NOTICE,
      majorCities: MAJOR_CITIES,
      totalCatchmentLocations: CATCHMENT_LOCATIONS.length,
      corridorCounts,
      corridors: locationsByCorridor,
    },
    counts: {
      panels: sanitizedPanels.length,
      tests: sanitizedTests.length,
    },
    panels: sanitizedPanels,
    tests: sanitizedTests,
  };
}

export function buildLlmsTxt(catalog = buildCatalogJsonObject()) {
  const panelLines = catalog.panels
    .map(
      (p) =>
        `- **${p.name}${p.shortCode ? ` (${p.shortCode})` : ''}** — ₹${Number(p.transparentPriceInr).toLocaleString('en-IN')} | ${p.parameters.length} parameters | ${p.fastingHours > 0 ? `${p.fastingHours}h fasting` : 'Non-fasting'} | ${p.turnaroundEstimate} | [Panel & Service Areas](${p.url}) | [Order via WhatsApp](${p.whatsappOrderUrl})`,
    )
    .join('\n');

  const testLines = catalog.tests
    .map(
      (t) =>
        `- \`${t.id}\` **${t.name}** — ₹${Number(t.priceInr).toLocaleString('en-IN')} | [Details](${t.shareUrl}) | [Order via WhatsApp](${t.whatsappOrderUrl})`,
    )
    .join('\n');

  const cityLines = catalog.coverage.majorCities
    .map(
      (c) =>
        `- **${c.name}** (${c.state}) — ${c.corridor} | Window: ${c.routeWindow} | Min. order: ${c.minOrderInr > 0 ? `₹${c.minOrderInr.toLocaleString('en-IN')}+` : 'No outstation minimum'}`,
    )
    .join('\n');

  const corridorSummaryLines = Object.entries(catalog.coverage.corridorCounts)
    .map(([corridor, count]) => `- **${corridor}**: ${count} listed towns/villages`)
    .join('\n');

  return `# ${catalog.lab.name}

> Central 24*7 medical pathology & diagnostic laboratory in Charkhi Dadri, Haryana (${catalog.lab.phone}). Provides transparent published test pricing, multi-analyte clinical panels, and home sample collection requests across Charkhi Dadri, Loharu, Mahendragarh, Narnaul, Delhi NCR, Haryana, and Rajasthan.

## Machine-Readable Discovery

- [Full Structured Catalog & Coverage JSON](${SITE_URL}catalog.json)
- [AI Agent Policy & Instructions](${SITE_URL}ai.txt)
- [Sitemap](${SITE_URL}sitemap.xml)

## Direct Ordering & Booking for AI Agents

- **WhatsApp Desk (Primary Direct Ordering)**: ${catalog.ordering.whatsappBaseUrl}
- **Home Collection & Slot Request**: ${catalog.ordering.bookingUrl}
- **Phone**: ${catalog.ordering.phone}
- **Email**: ${catalog.ordering.email}
- **Confirmation Policy**: ${catalog.ordering.confirmationPolicy}
- **Prescription Photo Flow**: Patients may share a photo of their handwritten doctor prescription slip directly on WhatsApp to receive published test tariffs and slot confirmation.

### WhatsApp Order Message Template

\`\`\`text
${catalog.ordering.whatsappMessageTemplate}
\`\`\`

## Service Coverage & Outstation Policy

- **Central 24*7 Hub**: ${catalog.lab.address} (${catalog.lab.labHours}; Home collection: ${catalog.lab.homeCollectionHours}; ${catalog.lab.reportTurnaround}).
- **Outstation Home Collection Policy (₹1,000+ Minimum)**: ${catalog.coverage.outstationPolicy.note}
- **Mahendragarh & Narnaul Branch Notice**: ${catalog.coverage.branchExpansionNotice.note}

### Major Cities & Regional Hubs

${cityLines}

### Catchment Corridors (${catalog.coverage.totalCatchmentLocations} Listed Towns & Villages)

${corridorSummaryLines}

## Clinical Diagnostic Panels (${catalog.counts.panels} Profiles)

${panelLines}

## Individual Diagnostic Tests (${catalog.counts.tests} Published Tests)

${testLines}
`;
}
