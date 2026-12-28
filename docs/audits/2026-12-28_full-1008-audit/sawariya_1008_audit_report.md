# Sawariya Diagnostic Lab — Full 1,008-Point Website Audit Report

- **Audit Date:** `2026-12-28`
- **Live Site:** `https://sawariyadiagnostics.com/` *(confirmed byte-for-byte identical to local build `68aa59a`)*
- **Repo Audited (Read-Only):** `C:\Users\Dell\Desktop\python\website-github-sync` (`main` @ `68aa59a`, `git status --short` **clean**)
- **Methodology:** 6 parallel subagents (`5` tier shards × `200` checks + `1` live Playwright/`@axe-core/playwright` browser shard) + `T0` 8 Universal Laws + `gitleaks`, `checkdmarc`, `madge`, `lychee`, `svgo`, `lint`, `typecheck`, `test:unit`, `test:e2e:pages`, `test:a11y:pages`

> [!IMPORTANT]
> **Read-only audit:** Zero files were modified inside `website-github-sync`. No legal, pricing, or clinical copy should be altered without explicit owner/clinical/legal approval.

---

## 1. Executive Totals (`1,008` Unique Checks — Zero Duplicates)

| Tier / Shard | Scope | Pass | Fix | Investigate | N/A | Total | Full Table |
|---|---|---:|---:|---:|---:|---:|---|
| **`T0` Gate** | `00_universal_laws/` (`LAW-001`–`008`) | `2` | `5` | `1` | `0` | **`8`** | Below |
| **Shard 1** | `T1-core` + `T6-ai-builder-qa` | `128` | `46` | `14` | `12` | **`200`** | [shard-1_T1-T6.md](./shards/shard-1_T1-T6.md) |
| **Shard 2** | `T2-systems` + `T3-principal` | `76` | `91` | `18` | `15` | **`200`** | [shard-2_T2-T3.md](./shards/shard-2_T2-T3.md) |
| **Shard 3** | `T4-ops-forensics` + `T5-frontiers` | `43` | `41` | `23` | `93` | **`200`** | [shard-3_T4-T5.md](./shards/shard-3_T4-T5.md) |
| **Shard 4** | `T7-micro-craft` + `T8-engine-craft` | `61` | `80` | `36` | `23` | **`200`** | [shard-4_T7-T8.md](./shards/shard-4_T7-T8.md) |
| **Shard 5** | `T9-product-depth` + `T10-frontier-surfaces` | `18` | `29` | `12` | `141` | **`200`** | [shard-5_T9-T10.md](./shards/shard-5_T9-T10.md) |
| **GRAND TOTAL** | **All 64 folders (`00_`–`63_`)** | **`328`** | **`292`** | **`104`** | **`284`** | **`1,008`** | — |

*(Note: `284` `N/A` items accurately reflect absent surfaces such as WebSockets, payments/escrow, multi-tenant B2B, M&A migrations, WebGPU local models, multiplayer cursors, E2E vaults, TV kiosks, and developer API portals. Live browser evidence is in [shard-6_live-runtime.md](./shards/shard-6_live-runtime.md).)*

---

## 2. Executive Gate — 8 Universal Laws (`00_universal_laws/`)

