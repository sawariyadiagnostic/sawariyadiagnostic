# Shard 6 — Live Browser, Playwright & Axe Runtime Audit

- **Target:** `https://sawariyadiagnostics.com/` (read-only live audit) + local `dist-pages` (`test:e2e:pages`, `test:a11y:pages`)
- **Date:** 2026-12-28 (`2026-12-28T08:15:51Z` – `2026-12-28T08:21:15Z`)
- **Engine:** Playwright Chromium `156.0.8078.4` (`headless: true`) via `C:\Users\Dell\Desktop\python\website-github-sync\node_modules`
- **Axe-core:** `@axe-core/playwright` tags `['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']`
- **Repo Integrity:** `git -C "C:\Users\Dell\Desktop\python\website-github-sync" status --short` → **clean (empty output)** before and after all runs. Scripts stored strictly in agent scratch directory; `--output` directed outside repo.

---

## Executive Summary

| Check | Result |
| --- | --- |
| Live HTTP Status | `200 OK` (Cloudflare edge `HIT`, `zstd`, `AMS`) |
| Normal-Load Console Errors / Warnings | **0 errors / 0 warnings** across all 6 viewports (`0` page errors, `0` HTTP `>=400`, `0` request failures) |
| Axe Violations (Desktop `1280×800`) | **0 violations** (`31` passes, `1` incomplete rule / `284` nodes) |
| Axe Violations (Mobile `390×844`) | **0 violations** (`31` passes, `1` incomplete rule / `155` nodes) |
| Axe Violations (`RequisitionDrawer` open) | **0 violations** (`25` passes, `2` incomplete rules / `310` nodes) |
| Page-Level Horizontal Overflow | **None** (`scrollWidth <= innerWidth`) on all 6 viewports (`320` to `1920`) |
| Uncontested Desktop CWV (`1280×800`) | TTFB `221 ms`, FCP `1,276 ms`, **LCP `3,024 ms` (Needs Improvement)**, CLS `0.00106` |
| Uncontested Mobile CWV (`390×844`) | TTFB `215 ms`, FCP `1,152 ms`, LCP `1,152 ms`, CLS `0.00004` |
| Payload / DOM (`1280×800`) | `26` requests, `449.8 KB` transfer (`442.3 KB` encoded / **`1,480.9 KB` decoded**), `1,754` DOM nodes, `2` third-party origins |
| Heaviest Asset | `/brand/sawariya-dna-original.svg` — **`198.9 KB` transfer / `644.8 KB` decoded (~44% of total site weight)** |
| Local `npm run test:e2e:pages` (`dist-pages`) | **17 / 17 passed** (`1.6m`) |
| Local `npm run test:a11y:pages` (`dist-pages`) | **30 / 30 passed** (`2.3m`) |

---

## 1. Live HTTP Headers & Document Metadata (`1280×800`)

### Response Headers (`https://sawariyadiagnostics.com/`)

| Header | Value |
| --- | --- |
| `status` | `200` |
| `server` | `cloudflare` |
| `cf-cache-status` | `HIT` (`cfEdge;dur=27,cfOrigin;dur=0`) |
| `content-encoding` | `zstd` |
| `cache-control` | `public, max-age=0, must-revalidate` |
| `content-security-policy` | `frame-ancestors 'none'` *(HTTP header; meta CSP enforces `connect-src` — see Finding 2)* |
| `strict-transport-security` | `max-age=31536000; includeSubDomains` |
| `x-frame-options` | `DENY` |
| `x-content-type-options` | `nosniff` |
| `referrer-policy` | `strict-origin-when-cross-origin` |
| `permissions-policy` | `camera=(), microphone=(), geolocation=()` |
| `cross-origin-opener-policy` | `same-origin-allow-popups` |
| `cross-origin-resource-policy` | `same-origin` |

### Document Head Metadata

| Field | Value |
| --- | --- |
| `<html lang>` | `en-IN` |
| `<title>` | `Diagnostic Lab in Charkhi Dadri \| Sawariya Diagnostic` |
| `<meta name="viewport">` | `width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover` |
| `<meta name="description">` | `Sawariya Diagnostic Lab in Charkhi Dadri, Haryana. Individual diagnostic tests, home-collection requests, and report assistance.` |
| `<link rel="canonical">` | `https://sawariyadiagnostics.com/` |
| `<meta name="robots">` | `index, follow, max-image-preview:large` |
| `<meta property="og:image">` | `https://sawariyadiagnostics.com/og-image.png` |
| JSON-LD `<script>` count | `2` |

