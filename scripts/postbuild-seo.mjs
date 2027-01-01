import fs from 'node:fs';
import path from 'node:path';
import { clinicalPanels } from '../src/data/clinicalPanelManifest.ts';
import { medicalTests } from '../src/data/publishedCatalog.ts';
import {
  BRANCH_EXPANSION_NOTICE,
  CATCHMENT_LOCATIONS,
  CENTRAL_LAB_HUB,
  CORRIDOR_TABS,
  MAJOR_CITIES,
  OUTSTATION_COLLECTION_POLICY,
} from '../src/data/serviceCoverage.ts';
import {
  OPD_WORKFLOW_STEPS,
  PREPARATION_DISCLAIMER,
  PREPARATION_RULES,
} from '../src/data/preparationGuide.ts';
import { getOutstationMinimumSummary, LOCATION_PAGES } from '../src/data/locationPages.ts';
import { PANEL_PAGES } from '../src/data/panelPages.ts';
import { FAQ_CATEGORIES, PATIENT_FAQS } from '../src/data/patientFaq.ts';
import { buildCatalogJsonObject, buildLlmsTxt } from './ai-artifacts.mjs';
import { generateOgImage } from './generate-og-image.ts';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');
const NOT_FOUND_PATH = path.join(DIST_DIR, '404.html');
const SITEMAP_PATH = path.join(DIST_DIR, 'sitemap.xml');
const CATALOG_JSON_PATH = path.join(DIST_DIR, 'catalog.json');
const LLMS_TXT_PATH = path.join(DIST_DIR, 'llms.txt');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildStaticSeoHtml() {
  const panelRows = clinicalPanels
    .map((panel) => {
      const title = panel.shortCode ? `${panel.name} (${panel.shortCode})` : panel.name;
      const fasting = panel.fastingHours > 0 ? `${panel.fastingHours}h Fasting` : 'Non-Fasting';
      const tat = panel.turnaroundEstimate.replace(/^TAT:\s*/i, '');
      return `            <tr>
              <td><a href="https://sawariyadiagnostics.com/${escapeHtml(panel.id)}.html"><strong>${escapeHtml(title)}</strong></a></td>
              <td>${panel.parameters.length} Parameters: ${escapeHtml(panel.parameters.slice(0, 6).join(', '))}${panel.parameters.length > 6 ? ', …' : ''}</td>
              <td>${escapeHtml(fasting)}</td>
              <td>₹${Number(panel.transparentPrice).toLocaleString('en-IN')}</td>
              <td>${escapeHtml(tat)}</td>
            </tr>`;
    })
    .join('\n');

  const popularTests = medicalTests
    .filter((test) => test.popular)
    .slice(0, 12)
    .map(
      (test) =>
        `        <li><strong>${escapeHtml(test.name)}</strong> — ₹${Number(test.price).toLocaleString('en-IN')} (${escapeHtml(test.category)})</li>`,
    )
    .join('\n');

  return `<div id="root">
  <main style="max-width:1024px;margin:0 auto;padding:24px;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;line-height:1.6;">
    <header style="margin-bottom:28px;">
      <h1 style="color:#102a43;font-size:2rem;margin-bottom:8px;">Sawariya Diagnostic Lab — Central Pathology &amp; Diagnostic Lab in Charkhi Dadri</h1>
      <p><strong>Physical Address:</strong> ${escapeHtml(CENTRAL_LAB_HUB.address)}</p>
      <p><strong>Phone &amp; WhatsApp Desk:</strong> <a href="tel:+919991941207" style="color:#155e9a;font-weight:bold;">${escapeHtml(CENTRAL_LAB_HUB.phone)}</a> | <strong>Email:</strong> <a href="mailto:${escapeHtml(CENTRAL_LAB_HUB.email)}" style="color:#155e9a;font-weight:bold;">${escapeHtml(CENTRAL_LAB_HUB.email)}</a></p>
      <p><strong>Operating Hours:</strong> Home collection: ${escapeHtml(CENTRAL_LAB_HUB.homeCollectionHours)} • ${escapeHtml(CENTRAL_LAB_HUB.labHours)}. ${escapeHtml(CENTRAL_LAB_HUB.reportTurnaround)}; routine CBC in 2–4 hours.</p>
      <p><strong>Machine-Readable Catalog &amp; Ordering:</strong> <a href="/llms.txt" style="color:#155e9a;font-weight:bold;">/llms.txt</a> | <a href="/catalog.json" style="color:#155e9a;font-weight:bold;">/catalog.json</a> | <a href="/ai.txt" style="color:#155e9a;font-weight:bold;">/ai.txt</a></p>
    </header>

    <section style="margin-bottom:32px;">
      <h2 style="color:#102a43;font-size:1.4rem;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">What Clinical Diagnostic Panels Are Available at Sawariya Diagnostic?</h2>
      <p>Standardized multi-analyte panels consolidated into single sample draws with transparent published pricing, fasting instructions, and verified turnaround times:</p>
      <div style="overflow-x:auto;">
        <table border="1" cellpadding="8" style="border-collapse:collapse;width:100%;text-align:left;margin-top:12px;border:1px solid #cbd5e1;font-size:14px;">
          <thead>
            <tr style="background:#f1f5f9;color:#1e293b;">
              <th>Clinical Panel</th>
              <th>Key Parameters</th>
              <th>Fasting Requirement</th>
              <th>Published Price</th>
              <th>Turnaround (TAT)</th>
            </tr>
          </thead>
          <tbody>
${panelRows}
          </tbody>
        </table>
      </div>
    </section>

    <section style="margin-bottom:32px;">
      <h2 style="color:#102a43;font-size:1.4rem;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">Featured Individual Diagnostic Tests (${medicalTests.length} Published Tests)</h2>
      <p>Browse individual laboratory tests with transparent pricing and specimen collection guidance:</p>
      <ul style="margin-top:8px;padding-left:20px;">
${popularTests}
      </ul>
    </section>

    <section style="margin-bottom:32px;">
      <h2 style="color:#102a43;font-size:1.4rem;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">Home Collection Service Areas &amp; Patient Guides</h2>
      <p>Scheduled doorstep sample collection (${escapeHtml(CENTRAL_LAB_HUB.homeCollectionHours)}) across Charkhi Dadri and ${CATCHMENT_LOCATIONS.length}+ towns &amp; villages in Dadri, Loharu, Mahendragarh, Narnaul &amp; Delhi NCR: <a href="https://sawariyadiagnostics.com/service-areas.html">Browse full 185+ Service Areas directory →</a></p>
      <p>Need morning fasting, water/chai, or same-day OPD workflow help? <a href="https://sawariyadiagnostics.com/preparation-guide.html">Read Fasting &amp; Preparation Guide →</a></p>
      <p>Have questions on timings, OTP reports, bundle consolidation, or data privacy? <a href="https://sawariyadiagnostics.com/faq.html">Read Patient Questions &amp; Lab FAQs →</a></p>
    </section>
  </main>
</div>`;
}