| Law | Standard | Status | Key Empirical Proof |
|---|---|---|---|
| **`LAW-001`** (`1001`) | 3-Sec Clarity & Stability | **Fix** | `sawariya-dna-original.svg` is **`644.8 KB` raw / `210.7 KB br`** (`44%` of decoded page weight); live Desktop LCP **`3,024 ms`** (> `2.5s`). |
| **`LAW-002`** (`1002`) | Single-Source-of-Truth Invariant | **Fix** | Prices match (`CBC ₹350`, `Hemogram ₹450`, `Glycemic ₹510`, `Thyroid ₹750`), **but** found clinical/legal/email/date/OTP contradictions (see §3 below). |
| **`LAW-003`** (`1003`) | Unbreakable Core-Job Guarantee | **Pass** | `/api/reports/health` → `200 {"ok":true,"configured":true,"kvBound":true}`; `140/140` unit + `17/17` E2E + live search/drawer pass. *(Hardening gaps noted in Wave 3: fetch timeouts, memory-only cart.)* |
| **`LAW-004`** (`1004`) | Physical-Instrument Speed | **Fix** | `public/_headers:10` `Cache-Control` concatenation breaks caching site-wide; lazy `cal-embed` is `modulepreload`ed; `2` `search-fuse` chunks; `37` `backdrop-filter` rules; global `will-change: transform`. |
| **`LAW-005`** (`1005`) | Ruthless Restraint Principle | **Pass** | `0` `console.log`, `0` `any`/`@ts-ignore`, `0` `empty_catch`, `0` `noop` handlers. Minor debt: `components.css` (`1,210` lines, `59 !important`), unused `placeholder.svg`, orphaned `whatsappCart.ts`. |
| **`LAW-006`** (`1006`) | Access & Machine Legibility | **Fix** | `axe-core` reports **0 violations** & `0` page overflow (`320–1920`), **but** live Playwright caught `2` mobile top-bar links `<24 px` tall, `2` unlabeled search inputs, `2` skipped headings (`h1→h3`, `h2→h4`), missing `aria-modal="true"` on `RequisitionDrawer`, `.peacock-test-card.spine-biochem` `634 px` wide on `390 px` phone, and `137` sub-12px classes. |
| **`LAW-007`** (`1007`) | Fail-Closed Trust & Security | **Fix** | `gitleaks` **0 leaks** (`323` commits + `dist/`), `npm audit --omit=dev` **0 high vulns**. **Gaps:** No DMARC/MTA-STS/TLS-RPT/DNSSEC/CAA; CSP stuck in `<meta>` with `'unsafe-inline'`; `usedOtpTokens.clear()` replay wipe; uncapped PDF `arrayBuffer()`; hardcoded `localhost` CORS; privacy policy false cookie claim. |
| **`LAW-008`** (`1008`) | Anti-Decay & Escape Hatch | **Investigate** | Live `404` (`noindex,follow`) + working `tel:`/WhatsApp/Cal.com escape hatches. Gaps: `HEAD /api/reports/health` → `405`; CF WAF blocks Python `urllib` UA (`403`); all `10` `/.well-known/*` routes `404`; `quality.yml` uses `npm install` (no bundle/header/health gates). |

---

## 3. Critical Owner / Clinical / Legal Blockers (Check First!)

> [!CAUTION]
> These items touch **real patient safety, DPDP legal exposure, or published brand credibility** — verify with the owner/qualified reviewer **before** changing copy.