---

## 2. Multi-Viewport Overflow, Console, Network & Performance Matrix

> **Note on Console/CSP Attribution:** During the initial 6-viewport sweep, `390×844` and `1280×800` each logged `1` CSP error + `1` preload warning (`fonts.googleapis.com` blocked by `connect-src`). A dedicated phase-separated rerun (`deep-check.mjs`) **proved empirically** that normal page load produces **`0` console errors, `0` warnings, and `0` failed requests**; the CSP violation is fired **only while `@axe-core/playwright` executes its XHR stylesheet check**.
>
> **Note on CPU Contention:** The 6-viewport sweep ran concurrently with `test:e2e:pages`, inflating LCP/DCL on some runs (e.g., `1280×800` LCP `6,728 ms`). An **uncontested rerun** was immediately captured for `1280×800` and `390×844` and is reported alongside the sweep.

| Viewport | `scrollW` / `innerW` | Page Overflow | Height | DOM Nodes | TTFB | FCP | LCP (sweep / *uncontested*) | CLS | Long Tasks | Reqs | Transfer / Decoded | 3rd-Party Origins | Console Err/Warn (load) | HTTP `>=400` / Fail (load) | Tap Targets `<44×44` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `320×640` | `320 / 320` | No (`false`) | `12,316 px` | `1,754` | `233 ms` | `4,304 ms` | `6,404 ms` | `0.00008` | `6` | `26` | `449.9 KB / 1,480.9 KB` | `2` | `0 / 0` | `0 / 0` | `7` |
| `360×740` | `360 / 360` | No (`false`) | `11,551 px` | `1,754` | `215 ms` | `1,084 ms` | `1,084 ms` | `0.00005` | `6` | `26` | `449.8 KB / 1,480.9 KB` | `2` | `0 / 0` | `0 / 0` | `7` |
| `390×844` | `390 / 390` | No (`false`) | `11,141 px` | `1,754` | `191 ms` | `1,260 ms` | `2,344 ms` / **`1,152 ms`** | `0.00004` | `6` | `26` | `449.8 KB / 1,480.9 KB` | `2` | `0 / 0`* | `0 / 0`* | `7` |
| `768×1024` | `762 / 768` | No (`false`) | `12,937 px` | `1,754` | `199 ms` | `1,216 ms` | `3,176 ms` | `0.00041` | `5` | `26` | `449.7 KB / 1,480.9 KB` | `2` | `0 / 0` | `0 / 0` | `7` |
| `1280×800` | `1,274 / 1,280` | No (`false`) | `9,277 px` | `1,754` | `221 ms` | `2,436 ms` | `6,728 ms` / **`3,024 ms`** | `0.00106` | `7` | `26` | `449.8 KB / 1,480.9 KB` | `2` | `0 / 0`* | `0 / 0`* | `7` |
| `1920×1080` | `1,914 / 1,920` | No (`false`) | `9,511 px` | `1,754` | `247 ms` | `3,132 ms` | `7,332 ms` | `0.00035` | `8` | `26` | `449.8 KB / 1,480.9 KB` | `2` | `0 / 0` | `0 / 0` | `7` |

\* `1` error + `1` warning + `1` XHR failure (`csp`) observed **only during `@axe-core/playwright` execution**, not during normal page load.

### Sub-container Overflow & Mobile Card Width Finding

- Both `<html>` and `<body>` enforce `overflow-x: hidden`, preventing page-level horizontal scrollbars at all 6 viewports.
- On `768px`, `1280px`, and `1920px`, `5` decorative background `div.absolute` blur elements extend outside their `<section class="overflow-hidden">` bounds (benign visual bleeds).
- On mobile `320px`/`360px`/`390px`, `592–596` child rects extend past `innerWidth` inside intentional horizontal scroll containers (`overflow-x: auto`). However, **one real mobile UX defect was found**:
  - `.peacock-test-card.spine-biochem` (inside `<div class="flex sm:grid ... overflow-x: auto">`, container width `354 px`, `scrollWidth: 4,086 px`) renders at **`width: 634 px` on a `390 px` viewport** (`right: 652`), forcing users to horizontally pan *within a single card* (nearly `1.8×` the phone screen width).

### Performance Breakdown (`1280×800`)