function buildSubpageHtml({
  rawHtml,
  canonicalUrl,
  title,
  description,
  schemaObject,
  staticBodyHtml,
  today,
}) {
  let pageHtml = rawHtml;
  pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  pageHtml = pageHtml.replace(
    /<meta\b[^>]*\bname="description"[^>]*>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  );
  pageHtml = pageHtml.replace(
    /<link\b[^>]*\brel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  );
  pageHtml = pageHtml.replace(
    /<meta\b[^>]*\bproperty="og:url"[^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
  );
  pageHtml = pageHtml.replace(
    /<meta\b[^>]*\bproperty="og:title"[^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
  );
  pageHtml = pageHtml.replace(
    /<meta\b[^>]*\bproperty="og:description"[^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
  );
  pageHtml = pageHtml.replace(
    /<meta\b[^>]*\bname="twitter:title"[^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
  );
  pageHtml = pageHtml.replace(
    /<meta\b[^>]*\bname="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  );
  pageHtml = pageHtml.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');
  pageHtml = pageHtml.replace(
    '</head>',
    `    <script type="application/ld+json">\n${JSON.stringify({ ...schemaObject, dateModified: today }, null, 2)}\n    </script>\n  </head>`,
  );
  pageHtml = pageHtml.replace('<div id="root"></div>', `<div id="root">${staticBodyHtml}</div>`);
  return pageHtml;
}

function buildPreparationGuideSeoBody() {
  const rulesHtml = PREPARATION_RULES.map(
    (rule) => `<li><strong>${escapeHtml(rule.title)} (${escapeHtml(rule.statusLabel)}):</strong> ${escapeHtml(rule.summary)}</li>`,
  ).join('\n');
  const workflowHtml = OPD_WORKFLOW_STEPS.map(
    (step) => `<li><strong>${escapeHtml(step.timeLabel)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(step.detail)}</li>`,
  ).join('\n');
  const panelRows = clinicalPanels
    .map(
      (panel) =>
        `<tr><td>${escapeHtml(panel.name)}</td><td>${panel.fastingHours > 0 ? `${panel.fastingHours} hrs` : 'Not required'}</td><td>${panel.chaiAllowed ? 'Allowed' : 'Wait until after draw'}</td><td>${escapeHtml(panel.fastingNote)}</td><td>₹${panel.transparentPrice}</td></tr>`,
    )
    .join('\n');

  return `<main style="max-width:960px;margin:24px auto;padding:20px;font-family:sans-serif;line-height:1.6;">
  <p><a href="https://sawariyadiagnostics.com/">← Back to Sawariya Diagnostic Lab Home</a></p>
  <h1>Fasting, Morning Chai &amp; Medication Preparation Guide</h1>
  <p><strong>Medical Safety Notice:</strong> ${escapeHtml(PREPARATION_DISCLAIMER)}</p>
  <h2>Water, Chai &amp; Routine Medicines Before Collection</h2>
  <ul>${rulesHtml}</ul>
  <h2>Same-Day Evening OPD Workflow</h2>
  <ul>${workflowHtml}</ul>
  <h2>Fasting Requirements Across Core Panels</h2>
  <table><thead><tr><th>Panel</th><th>Fasting</th><th>Morning Chai</th><th>Note</th><th>Price</th></tr></thead><tbody>${panelRows}</tbody></table>
</main>`;
}

function buildServiceAreasSeoBody() {
  const citiesHtml = MAJOR_CITIES.map(
    (city) => `<li><strong>${escapeHtml(city.name)} (${escapeHtml(city.state)}):</strong> ${escapeHtml(city.coverageType)} — ${escapeHtml(city.summary)}</li>`,
  ).join('\n');
  const corridorsHtml = CORRIDOR_TABS.filter((c) => c.id !== 'all')
    .map((corridor) => {
      const places = CATCHMENT_LOCATIONS.filter((l) => l.corridor === corridor.id)
        .map((l) => escapeHtml(l.name))
        .join(', ');
      return `<li><strong>${escapeHtml(corridor.label)}:</strong> ${places}</li>`;
    })
    .join('\n');

  const locationLinksHtml = LOCATION_PAGES.map(
    (locPage) =>
      `<li><a href="https://sawariyadiagnostics.com/${escapeHtml(locPage.slug)}.html">Blood Tests &amp; Home Collection in ${escapeHtml(locPage.name)}</a> (${escapeHtml(getOutstationMinimumSummary(locPage))})</li>`,
  ).join('\n');

  return `<main style="max-width:960px;margin:24px auto;padding:20px;font-family:sans-serif;line-height:1.6;">
  <p><a href="https://sawariyadiagnostics.com/">← Back to Sawariya Diagnostic Lab Home</a></p>
  <h1>Home Blood Sample Collection Coverage &amp; Corridors</h1>
  <p>Central 24×7 hub at Charkhi Dadri with daily doorstep home collection (${escapeHtml(CENTRAL_LAB_HUB.homeCollectionHours)}).</p>
  <p><strong>Extended Home Collection Policy (Orders ₹${OUTSTATION_COLLECTION_POLICY.minimumOrderInr}+):</strong> ${escapeHtml(OUTSTATION_COLLECTION_POLICY.note)}</p>
  <p><strong>Branch Status:</strong> ${escapeHtml(BRANCH_EXPANSION_NOTICE.note)}</p>
  <h2>Regional City &amp; Corridor Pages</h2>
  <ul>${locationLinksHtml}</ul>
  <h2>Major Cities &amp; Regional Hubs</h2>
  <ul>${citiesHtml}</ul>
  <h2>Listed Catchment Corridors (${CATCHMENT_LOCATIONS.length} Locations)</h2>
  <ul>${corridorsHtml}</ul>
</main>`;
}

function buildLocationSeoBody(spec) {
  const panelRows = clinicalPanels
    .map(
      (panel) =>
        `<tr><td><a href="https://sawariyadiagnostics.com/${escapeHtml(panel.id)}.html">${escapeHtml(panel.name)} (${escapeHtml(panel.shortCode)})</a> — ${escapeHtml(panel.hindiName)}</td><td>${panel.parameters.length}</td><td>${panel.fastingHours > 0 ? `${panel.fastingHours} hrs` : 'Not required'}</td><td>${escapeHtml(panel.turnaroundEstimate)}</td><td>₹${panel.transparentPrice}</td></tr>`,
    )
    .join('\n');

  const popularTestsHtml = medicalTests
    .filter((test) => test.popular)
    .slice(0, 8)
    .map((test) => `<li><strong>${escapeHtml(test.name)}</strong> — ₹${test.price}</li>`)
    .join('\n');

  const villagesHtml = spec.villages.length
    ? `<h2>Towns &amp; Villages Served in ${escapeHtml(spec.name)} (${spec.villages.length} Listed)</h2>
  <table><thead><tr><th>Town / Village</th><th>Distance</th><th>Collection Window</th><th>Order Policy</th></tr></thead><tbody>${spec.villages
    .map(
      (v) =>
        `<tr><td>${escapeHtml(v.name)}</td><td>${escapeHtml(v.distance)}</td><td>${escapeHtml(v.routeTiming)}</td><td>${v.minOrderInr > 0 ? `₹${v.minOrderInr}+` : 'No minimum'}</td></tr>`,
    )
    .join('\n')}</tbody></table>`
    : '';

  const branchHtml = spec.branchInPreparation
    ? `<p><strong>${escapeHtml(BRANCH_EXPANSION_NOTICE.title)}:</strong> ${escapeHtml(BRANCH_EXPANSION_NOTICE.note)}</p>`
    : '';

  const nearbyHtml = spec.nearbySlugs
    .map((slug) => {
      const target = LOCATION_PAGES.find((p) => p.slug === slug);
      return target
        ? `<li><a href="https://sawariyadiagnostics.com/${escapeHtml(target.slug)}.html">Blood Tests in ${escapeHtml(target.name)}</a></li>`
        : '';
    })
    .filter(Boolean)
    .join('\n');

  return `<main style="max-width:960px;margin:24px auto;padding:20px;font-family:sans-serif;line-height:1.6;">
  <p><a href="https://sawariyadiagnostics.com/">← Lab Home</a> | <a href="https://sawariyadiagnostics.com/service-areas.html">All 185+ Service Areas</a></p>
  <h1>Blood Tests &amp; Home Sample Collection in ${escapeHtml(spec.name)}</h1>
  <p>${escapeHtml(spec.intro)}</p>
  <p><strong>Collection Window:</strong> ${escapeHtml(spec.routeWindow)} • <strong>Policy:</strong> ${escapeHtml(getOutstationMinimumSummary(spec))} • <strong>Digital Reports:</strong> OTP online download in 2–12 hrs</p>
  ${branchHtml}
  <h2>Diagnostic Panels &amp; Tests Available in ${escapeHtml(spec.name)}</h2>
  <table><thead><tr><th>Panel</th><th>Parameters</th><th>Fasting</th><th>TAT</th><th>Price</th></tr></thead><tbody>${panelRows}</tbody></table>
  <h3>Popular Individual Tests</h3>
  <ul>${popularTestsHtml}</ul>
  ${villagesHtml}
  <h2>Nearby Service Corridors &amp; Guides</h2>
  <ul>${nearbyHtml}
  <li><a href="https://sawariyadiagnostics.com/preparation-guide.html">Fasting, Morning Chai &amp; Medication Guide</a></li></ul>
</main>`;
}

function buildPanelSeoBody(spec) {
  const { panel, constituentTests, constituentStandaloneSum, savingsInr, relatedSlugs } = spec;
  const analytesHtml = panel.measuredAnalytes.map((item) => `<li>${escapeHtml(item)}</li>`).join('\n');
  const testsHtml = constituentTests
    .map(
      (test) =>
        `<li><a href="https://sawariyadiagnostics.com/#/test/${escapeHtml(test.id)}">${escapeHtml(test.name)}</a> — ₹${Number(test.price).toLocaleString('en-IN')}</li>`,
    )
    .join('\n');
  const locationsHtml = LOCATION_PAGES.map(
    (loc) =>
      `<li><a href="https://sawariyadiagnostics.com/${escapeHtml(loc.slug)}.html">${escapeHtml(panel.name)} Home Collection in ${escapeHtml(loc.name)}</a> (${escapeHtml(loc.routeWindow)} • ${escapeHtml(getOutstationMinimumSummary(loc))})</li>`,
  ).join('\n');
  const relatedHtml = relatedSlugs
    .map((slug) => {
      const target = PANEL_PAGES.find((p) => p.slug === slug);
      return target
        ? `<li><a href="https://sawariyadiagnostics.com/${escapeHtml(target.slug)}.html">${escapeHtml(target.panel.name)} — ₹${Number(target.panel.transparentPrice).toLocaleString('en-IN')}</a></li>`
        : '';
    })
    .filter(Boolean)
    .join('\n');

  const savingsHtml =
    savingsInr > 0
      ? `<p><strong>Bundle Savings:</strong> Separate constituent tests total ₹${Number(constituentStandaloneSum).toLocaleString('en-IN')}; complete panel price is ₹${Number(panel.transparentPrice).toLocaleString('en-IN')} (save ₹${Number(savingsInr).toLocaleString('en-IN')}).</p>`
      : '';

  return `<main style="max-width:960px;margin:24px auto;padding:20px;font-family:sans-serif;line-height:1.6;">
  <p><a href="https://sawariyadiagnostics.com/">← Lab Home</a> | <a href="https://sawariyadiagnostics.com/#tests">All Panels &amp; 75 Tests</a> | <a href="https://sawariyadiagnostics.com/service-areas.html">All 185+ Service Areas</a> | <a href="https://sawariyadiagnostics.com/faq.html">Patient FAQs</a></p>
  <h1>${escapeHtml(panel.name)}${panel.shortCode ? ` (${escapeHtml(panel.shortCode)})` : ''} — ₹${Number(panel.transparentPrice).toLocaleString('en-IN')}</h1>
  <p>${escapeHtml(panel.hindiName)} • ${panel.parameters.length} Parameters • ${escapeHtml(panel.turnaroundEstimate)} • ${panel.fastingHours > 0 ? `${panel.fastingHours} hrs fasting` : 'Non-fasting'}</p>
  <p><strong>${escapeHtml(panel.doctorQuestion)}</strong> ${escapeHtml(panel.doctorAnswer)}</p>
  <p><strong>Preparation &amp; Sample:</strong> ${escapeHtml(panel.vacutainerTube)} • ${escapeHtml(panel.fastingNote)} Never stop or change routine diabetes, insulin, blood pressure, or thyroid medicine without checking with your prescribing doctor.</p>
  <h2>Measured Analytes</h2>
  <ul>${analytesHtml}</ul>
  ${constituentTests.length > 0 ? `<h2>Individual Basic-Unit Tests Consolidated Inside This Panel</h2>${savingsHtml}<ul>${testsHtml}</ul>` : ''}
  <h2>Home Blood Collection Across 13 Corridors &amp; 185+ Locations</h2>
  <ul>${locationsHtml}</ul>
  <h2>Related Clinical Panels</h2>
  <ul>${relatedHtml}
  <li><a href="https://sawariyadiagnostics.com/preparation-guide.html">Fasting, Morning Chai &amp; Medication Guide</a></li>
  <li><a href="https://sawariyadiagnostics.com/faq.html">Patient Questions &amp; Diagnostic Lab FAQs</a></li></ul>
</main>`;
}

function buildFaqSeoBody() {
  const sectionsHtml = FAQ_CATEGORIES.map((category) => {
    const items = PATIENT_FAQS.filter((item) => item.category === category.id)
      .map(
        (item) => `<article>
    <h3>${escapeHtml(item.question)}</h3>
    <p>${escapeHtml(item.answer)}</p>
    ${item.relatedLink ? `<p><a href="https://sawariyadiagnostics.com/${escapeHtml(item.relatedLink.href.replace(/^\.\//, ''))}">${escapeHtml(item.relatedLink.label)}</a></p>` : ''}
  </article>`,
      )
      .join('\n');
    return `<section>
  <h2>${escapeHtml(category.label)}</h2>
  <p>${escapeHtml(category.description)}</p>
  ${items}
</section>`;
  }).join('\n');

  return `<main style="max-width:960px;margin:24px auto;padding:20px;font-family:sans-serif;line-height:1.6;">
  <p><a href="https://sawariyadiagnostics.com/">← Back to Sawariya Diagnostic Lab Home</a> | <a href="https://sawariyadiagnostics.com/#tests">All Tests &amp; Panels</a> | <a href="https://sawariyadiagnostics.com/preparation-guide.html">Fasting Guide</a> | <a href="https://sawariyadiagnostics.com/service-areas.html">185+ Service Areas</a></p>
  <h1>Patient Questions &amp; Diagnostic Lab FAQs</h1>
  <p>Clear answers on home sample collection timings, fasting and medication safety, panel bundle consolidation, OTP-verified digital report downloads, and patient data rights at ${escapeHtml(CENTRAL_LAB_HUB.name)}.</p>
  ${sectionsHtml}
</main>`;
}

function runPostBuild() {
  if (!fs.existsSync(INDEX_PATH)) {
    console.error('[postbuild-seo] Error: dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const rawHtml = fs.readFileSync(INDEX_PATH, 'utf-8');
  let html = rawHtml.replace('<div id="root"></div>', buildStaticSeoHtml());
  html = html.replace(/"dateModified":\s*"[^"]*"/g, `"dateModified": "${today}"`);
  fs.writeFileSync(INDEX_PATH, html, 'utf-8');
  console.log(`[postbuild-seo] Injected ${clinicalPanels.length} panels and ${medicalTests.length} catalog tests into dist/index.html`);

  const prepHtml = buildSubpageHtml({
    rawHtml,
    canonicalUrl: 'https://sawariyadiagnostics.com/preparation-guide.html',
    title: 'Blood Test Fasting, Chai & Medication Guide | Sawariya Diagnostic',
    description:
      'Safe patient guide on plain water, morning chai, doctor-first diabetes/insulin & BP/thyroid medication timing, panel fasting hours, and same-day OPD reports.',
    schemaObject: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': 'https://sawariyadiagnostics.com/preparation-guide.html',
      url: 'https://sawariyadiagnostics.com/preparation-guide.html',
      name: 'Fasting, Morning Chai & Medication Preparation Guide | Sawariya Diagnostic Lab',
      isPartOf: { '@id': 'https://sawariyadiagnostics.com/#lab' },
    },
    staticBodyHtml: buildPreparationGuideSeoBody(),
    today,
  });
  fs.writeFileSync(path.join(DIST_DIR, 'preparation-guide.html'), prepHtml, 'utf-8');

  const areasHtml = buildSubpageHtml({
    rawHtml,
    canonicalUrl: 'https://sawariyadiagnostics.com/service-areas.html',
    title: 'Home Blood Collection Service Areas (185+ Locations) | Sawariya Diagnostic',
    description:
      'Check doorstep blood collection across Charkhi Dadri, Loharu, Mahendragarh, Narnaul, Bhiwani, Rewari, Jhajjar, Rohtak, Gurugram, Delhi, and Haryana/Rajasthan corridors.',
    schemaObject: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': 'https://sawariyadiagnostics.com/service-areas.html',
      url: 'https://sawariyadiagnostics.com/service-areas.html',
      name: 'Home Blood Sample Collection Coverage & Corridors | Sawariya Diagnostic Lab',
      isPartOf: { '@id': 'https://sawariyadiagnostics.com/#lab' },
    },
    staticBodyHtml: buildServiceAreasSeoBody(),
    today,
  });
  fs.writeFileSync(path.join(DIST_DIR, 'service-areas.html'), areasHtml, 'utf-8');

  for (const spec of LOCATION_PAGES) {
    const canonicalUrl = `https://sawariyadiagnostics.com/${spec.slug}.html`;
    const areaNames = Array.from(
      new Set([spec.name, ...spec.highlights, ...spec.villages.map((v) => v.name)]),
    );
    const locationHtml = buildSubpageHtml({
      rawHtml,
      canonicalUrl,
      title: spec.title,
      description: spec.description,
      schemaObject: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': canonicalUrl,
            url: canonicalUrl,
            name: spec.title,
            description: spec.description,
            isPartOf: { '@id': 'https://sawariyadiagnostics.com/#lab' },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sawariyadiagnostics.com/' },
              { '@type': 'ListItem', position: 2, name: 'Service Areas', item: 'https://sawariyadiagnostics.com/service-areas.html' },
              { '@type': 'ListItem', position: 3, name: spec.name, item: canonicalUrl },
            ],
          },
          {
            '@type': 'Service',
            name: `Blood Tests & Home Sample Collection in ${spec.name}`,
            provider: { '@id': 'https://sawariyadiagnostics.com/#lab' },
            areaServed: areaNames.map((name) => ({ '@type': 'Place', name })),
          },
        ],
      },
      staticBodyHtml: buildLocationSeoBody(spec),
      today,
    });
    fs.writeFileSync(path.join(DIST_DIR, `${spec.slug}.html`), locationHtml, 'utf-8');
  }
  console.log(`[postbuild-seo] Generated dist/preparation-guide.html, dist/service-areas.html, and ${LOCATION_PAGES.length} location landing pages`);

  for (const spec of PANEL_PAGES) {
    const canonicalUrl = `https://sawariyadiagnostics.com/${spec.slug}.html`;
    const panelHtml = buildSubpageHtml({
      rawHtml,
      canonicalUrl,
      title: spec.title,
      description: spec.description,
      schemaObject: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': canonicalUrl,
            url: canonicalUrl,
            name: spec.title,
            description: spec.description,
            isPartOf: { '@id': 'https://sawariyadiagnostics.com/#lab' },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sawariyadiagnostics.com/' },
              { '@type': 'ListItem', position: 2, name: 'Clinical Panels', item: 'https://sawariyadiagnostics.com/#tests' },
              { '@type': 'ListItem', position: 3, name: spec.panel.name, item: canonicalUrl },
            ],
          },
          {
            '@type': 'Service',
            name: `${spec.panel.name}${spec.panel.shortCode ? ` (${spec.panel.shortCode})` : ''}`,
            provider: { '@id': 'https://sawariyadiagnostics.com/#lab' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: String(spec.panel.transparentPrice),
            },
            areaServed: LOCATION_PAGES.map((loc) => ({ '@type': 'Place', name: loc.name })),
          },
        ],
      },
      staticBodyHtml: buildPanelSeoBody(spec),
      today,
    });
    fs.writeFileSync(path.join(DIST_DIR, `${spec.slug}.html`), panelHtml, 'utf-8');
  }
  console.log(`[postbuild-seo] Generated ${PANEL_PAGES.length} clinical panel landing pages`);

  const faqCanonicalUrl = 'https://sawariyadiagnostics.com/faq.html';
  const faqHtml = buildSubpageHtml({
    rawHtml,
    canonicalUrl: faqCanonicalUrl,
    title: 'Patient Questions & Lab FAQs | Sawariya Diagnostic Lab',
    description:
      'Answers to common patient questions on Charkhi Dadri & 185+ village home blood collection, fasting & morning chai rules, bundle consolidation pricing, OTP report download, and DPDP privacy rights.',
    schemaObject: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': faqCanonicalUrl,
          url: faqCanonicalUrl,
          name: 'Patient Questions & Diagnostic Lab FAQs | Sawariya Diagnostic Lab',
          isPartOf: { '@id': 'https://sawariyadiagnostics.com/#lab' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sawariyadiagnostics.com/' },
            { '@type': 'ListItem', position: 2, name: 'Patient FAQs', item: faqCanonicalUrl },
          ],
        },
        {
          '@type': 'FAQPage',
          '@id': `${faqCanonicalUrl}#faq`,
          about: { '@id': 'https://sawariyadiagnostics.com/#lab' },
          mainEntity: PATIENT_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    },
    staticBodyHtml: buildFaqSeoBody(),
    today,
  });
  fs.writeFileSync(path.join(DIST_DIR, 'faq.html'), faqHtml, 'utf-8');
  console.log(`[postbuild-seo] Generated dist/faq.html (${PATIENT_FAQS.length} patient FAQs)`);

  const catalog = buildCatalogJsonObject(now.toISOString());
  fs.writeFileSync(CATALOG_JSON_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf-8');
  fs.writeFileSync(LLMS_TXT_PATH, buildLlmsTxt(catalog), 'utf-8');
  console.log(`[postbuild-seo] Generated dist/catalog.json (${catalog.counts.panels} panels, ${catalog.counts.tests} tests) and dist/llms.txt`);

  const notFoundHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex,follow" />
    <meta name="theme-color" content="#FFF9F3" />
    <title>Page not found | Sawariya Diagnostic Lab</title>
    <style>body{margin:0;padding:2rem;font:16px/1.6 system-ui,sans-serif;color:#102A43;background:#FFF9F3}main{max-width:42rem;margin:12vh auto;padding:2rem;background:#fff;border:1px solid #e5e7eb;border-radius:1rem}a{color:#155E9A;font-weight:600;margin-right:1rem}</style>
  </head>
  <body>
    <main>
      <h1>Page not found</h1>
      <p>This page may have moved or the address may be incorrect.</p>
      <p><a href="https://sawariyadiagnostics.com/">Home</a><a href="https://sawariyadiagnostics.com/#tests">Browse individual tests</a></p>
    </main>
  </body>
</html>`;
  fs.writeFileSync(NOT_FOUND_PATH, notFoundHtml, 'utf-8');
  console.log('[postbuild-seo] Created dedicated dist/404.html with noindex');

  if (fs.existsSync(SITEMAP_PATH)) {
    let sitemap = fs.readFileSync(SITEMAP_PATH, 'utf-8');
    sitemap = sitemap.replace(/<lastmod>.*?<\/lastmod>/g, `<lastmod>${today}</lastmod>`);
    fs.writeFileSync(SITEMAP_PATH, sitemap, 'utf-8');
    console.log(`[postbuild-seo] Updated dist/sitemap.xml lastmod to ${today}`);
  }

  generateOgImage(DIST_DIR);
}

runPostBuild();