| # | Check IDs | Exact Finding & Location | Risk |
|---|---|---|---|
| **C1** | `LEGAL-006`, `I18N-007`, `ASEC-015` | `legal-document-index.ts:75` and `approval-ledger.md:9` keep `privacy` as `draft / 0.0.0 / effectiveAt: null`, **yet `LegalModal.tsx:17-23` publicly displays it as `"Version 2.0-Operative Standard • Effective October 1, 2025"` in an emerald badge.** | High — misrepresents draft notice as live approved policy |
| **C2** | `LEGAL-010` | All 3 legal docs cite **`NABL ISO 15189`**, while `LEGAL-OPERATIONAL-READINESS.md:17,45` leaves accreditation evidence **unchecked**. | High — unsubstantiated accreditation claim risk |
| **C3** | `LEGAL-005`, `CMS-001`, `GEO-001` | Site publishes **`info@sawariyadiagnostics.com`**, while all 3 legal docs (`privacy-policy.ts:9,201`, `terms-patient-rights.ts:7,127,277`, `quality-community-charter.ts:8,255`) publish **`sawariyadiagnosticckd11@gmail.com`** (*and Terms claims official mail comes **solely** from that Gmail*). Also `src/config/site.ts:8` omits `1st Floor`, and `+91 70152 90782` is labeled **`Emergency Line`** in `Contact.tsx:103` vs **`Lab Reception Desk`** in `Footer.tsx:191`. | High — NAP & patient contact confusion |
| **C4** | `OBS-002`, `ASEC-020` | `privacy-policy.ts` Section 9 claims **`"session cookies ... CSRF"`**, while the app sets **`0` cookies**. Also `terms-patient-rights.ts:1` says `"Approved for Public Notice"` (`2026-09-21`) contradicting `site.ts:6` (`owner-review-required`). | Med–High — inaccurate privacy disclosure |
| **C5** | `AGENT-007`, `API-006` | **`panel-arthritis`** (`clinicalPanelManifest.ts`, `llms.txt:73`) claims `RA + hs-CRP + Uric` (`shortCode`) and `RA Factor, hs-CRP, Uric Acid & Calcium` (`subtitle`), **while `parameters` contains only `2` items (`RA Factor`, `CRP`).** | High — misleading diagnostic panel composition |
| **C6** | `AEO-008`, `TRUST-002`, `SUP-004` | **Thyroid Profile** says `(T3, T4, TSH)` in `index.html:177` & `clinicalPanelManifest.ts:327`, `(FT3, FT4, TSH)` in `index.html:229`, and **5 params** (`Total T3, Total T4, TSH, FT3, FT4`) in `catalog.json`. **Fasting Q3** (`PatientFaqSection.tsx:28`, `index.html:263`) says no strict fasting vs `clinicalPanelManifest.ts:354` (`fastingHours: 8`, `Fasting preferred`). | High — clinical prep & parameter mismatch |
| **C7** | `CRO-008` | `src/components/requisition/RequisitionDrawer.tsx:46` uses naive **`combined.includes('pt')`**, falsely flagging any test containing `"pt"` (e.g., `leptin`, `peptic`, `receptors`) as needing a **citrate tube**. | Med–High — wrong phlebotomy tube warning |
| **C8** | `AIB-080` | `ReportDownloadModal.tsx:140,162,328` tells patients to enter a **`4-digit` OTP**, while the input accepts **`maxLength={6}`** (`4–6` digits). | Med — patient report-login confusion |

---

## 4. Prioritized Fix Roadmap (4 Calm Remediation Waves)

### Wave 1 — High-ROI Technical Quick Wins *(~1–2 hrs, zero visual/clinical risk)*

| # | Check IDs | Exact Fix & File | Impact | Effort |
|---|---|---|---|---|
| **1** | `PERF-008`, `EDGE-002`, `DB-007` | Remove `Cache-Control` from `/*` in `public/_headers:10` and apply `max-age=0, must-revalidate` only to `/`, `/*.html`, `/404.html`. Add rule for `/og-image.png`. Fix `/catalog.json` `CORP: same-origin` conflict with `ACAO: *` (`cross-origin`). | Massive cache hit gain (`MISS` → `HIT`) | S |
| **2** | `NET-008`, `NET-001` | Add DNS `_dmarc` TXT (start `p=none`/`p=quarantine`, progress to `p=reject`), enable **DNSSEC**, and add `CAA` record in Cloudflare dashboard. | Stops `info@` email spoofing | S |
| **3** | `OBS-005`, `EDGE-005` | Allow **`HEAD`** alongside `GET` on `/api/reports/health` in `workers/lis-report-proxy.ts:511` so standard uptime pingers stop getting `405`. | Enables real uptime monitoring | S |
| **4** | `AIB-044`, `SEC-005` | Gate `http://localhost:5173/4173/3000` in `workers/lis-report-proxy.ts:39-41` behind an explicit dev env flag (`ALLOW_LOCAL_ORIGINS`). | Tightens prod CORS | S |
| **5** | `ENG-086` | Add `public/.well-known/security.txt` (`Contact`, `Canonical`, `Expires`). | Fixes `404` security discovery | S |
| **6** | `AIB-013`, `DB-010` | Replace `key={i}` with `key={param}` at `TestDetailModal.tsx:206`; delete unused `public/placeholder.svg` (`3.2 KB`). | Clean React + asset hygiene | S |
| **7** | `ENG-006`, `ENG-007`, `CRAFT-010` | Fix Vite `manualChunks` (`vite.config.ts:21`) splitting `search-fuse` into 2 chunks (`16.6` + `26.3 KB`), stop `modulepreload`ing lazy `cal-embed-W6fBIFnN.js`, and add `"sideEffects"` hint in `package.json`. | Drops eager JS / cuts LCP | S–M |
| **8** | `QA-008`, `GOV-019` | Change `.github/workflows/quality.yml:27` from `npm install` → `npm ci`; fix `docs/operations/dependency-review.md:28` (`"Vite 5"` → `vite@8.3.0`); remove `waitForTimeout(1500)` in `coverage-and-ai.spec.ts:171`. | Deterministic CI & accurate docs | S |