- **LCP Element:** `h1.text-[clamp(1.85rem,1.25rem+3vw,3.35rem)].font-black` (`"Precision Pathology.Trusted Diagnostics in Charkhi Dadri."`, size `96,600`). Uncontested LCP: **`3,024 ms`** (FCP `1,276 ms`, gap `1,748 ms`).
- **CLS Sources:** `["nav", "div", "button"]` at `4,078 ms` (`0.00106` — negligible).
- **Third-Party Origins (`2`):** `https://fonts.googleapis.com`, `https://static.cloudflareinsights.com`.
- **Request Types (`25` resource entries + `1` document):** `script: 21`, `link: 2`, `img: 1`, `xmlhttprequest: 1`.
- **Long Tasks (sweep `1280×800`):** `7` tasks (`63 ms` – `685 ms`; total blocking time inflated by contention, re-check shows JS parse/eval + framer-motion still present).

#### Top 10 Heaviest Resources (by decoded size)

| Resource | Type | Transfer (B) | Encoded (B) | Decoded (B) | % of Total Decoded |
| --- | --- | --- | --- | --- | --- |
| `/brand/sawariya-dna-original.svg` | `img` | `198,940` | `198,640` | **`644,754`** | **43.5%** |
| `/assets/index-DU52LiJ7.js` | `script` | `124,644` | `124,344` | `415,152` | 28.0% |
| `/assets/index-YJSKMsF0.css` | `link` | `23,194` | `22,894` | `122,124` | 8.2% |
| `/assets/framer-motion-DVRHxSxW.js` | `script` | `29,167` | `28,867` | `78,674` | 5.3% |
| `/assets/TestCatalog-CxOxVN06.js` | `script` | `15,343` | `15,043` | `58,772` | 4.0% |
| `/assets/search-fuse-DjkVmwq_.js` | `script` | `10,226` | `9,926` | `26,288` | 1.8% |
| `/assets/HomeCollection-95xx6hqq.js` | `script` | `6,771` | `6,471` | `20,755` | 1.4% |
| `/assets/CoverageChecker-C_CZsATc.js` | `script` | `5,723` | `5,423` | `18,575` | 1.3% |
| `/assets/search-fuse-D7VWcJG6.js` | `script` | `5,513` | `5,213` | `16,635` | 1.1% |
| `/assets/Team-D4jyhFIp.js` | `script` | `4,065` | `3,765` | `10,433` | 0.7% |

*(Also notable: two separate Fuse search chunks are loaded eagerly on initial page load: `search-fuse-DjkVmwq_.js` and `search-fuse-D7VWcJG6.js`; plus `cal-embed-W6fBIFnN.js` `8.4 KB` decoded took `1,230 ms`.)*

### Loaded Fonts (`document.fonts`)

- **Total entries:** `16` (`13 loaded`, `3 unloaded`)
- `DM Sans` (`400`, `500`, `600`, `700` normal — 2 unicode-range subsets each): **8 / 8 `loaded`**
- `Outfit` (`500` ×2 unloaded, `600` ×1 unloaded + ×1 loaded, `700` ×2 loaded, `800` ×2 loaded): **5 / 8 `loaded`**, **3 unused subset/weights `unloaded`**

---

## 3. Semantic HTML, Media, IDs & Mobile Tap Targets

