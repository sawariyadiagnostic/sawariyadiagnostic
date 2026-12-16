import fs from 'node:fs';
import path from 'node:path';
import { clinicalPanels } from '../src/data/clinicalPanelManifest.ts';
import { medicalTests } from '../src/data/publishedCatalog.ts';
import { generateOgImage } from './generate-og-image.ts';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');
const NOT_FOUND_PATH = path.join(DIST_DIR, '404.html');
const SITEMAP_PATH = path.join(DIST_DIR, 'sitemap.xml');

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
              <td><strong>${escapeHtml(title)}</strong></td>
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
      <p><strong>Physical Address:</strong> 1st Floor, Opposite R.S. Sangwan Hospital, Loharu Road, Charkhi Dadri, Haryana 127306</p>
      <p><strong>Phone &amp; WhatsApp Desk:</strong> <a href="tel:+919991941207" style="color:#155e9a;font-weight:bold;">+91 99919 41207</a> | <strong>Email:</strong> <a href="mailto:info@sawariyadiagnostics.com" style="color:#155e9a;font-weight:bold;">info@sawariyadiagnostics.com</a></p>
      <p><strong>Operating Hours:</strong> Home collection: 07:00 AM–07:00 PM • Lab open 24*7. Reports verified within 12 hours.</p>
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
      <h2 style="color:#102a43;font-size:1.4rem;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">Where Does Sawariya Diagnostic Provide Home Sample Collection?</h2>
      <p>Scheduled morning &amp; daytime home sample collection (07:00 AM–07:00 PM) with cold-chain transport across Charkhi Dadri, Badhra, Jhojhu Kalan, Bond Kalan, Rawaldhi corridors, and 40+ surrounding villages:</p>
      <ul style="margin-top:8px;padding-left:20px;">
        <li><strong>Charkhi Dadri City:</strong> Loharu Road, Delhi Road, Rohtak Road, Railway Road, Main Market, Civil Hospital Road, Bypass.</li>
        <li><strong>Tehsils &amp; Major Corridors:</strong> Badhra, Jhojhu Kalan, Bond Kalan, Ranila, Rawaldhi.</li>
        <li><strong>Catchment Villages:</strong> Sanjarwas, Tiwala, Atela, Imlota, Mandola, Bhandwa, Berla, Morwala, Mankawas, Kheri Sanwal, Fatehgarh, Dhani Phogat, Charkhi.</li>
      </ul>
    </section>
  </main>
</div>`;
}

function runPostBuild() {
  if (!fs.existsSync(INDEX_PATH)) {
    console.error('[postbuild-seo] Error: dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  const today = new Date().toISOString().split('T')[0];
  let html = fs.readFileSync(INDEX_PATH, 'utf-8');
  html = html.replace('<div id="root"></div>', buildStaticSeoHtml());
  html = html.replace(/"dateModified":\s*"[^"]*"/g, `"dateModified": "${today}"`);
  fs.writeFileSync(INDEX_PATH, html, 'utf-8');
  console.log(`[postbuild-seo] Injected ${clinicalPanels.length} panels and ${medicalTests.length} catalog tests into dist/index.html`);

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