### Wave 2 — Patient Safety, Legal & Brand Approval *(Owner Review Needed)*

| # | Check IDs | Action |
|---|---|---|
| **9** | `LEGAL-005/006/010`, `OBS-002` | Resolve **C1–C4** (align `privacy` badge vs draft status, verify `NABL ISO 15189` proof, pick one canonical email `info@` vs Gmail, correct cookie/CSRF section, standardize `+91 70152 90782` label & `1st Floor`). |
| **10** | `AGENT-007`, `AEO-008`, `TRUST-002`, `SUP-004` | Resolve **C5–C6** (`panel-arthritis` 2 vs 4 params, Thyroid 3 vs 5 params, Thyroid fasting rule) + sync `dateModified` (`index.html:93` `2026-10-20` → dynamic build date in `scripts/postbuild-seo.mjs`). |
| **11** | `PERF-004`, `CRAFT-007`, `PWA-001` | Approve lightweight UI/PWA derivative of `public/brand/sawariya-dna-original.svg` (**`644.8 KB` raw / `210.7 KB br`** → target `<20 KB`, keeping original untouched in archive). Remove the 645 KB SVG from `manifest.webmanifest:13` (keep `icon-192.png` + `icon-512.png`). Fix `width`/`height` attrs (`60×60`/`32×32`) to match natural aspect ratio (`800×1501`). |

### Wave 3 — Worker Security & Patient Report Portal Hardening

| # | Check IDs | Exact Fix & File |
|---|---|---|
| **12** | `EDGE-006/013/014`, `ASEC-006`, `FIN-009` | In `workers/lis-report-proxy.ts`: remove `usedOtpTokens.clear()` (`:710` replay-guard wipe) and replace with bounded FIFO/TTL eviction; cap `pdfRes.arrayBuffer()` (`:815`) max bytes (e.g., 10 MB); measure UTF-8 byte length instead of `rawBody.length` (`:565`); enforce `https:` even when `ALLOWED_REPORT_PREFIXES` is set (`:329`); wrap `Promise.all` (`:726`) with `Promise.allSettled`; add missing security headers (`HSTS`, `XFO`, `CSP: default-src 'none'`, `Referrer-Policy`, `CORP`). |
| **13** | `SEC-002`, `ASEC-001`, `CRAFT-081` | Promote full CSP from `index.html:7` `<meta>` to HTTP header in `public/_headers:9` (add `form-action 'self'`); plan hash/nonce removal of `'unsafe-inline'`. |
| **14** | `FRONT-031/032/040`, `CRO-004`, `PROD-002/003` | In `ReportDownloadModal.tsx`: add **12s `AbortSignal.timeout`** to all 4 `fetch()` calls (`:123,171,181,212`), add **idle auto-lock + `expiresInSec`/`fileToken` countdown**, mask `+91 ${clean}` & `patientName` with a privacy toggle, add `BroadcastChannel` cross-tab clear, fix `focus:outline-none` (`:332`), align `4-digit` vs `maxLength={6}`, and add a privacy warning before `navigator.share({ files })` (`:246-256`). |
| **15** | `CRO-008`, `CRO-007`, `PROD-069` | Fix `RequisitionDrawer.tsx:46` word-boundary check (`/\bpt\b/`) instead of `includes('pt')`; persist `RequisitionContext` cart in `sessionStorage`; wire or delete orphaned `src/utils/whatsappCart.ts` (`[VERIFY: SDL-XXXX]`). |