| Check | Result | Detail |
| --- | --- | --- |
| Rendered `<h1>` count | **`1`** (PASS) | `"Precision Pathology.Trusted Diagnostics in Charkhi Dadri."` |
| Total headings (`h1–h6`) | `46` | — |
| Skipped heading levels | **`2`** (FINDING) | `h1` → `h3` (`"Processed In-House"`) and `h2` (`"Individual Tests. Transparent Pricing."`) → `h4` (`"Complete Hemogram"` and 11 sibling panel cards) |
| `<img>` total | `3` | All use `./brand/sawariya-dna-original.svg` |
| `<img>` missing `alt` attr | **`0`** | `2` decorative (`alt=""`, `fetchpriority="high"`), `1` informative (`alt="Sawariya Diagnostic Lab DNA Emblem"`, `loading="lazy"`) |
| `<img>` missing `width`/`height` | **`0`** | All have explicit attributes (`60×60`, `60×60`, `32×32`) |
| `<img>` broken (`naturalWidth===0`) | **`0`** | — |
| `<img>` aspect ratio mismatch | **3 / 3** (FINDING) | Natural dimensions **`800×1501`** (`~0.533` portrait) vs `width/height` **`60×60` / `32×32`** (`1:1` square); visually preserved via `object-fit: contain`, but HTML attributes misstate intrinsic ratio |
| `<iframe>` total | `1` | Google Maps embed (`maps.google.com/maps?q=28.594492,76.260972&z=16&output=embed`) |
| `<iframe>` missing `title` / `loading` | **`0` / `0`** (PASS) | `title="Sawariya Diagnostic Lab Google Maps Location"`, `loading="lazy"` |
| Duplicate DOM `id`s | **`0`** (PASS) | `[]` |
| Empty accessible names (`<button>`, `<a>`) | **`0`** (PASS) | `[]` on both `1280×800` and `390×844` |
| `input[name="catalog-search"]` label | **Missing explicit label** (FINDING) | Both catalog search inputs (`"Ask about an individual test…"` and `"Search tests, panels, or health conditions…"`) have `id=null`, `aria-label=null`, `aria-labelledby=null`, no `<label>` wrapper (rely solely on `placeholder`). Contrast: coverage search input *does* have `aria-label`. |

### Mobile Tap Targets `< 44×44px` (`390×844` & `320×640` — all `7` items)

| Element | Accessible Name | Size at `390×844` | Size at `320×640` | `href` |
| --- | --- | --- | --- | --- |
| `a.flex.items-center` | `Call lab at +91 99919 41207` | **`35.5 × 19.8 px`** | `35.5 × 19.8 px` | `tel:+919991941207` |
| `a.flex.items-center` | `Chat on WhatsApp` | **`64.6 × 19.8 px`** | `64.6 × 19.8 px` | `https://wa.me/919991941207?...` |
| `a.font-bold.text-[#155E9A]` | `Check Routes➔` | `89.3 × 16 px` | `89.3 × 16 px` | `#home-collection` |
| `a.text-[#155E9A].font-semibold` | `info@sawariyadiagnostics.com` | `177.6 × 16 px` | `135.2 × 16 px` | `mailto:info@sawariyadiagnostics.com` |
| `a.inline-flex.items-center` | `View larger map in Google Maps` | `156.8 × 30 px` | `156.8 × 30 px` | `https://maps.app.goo.gl/Kcxzwy1dq65FB6g8A` |
| `a.apple-pressable.squircle-btn` | `Google Maps` | `149.9 × 38 px` | `149.9 × 38 px` | `https://maps.app.goo.gl/Kcxzwy1dq65FB6g8A` |
| `a.text-slate-300.hover:text-white` | `info@sawariyadiagnostics.com` | `171.8 × 16 px` | `171.8 × 16 px` | `mailto:info@sawariyadiagnostics.com` |

*(Note: top-bar Call and WhatsApp links are `19.8 px` tall — well below both `44×44 px` mobile recommendation and `24×24 px` WCAG 2.2 AA Target Size Minimum (`2.5.8`) unless exempted by spacing/inline rules; `Google Maps` button is `38 px` tall vs `44 px` design standard.)*

---

## 4. `@axe-core/playwright` Audit (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`)

### Violations

| Surface | Violations Count | Total Nodes | Passes | Inapplicable | Incomplete |
| --- | --- | --- | --- | --- | --- |
| Live Desktop (`1280×800`) | **`0`** | `0` | `31` | — | `1` rule (`284` nodes) |
| Live Mobile (`390×844`) | **`0`** | `0` | `31` | — | `1` rule (`155` nodes) |
| Live Desktop + `RequisitionDrawer` open | **`0`** | `0` | `25` | `38` | `2` rules (`310` nodes) |

### Incomplete Checks Requiring Manual Contrast / Focus Review

| Surface | Rule ID | Impact | Count | Breakdown / Reason | Sample Selectors |
| --- | --- | --- | --- | --- | --- |
| Desktop `1280×800` | `color-contrast` | `serious` | **`284`** | `264` pseudo-element background; `14` non-text characters; `3` background gradient; `3` overlapping elements | `.sm\:text-\[11\.5px\]`, `h1`, `.bg-\[image\:var\(--brand-spectrum\)\]`, `.animate-slide-in-left > ...` |
| Mobile `390×844` | `color-contrast` | `serious` | **`155`** | Same pattern (pseudo-element / gradient backgrounds prevent automated sampling) | — |
| Drawer Open (`1280×800`) | `color-contrast` | `serious` | **`304`** | Same pattern across backdrop + drawer surface | — |
| Drawer Open (`1280×800`) | `aria-hidden-focus` | `serious` | **`6`** | Axe marked `6` background nodes incomplete while drawer was open *(no confirmed violations)* | — |

### CSP Interaction Logged During Axe Execution

```text
[error] Connecting to 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap' violates the following Content Security Policy directive: "connect-src 'self' https://app.cal.com https://cal.com https://cloudflareinsights.com". The action has been blocked.
[warning] Couldn't load preload assets: ProgressEvent
```

Confirmed triggered **only** by `@axe-core/playwright`'s XHR fetch, not normal browsing.

---

## 5. Reduced Motion (`prefers-reduced-motion: reduce`)

| Metric | Value | Status |
| --- | --- | --- |
| `matchMedia('(prefers-reduced-motion: reduce)').matches` | `true` | PASS |
| Running Web Animations (`document.getAnimations()`) | **`0`** (`1` total non-running) | PASS |
| Active CSS Animations (`animationName !== 'none'`, `dur > 0.01s`) | **`0`** | PASS |
| Non-zero CSS Transitions (`dur > 0.05s`) | **`0`** | PASS |

---

## 6. Keyboard `Tab` Navigation (First 10 Stops at `1280×800`)

| Stop | Tag | Accessible Name | Rect (`x, y, w×h`) | Outline / Focus Ring | Visible Indicator? |
| --- | --- | --- | --- | --- | --- |
| `1` | `a` (`#main-content`) | `Skip to main content` | `16, -80, 195×48` → **`16, 16, 195×48` after 600 ms** (`transform` 0.2s) | `solid 3px rgb(21, 94, 154)` | Yes (after 0.2s transition) |
| `2` | `a` (`tel:+919991941207`) | `Call lab at +91 99919 41207` | `1050, 4, 109×20` | `solid 3px rgb(21, 94, 154)` | Yes |
| `3` | `a` (`https://wa.me/...`) | `Chat on WhatsApp` | `1186, 4, 72×20` | `solid 3px rgb(21, 94, 154)` | Yes |
| `4` | `button` | `Back to top` | `32, 37, 222×75` | `solid 3px rgb(21, 94, 154)` | Yes |
| `5` | `button` | `Tests` | `279, 52, 67×44` | `solid 3px rgb(21, 94, 154)` | Yes |
| `6` | `button` | `About` | `349, 52, 73×44` | `solid 3px rgb(21, 94, 154)` | Yes |
| `7` | `button` | `Services` | `426, 52, 88×44` | `solid 3px rgb(21, 94, 154)` | Yes |
| `8` | `button` | `Our Team` | `518, 52, 95×44` | `solid 3px rgb(21, 94, 154)` | Yes |
| `9` | `button` | `Contact` | `616, 52, 86×44` | `solid 3px rgb(21, 94, 154)` | Yes |
| `10` | `button` | `Service Areas` | `727, 52, 151×44` | `outline: 2px transparent` + inset/ring `boxShadow` | Yes (subtle; verify contrast vs `#155E9A` outline on stops 1–9) |

---

## 7. Live `TestCatalog` Search & `RequisitionDrawer` Flow (Read-Only)

All `POST`/`PUT`/`PATCH`/`DELETE` requests were intercepted and aborted (only Cloudflare RUM `POST https://sawariyadiagnostics.com/cdn-cgi/rum?` attempted and was blocked cleanly).

- **Catalog Search Input Found:** `input[name="catalog-search"]` (`placeholder="Ask about an individual test…"`, plus second input `"Search tests, panels, or health conditions (e.g. CBC, Thyroid, Sugar, LFT)…"`).
- **Search `"CBC"`:** Matched `Complete Hemogram`, `Doorstep Blood Collection`, and FAQ `"Do I need to fast before my blood test?"` (`15` visible `Add` buttons).
- **No-Results State (`"zzzznoresults999"`):** Correctly rendered `"0 MATCHES"`.
- **Add Test (`"Add"`):** Clicked `Add` on `Complete Hemogram` → opened `RequisitionDrawer` cleanly.
- **Drawer Attributes:** `role="dialog"`, **`aria-modal=null` (missing `aria-modal="true"`)**, `aria-label="Test request"`, heading `"Review your selected tests"`.
- **Drawer Focus Management:** Focus moved inside dialog (`Remove Complete Hemogram from request`).
- **Drawer Actions Rendered:** `Remove`, `Add more tests to reach ₹1,000 →`, `Clear tests`, `Close`.
- **Drawer Close (`Escape`):** Closed cleanly (`role="dialog"` count returned to `0`).