### Wave 4 — Performance, A11y, Design Craft & CI Ratchets

| # | Check IDs | Exact Fix & File |
|---|---|---|
| **16** | Live A11y (Shard 6) | Fix **both `input[name="catalog-search"]`** labels (`Hero.tsx:273`, `TestCatalog.tsx:259`); add **`aria-modal="true"`** to `RequisitionDrawer`; fix **2 skipped heading levels** (`h1→h3` `"Processed In-House"`, `h2→h4` panel titles); enlarge **mobile top-bar `Call lab` (`19.8 px`) & `Chat on WhatsApp` (`19.8 px`)** plus `Google Maps`/`View larger map` to `≥44×44 px`; fix **`.peacock-test-card.spine-biochem` (`634 px` wide on `390 px` phone)**. |
| **17** | `FRONT-037`, `PROD-096` | Audit/bump the **`137` sub-12px classes** (`text-[9px..11px]`) across 25 components (`Hero.tsx`:18, `HomeCollection.tsx`:17, `TestCard.tsx`:14, `RequisitionDrawer.tsx`:11) for elderly/sunlight readability. |
| **18** | `DSGN-001/002`, `ENG-011`, `AIB-021` | Remove dead Tailwind v4 directives (`@theme inline` `tokens.css:243`, `@custom-variant` `index.css:5`) in TW `3.4.17`; fix `tailwind.config.ts:25` missing `hsl(...)` around `var(--border)`; remove global `will-change: transform` (`index.css:67`); reduce `37` `backdrop-filter` rules & `59 !important` in `components.css` (`1,210` lines). |
| **19** | `ENG-041..050`, `FRONT-040`, `PROD-099` | Add `@media print` / `@page` stylesheet hiding chrome/unlocked portal state; add click-to-load facade & fallback on `Contact.tsx:159-170` Google Maps iframe; add `sandbox`/`referrerPolicy` on fallback Cal.com iframe (`HomeCollection.tsx:348-354`). |
| **20** | `ENG-093`, `STATE-012`, `DB-011/016`, `I18N-011`, `GEO-004` | Enable TypeScript `strict: true` incrementally (`tsconfig.app.json:18`); unify duplicate `pushState`/`back()` between `dialog.tsx:58-65` & `TestCatalog.tsx:56-65`; add `ArrowDown`/`ArrowUp` + `role="option"` to `Hero.tsx:316` search listbox; sync `TestCatalog` filters to URL; add `Noto Sans Devanagari` fallback; expand `serviceCoverage.ts` PIN lookup beyond `127306`; add parking/lift/wheelchair access note for `1st Floor` lab. |
| **21** | `CRAFT-001/043/044`, `ENG-081` | Move `<script type="module">` ahead of JSON-LD so `<head>` critical path stays well under `14 KB` (currently `14,832 B`); resolve `2` `<h1>` (`<main>` + `<noscript>`); link `FAQPage` JSON-LD `@id` to `#lab`; add `Noto` / `Accept: text/markdown` negotiation if desired. |
| **22** | `QA-008`, `OBS-005` | Add CI byte budgets, HTTP header assertions, and post-deploy smoke ping to `.github/workflows/quality.yml`; configure external uptime alerting on `GET /api/reports/health`; confirm CF WAF rule for non-browser monitoring UAs. |

---

## 5. Live Playwright & `@axe-core/playwright` Runtime Summary (Shard 6)