---

## 8. Local `dist-pages` Playwright Test Suites

`dist-pages` present (built `2026-12-27 22:27:36`). Both suites were run read-only against `http://127.0.0.1:4173` with `--output` routed to scratch space:

| Suite | Passed | Failed | Duration | Spec Files |
| --- | --- | --- | --- | --- |
| `test:e2e:pages` | **`17`** | `0` | `1.6m` | `smoke.spec.ts`, `pages-artifact.spec.ts`, `requisition.spec.ts` |
| `test:a11y:pages` | **`30`** | `0` | `2.3m` | `accessibility.spec.ts`, `accessibility-interactions.spec.ts` |

*(No edits made to `website-github-sync`; `git status --short` verified empty.)*

---

## 9. Top 8 Runtime Findings (Prioritized)

1. **HIGH (Performance) — Unoptimized 645 KB DNA SVG (`44%` of total site weight):** `/brand/sawariya-dna-original.svg` transfers `198.9 KB` (`644.8 KB` decoded) to render at `60×60` (×2, `fetchpriority="high"`) and `30×30` (×1). Larger than main JS (`415 KB`) + CSS (`122 KB`) combined. Also has aspect-ratio attribute mismatch (`800×1501` natural vs `60×60` / `32×32` HTML attrs).
2. **HIGH (Performance) — Desktop LCP `3,024 ms` (Uncontested):** Above the `2.5 s` "Good" threshold (`1,276 ms` FCP → `3,024 ms` LCP on `h1`). Main bundle `415 KB` decoded + `framer-motion` `78.7 KB` + two eager Fuse search chunks (`42.9 KB` decoded) + `5–8` long tasks delay hero paint stabilization.
3. **MEDIUM (Mobile UX) — `.peacock-test-card.spine-biochem` renders `634 px` wide on a `390 px` viewport:** Inside its `overflow-x: auto` strip (`w: 354`, `scrollWidth: 4,086`), cards exceed phone screen width by `1.8×`, degrading horizontal swipe UX.
4. **MEDIUM (A11y / WCAG 2.2) — 7 mobile tap targets `< 44×44 px`:** Top-bar `Call lab` (`35.5×19.8 px`) and `Chat on WhatsApp` (`64.6×19.8 px`) fall under `24 px` height; `Google Maps` CTA (`38 px`), `View larger map` (`30 px`), and 3 text links (`16 px` height) miss the `44 px` touch-target floor.
5. **MEDIUM (A11y / Semantics) — Both `input[name="catalog-search"]` inputs lack explicit labels:** Neither has `<label>`, `aria-label`, `aria-labelledby`, or `id`; both rely solely on `placeholder` text (unlike the coverage search input, which correctly provides `aria-label`).
6. **MEDIUM (A11y / Semantics) — `2` skipped heading levels:** `h1` → `h3` (`"Processed In-House"`) and `h2` (`"Individual Tests. Transparent Pricing."`) → `h4` (`"Complete Hemogram"` + 11 sibling panel cards).
7. **MEDIUM (A11y / Dialog) — `RequisitionDrawer` omits `aria-modal="true"` + 6 Axe `aria-hidden-focus` incomplete nodes:** Drawer sets `role="dialog"` and `aria-label="Test request"`, focuses inside, and closes on `Escape`, but lacks `aria-modal="true"`. Also note `284` desktop / `155` mobile `color-contrast` incomplete nodes caused by pseudo-element backgrounds (manual contrast verification advised).
8. **LOW (CSP / Consistency) — Inconsistent focus ring on Stop 10 + CSP `connect-src` blocks Axe XHR font CSS fetch:** Nav stops `1–9` use crisp `3px solid rgb(21, 94, 154)`, while stop `10` (`Service Areas`) uses `2px transparent` outline + box-shadow. Additionally, `connect-src` omits `https://fonts.googleapis.com` (harmless on normal load — `0` errors — but causes CSP error during automated stylesheet XHR tools like `axe-core`), and `3` of `8` `Outfit` font entries remain `unloaded`.