| Check | Desktop `1280×800` | Mobile `390×844` | All 6 Viewports (`320–1920`) |
|---|---|---|---|
| **Console / Page Errors** | `0` | `0` | **`0`** across all 6 |
| **HTTP `≥ 400` / Failed Requests** | `0` | `0` | **`0`** across all 6 |
| **Horizontal Overflow** | `false` | `false` | **`false`** on all 6 |
| **Axe WCAG 2.2 AA Violations** | **`0`** (`31` pass, `284` incomplete contrast*) | **`0`** (`31` pass, `155` incomplete contrast*) | Open `RequisitionDrawer`: `0` violations (`25` pass, `304` contrast + `6` `aria-hidden-focus` incomplete) |
| **TTFB / FCP / LCP** | `221 ms` / `1,276 ms` / **`3,024 ms`** ❌ | `215 ms` / `1,152 ms` / `1,152 ms` | Desktop LCP exceeds `2.5s` target |
| **CLS** | `0.00106` | `0.00004` | Excellent |
| **Requests / Transfer / Decoded** | `26` / `449.8 KB` / **`1,480.9 KB`** | — | `1,754` DOM nodes · `2` 3rd-party origins · `13/16` fonts loaded |
| **Local `dist-pages` Suites** | `test:e2e:pages`: **`17/17 PASS`** (`1.6m`) | `test:a11y:pages`: **`30/30 PASS`** (`2.3m`) | `prefers-reduced-motion`: `0` running animations |

*\*`incomplete` contrast results are caused by pseudo-element/gradient backgrounds that Axe cannot auto-compute — spot-check manually with computed pixels.*

---

## 6. Tooling Caveats & Verified Clean Baselines

- **Tooling Caveats:**
  - `knip` hit an `oxc-parser` `ArrayBuffer` OOM under Node `v24.13.1` — rerun under Node `20`/`22` LTS for automated dead-export pruning.
  - `@axe-core/playwright` triggers 1 CSP `connect-src` warning on `fonts.googleapis.com` purely from Axe's own XHR stylesheet fetch (normal live browsing has `0` CSP errors).
  - Cloudflare WAF returned `403` to Python `urllib` UA on `/api/reports/health` while `curl` returned `200 OK`.
- **Clean Baselines Verified (Do Not Break):**
  - `npm run lint` (`0` errors, `4` pre-existing `react-refresh` warnings) · `npm run typecheck` (`0`) · `npm run validate:content` (`0`) · `npm run test:unit` (**`17/17` files, `140/140` PASS**)
  - `npm audit --omit=dev --audit-level=high`: **`0` vulnerabilities**
  - `gitleaks`: **`0` leaks** (`323` commits + `dist/`) · `madge --circular`: **`0` circular** (`58` files) · `lychee --root-dir dist`: **`11 OK, 0 errors`**
  - `http://`, `www.`, `.in` → `301` apex · HTTP/3 (`alt-svc: h3`) · HSTS · `nosniff` · `DENY` · `COOP`/`CORP` · `Permissions-Policy` · custom `404` (`noindex,follow`)
  - Live `OPTIONS` evil origin fails closed · Worker `/api/reports/health` `200 OK` (`configured:true, kvBound:true`)
  - `0` `console.log` · `0` `any`/`@ts-ignore` · `0` `dangerouslySetInnerHTML` · `0` `empty_catch` · `0` `localhost` refs in `src/`

---

## Next Step (Recommended)
Say **"execute Wave 1"** and I'll apply the 8 zero-risk technical fixes (caching header fix, `HEAD /api/reports/health`, `localhost` origin gate, `security.txt`, `key={param}`, `placeholder.svg` cleanup, Vite chunk/preload fix, CI `npm ci` + doc fix) in a **fresh isolated git worktree** with full test/build proof — while you review **Wave 2 (C1–C6)** and Cloudflare DNS (`_dmarc` + DNSSEC).
