# Shard 5 Audit — `T9-product-depth` + `T10-frontier-surfaces` (200 Checks)

- **Target Repo (Read-Only):** `C:\Users\Dell\Desktop\python\website-github-sync` (`main` @ `68aa59a`)
- **Live URL:** `https://sawariyadiagnostics.com/`
- **Prior Context:** [`../../2026-12-28_full-audit/00_SUMMARY.md`](../../2026-12-28_full-audit/00_SUMMARY.md)
- **Audit Date:** `2026-12-28`
- **Scope:** 200 checks across Domains 54–63 (`T9-product-depth`: 100 · `T10-frontier-surfaces`: 100)

---

## Summary Tally

| Status | Count | Share |
|---|---|---|
| **Pass** | **18** | 9.0% |
| **Fix** | **29** | 14.5% |
| **Investigate** | **12** | 6.0% |
| **N/A** | **141** | 70.5% |
| **Total** | **200** | **100.0%** |

### Breakdown by Domain

| Domain | Tier | Pass | Fix | Investigate | N/A | Total |
|---|---|---|---|---|---|---|
| `54_prod_auth_and_onboarding` | `T9-product-depth` | 1 | 4 | 1 | 14 | 20 |
| `55_prod_editors_and_uploads` | `T9-product-depth` | 0 | 1 | 0 | 19 | 20 |
| `56_prod_notifications_and_time` | `T9-product-depth` | 4 | 2 | 5 | 9 | 20 |
| `57_prod_pricing_and_embeds` | `T9-product-depth` | 7 | 4 | 0 | 9 | 20 |
| `58_prod_devdocs_and_lowbw` | `T9-product-depth` | 3 | 7 | 1 | 9 | 20 |
| `59_front_ai_and_multimodal` | `T10-frontier-surfaces` | 0 | 0 | 0 | 20 | 20 |
| `60_front_ecom_and_regulated` | `T10-frontier-surfaces` | 2 | 7 | 1 | 10 | 20 |
| `61_front_social_and_marketplace` | `T10-frontier-surfaces` | 0 | 0 | 0 | 20 | 20 |
| `62_front_collab_and_crypto` | `T10-frontier-surfaces` | 0 | 0 | 0 | 20 | 20 |
| `63_front_kiosk_and_economics` | `T10-frontier-surfaces` | 1 | 4 | 4 | 11 | 20 |

---

## Top 10 Highest-Impact Findings (Health/Regulated UX + Rural Low-Bandwidth India)

| Rank | Card ID(s) | Priority | Area | Exact Finding & File Location | Actionable Fix |
|---|---|---|---|---|---|
| **1** | `PROD-091`, `PROD-095` | P0 | Rural 3G/4G First-Load | Initial transfer is **`~359.5 KB br`** (`148.8 KB br` HTML+CSS+JS + **`210.7 KB br` / `644,754 B` raw `sawariya-dna-original.svg`**) >3.5× the 100 KB floor; `public/_headers` `Cache-Control` concatenation breaks repeat-visit caching (`CF-Cache-Status: MISS`). | Fix `public/_headers` `Cache-Control` scope; ship `<20 KB` UI/PWA logo derivative (drop 630 KB SVG from `manifest.webmanifest:13`); unify duplicated `search-fuse` chunks. |
| **2** | `FRONT-032`, `PROD-002`, `PROD-003` | P0 | Patient Report Auto-Lock & Session | `ReportDownloadModal.tsx:69-100,194-197` leaves unlocked patient reports visible **indefinitely** (no idle countdown, no `visibilitychange` lock, ignores Worker `expiresInSec: 1800` & 15-min `fileToken`). Modal is also mounted separately in `App.tsx:124`, `Hero.tsx:229`, `Navbar.tsx:120` with no cross-tab clear. | Add 3–5 min idle auto-lock with 30s warning, purge DOM state on tab close/expiry, inline OTP re-auth on 401 download, and centralize modal state + `BroadcastChannel` sync. |
| **3** | `FRONT-036`, `FRONT-038` | P0 | DPDP Consent & Legal Contradictions | `LegalModal.tsx:81` renders 20KB+ legal docs as raw `<pre>` with no plain-language summary/download. **Contradictions:** `privacy-policy.ts:1` claims `"session cookies ... CSRF"` (0 cookies used) & lists `sawariyadiagnosticckd11@gmail.com` vs `info@sawariyadiagnostics.com` (`site.ts:19`); `terms-patient-rights.ts:1` says `"Approved for Public Notice"` while `site.ts:6` enforces `owner-review-required`. | Align email/cookie/approval copy with owner + legal review; add DPDP summary card, downloadable copy, and 1-line consent link beneath OTP submit. |
| **4** | `FRONT-040`, `PROD-069` | P0 | Zero-Leak Print & Share Sanitization | **0 `@media print` rules** across repo (printing leaks dark UI/nav/unlocked screen content). `ReportDownloadModal.tsx:246-256` calls `navigator.share({ files: [file] })` with zero privacy warning that WhatsApp/email creates an unexpiring copy. | Add `@media print` rules hiding chrome/report modal (or clean requisition quote print view); display brief confirmation/privacy warning before `navigator.share`. |
| **5** | `FRONT-037`, `PROD-096` | P0 | Elderly & Outdoor Readability Floor | **137 sub-12px classes** (`text-[10px]`, `text-[10.5px]`, `text-[11px]`) across 25 components (`Hero.tsx`:18, `HomeCollection.tsx`:17, `TestCard.tsx`:14, `RequisitionDrawer.tsx`:11, `TestDetailModal.tsx`:9, `ReportDownloadModal.tsx`:4) plus `text-[9px]` (`Team.tsx:45`). | Enforce `12px` (`text-xs`) floor for visible labels and `14–16px` for clinical/OTP instructions, phone numbers, and prices; run live outdoor sunlight sweep at `360px`. |
| **6** | `FRONT-031` | P0 | Sensitive-Data Privacy Masking | `ReportDownloadModal.tsx:140` shows full unmasked phone number (`+91 ${clean}`) in status message and `:383-399` displays full `patientName` + tests with no one-tap hide/mask toggle. | Mask OTP phone (`+91 ••••••1207`) and add a `Hide / Show details` toggle on unlocked report cards for shared/public phone use. |
| **7** | `PROD-099`, `PROD-080`, `PROD-073` | P1 | Maps Facade & Embed Resilience | Cal.com (`HomeCollection.tsx:28,281`) IS click-to-load with fallbacks (**good**), **but** `Contact.tsx:159-170` auto-loads Google Maps iframe on scroll with no error/timeout fallback; fallback Cal.com iframe (`HomeCollection.tsx:348-354`) lacks `referrerPolicy`. | Make Google Maps click-to-load with static facade + 8s fallback; add `referrerPolicy` & review `sandbox` on Cal.com iframe. |
| **8** | `PROD-094`, `PROD-092`, `PROD-093`, `PROD-098` | P1 | Rural Android & Offline Resilience | Synchronous Google Fonts (`index.html:35-43`, 8 weights, 2 origins), 0 `navigator.connection`/`saveData` checks, 0 offline/Service Worker queues, heavy `backdrop-filter: blur(24px)` + huge `blur-[100..140px]` orbs, and memory-only `RequisitionContext` cart. | Async-load/self-host fonts, respect `saveData` to cut blurs, persist cart IDs in `sessionStorage`, and add an offline banner (`navigator.onLine`). |
| **9** | `PROD-005`, `PROD-031`, `PROD-042` | P1 | OTP, Toast Overlap & IST Clarity | `ReportDownloadModal.tsx:328` allows 6 digits while label says 4-digit OTP (no auto-submit); `<Toaster position="bottom-center" />` (`App.tsx:128`) lacks `visibleToasts={3}` and offset above `MobileBottomDock` (`z-[120]`); `07:00 AM–07:00 PM` omits explicit `IST` label (`HomeCollection.tsx:241`). | Align OTP regex/maxLength + auto-submit; configure `Toaster` `visibleToasts={3}` + mobile offset; append `IST` to operating hours. |
| **10** | `PROD-063`, `FRONT-033`, `FRONT-094`, `PROD-069` | P1 | Orphaned Checksum, Tax & Clinical Notes | `src/utils/whatsappCart.ts` (`[VERIFY: SDL-XXXX]`) is **orphaned** (tests only) while `RequisitionDrawer.tsx:74` builds messages manually; no GST/tax-exemption framing (`PROD-063`); detail modals omit units/reference-range context disclaimer (`FRONT-033`, needs clinical review). | Wire `generateCartChecksum` into `RequisitionDrawer.tsx`, add owner-approved GST/tariff note, and add clinically reviewed note that units & age/sex reference ranges appear on the signed PDF. |

---

## Complete 200-Check Audit Table

| ID | Tier | Check | Status | Evidence / Exact Location | Recommended Fix |
|---|---|---|---|---|---|
| `PROD-001` | `T9` | Passkey and WebAuthn Conditional UI | **N/A** | SMS OTP-only report lookup; no password or WebAuthn/passkey accounts exist. | — |
| `PROD-002` | `T9` | Session-Expiry Grace Without Data Loss | **Fix** | `ReportDownloadModal.tsx:171-243` ignores Worker `expiresInSec: 1800` (`workers/lis-report-proxy.ts:715`) & 15-min `fileToken` TTL (`:52`); 401 on PDF download shows generic error without inline re-auth. | Track `expiresAt` client-side, warn before expiry, and offer inline OTP re-verify + automatic download retry. |
| `PROD-003` | `T9` | Cross-Tab Sign-In and Sign-Out Sync | **Fix** | `ReportDownloadModal.tsx:69-100` stores OTP/`reports` solely in local component state with 0 `BroadcastChannel`/`storage` sync; mounted separately in `App.tsx:124`, `Hero.tsx:229`, `Navbar.tsx:120`. | Centralize modal state in one provider/App root and broadcast lock/clear events via `BroadcastChannel`. |
| `PROD-004` | `T9` | OAuth Account-Linking Collision Safety | **N/A** | No social/SSO OAuth providers; OTP-only lab report lookup. | — |
| `PROD-005` | `T9` | OTP and Magic-Link Ergonomics | **Fix** | `ReportDownloadModal.tsx:323-334` has `autoComplete="one-time-code"`, `inputMode="numeric"`, and 60s countdown (`:83-87`), **but** `maxLength={6}`/`/^\d{4,6}$/` conflicts with `"Enter 4-Digit OTP"` label, and lacks auto-submit. | Align label/regex to exact upstream Flabs OTP length (4 digits) and auto-submit on final digit (strip non-digits on paste). |
| `PROD-006` | `T9` | Dual-Verification on Sensitive Profile Changes | **N/A** | Read-only report lookup; no editable user profile, email, phone, or payout settings. | — |
| `PROD-007` | `T9` | Anonymous-to-Authenticated State Merge | **Fix** | `RequisitionContext.tsx:82` holds selected tests/panels only in ephemeral React `useReducer` memory (0 `localStorage`/`sessionStorage` hits across repo); reload wipes cart. | Persist non-PII test/panel IDs in `sessionStorage` with published-catalog validation on hydrate. |
| `PROD-008` | `T9` | Active-Session Management Transparency | **N/A** | No persistent consumer accounts or multi-device session registry. | — |
| `PROD-009` | `T9` | Recovery-Code and Backup-Factor Usability | **N/A** | No TOTP/passkey/MFA enrollment; lab phone/WhatsApp desk serves as human recovery. | — |
| `PROD-010` | `T9` | Fast Multi-Workspace and Account Switching | **N/A** | Single-tenant consumer patient portal; no workspace/org switcher. | — |
| `PROD-051` | `T9` | Value-First Entry Over Forced Product Tours | **Pass** | Zero blocking tooltip tours; Hero immediately exposes search, featured panels, WhatsApp Rx link, and report lookup. | — |
| `PROD-052` | `T9` | Zero-Risk Sandbox and Sample Data Mode | **N/A** | Public diagnostic catalog requires no sandbox mode; patient reports are live medical records. | — |
| `PROD-053` | `T9` | Truthful Auto-Detecting Setup Checklists | **N/A** | No onboarding setup checklists or profile-completion meters. | — |
| `PROD-054` | `T9` | Cross-Session Onboarding Resume Continuity | **N/A** | No multi-step signup/KYC wizard; single-step OTP lookup only. | — |
| `PROD-055` | `T9` | Intent-Based Workspace Tailoring | **N/A** | Single-purpose public lab portal; no multi-persona workspace tailoring. | — |
| `PROD-056` | `T9` | One-Click Starter Templates | **N/A** | No blank-canvas document authoring; featured clinical panels serve as ready-made bundles. | — |
| `PROD-057` | `T9` | Permission Priming Screens | **N/A** | No browser permission API calls (`Permissions-Policy: camera=(), microphone=(), geolocation=()` in `public/_headers:5`). | — |
| `PROD-058` | `T9` | Restrained Whats-New Discovery | **N/A** | No release banners, changelog popovers, or Whats-New modals. | — |
| `PROD-059` | `T9` | Reversible Data-Import Wizards | **N/A** | No user-facing CSV/JSON bulk data import flows. | — |
| `PROD-060` | `T9` | Time-to-First-Value Instrumentation | **Investigate** | CSP allows `static.cloudflareinsights.com` (`index.html:7`), but 0 custom activation/TTFV events exist in `src/`. | Confirm whether privacy-safe event tracking (catalog→requisition→WhatsApp/Cal.com) is desired. |
| `PROD-011` | `T9` | Clipboard Paste Sanitization for Rich Text | **N/A** | No rich-text/HTML editors; plain `<input>` fields only. | — |
| `PROD-012` | `T9` | Granular Undo and Redo Command Stacks | **N/A** | No canvas/document editor or bulk-editable table requiring custom undo/redo stack. | — |
| `PROD-013` | `T9` | Range Selection and Floating Bulk-Action Bars | **N/A** | No admin tables, inboxes, or multi-row bulk action bars. | — |
| `PROD-014` | `T9` | Column Resize, Pinning and View Persistence | **N/A** | No dense operational/CRM tables with resizable or pinned columns. | — |
| `PROD-015` | `T9` | Spreadsheet-Grade Keyboard Traversal | **N/A** | No inline-editable spreadsheet grids. | — |
| `PROD-016` | `T9` | Smart Popover Positioning for Slash and Mention Menus | **N/A** | No `@mention` or `/slash` caret-anchored pickers. | — |
| `PROD-017` | `T9` | Accessible Drag-and-Drop Reordering | **N/A** | No sortable lists, Kanban boards, or drag-and-drop reordering. | — |
| `PROD-018` | `T9` | Inline Edit and Escape-Hatch Clarity | **N/A** | No click-to-edit inline record fields. | — |
| `PROD-019` | `T9` | Optimistic Auto-Save and Conflict Banners | **N/A** | No background auto-save forms or draft editors. | — |
| `PROD-020` | `T9` | Power-User Command Palette | **N/A** | Single-page patient site (<5 views); Hero/Catalog search handles jump discovery. | — |
| `PROD-021` | `T9` | Resumable Chunked Uploads | **N/A** | No web file upload endpoint; doctor prescriptions are handed off natively via WhatsApp. | — |
| `PROD-022` | `T9` | Client-Side EXIF Orientation and Pre-Compression | **N/A** | No in-browser photo upload/compression pipeline; WhatsApp handles prescription image compression. | — |
| `PROD-023` | `T9` | Drag-and-Drop Zone Clarity and Directory Guardrails | **N/A** | No drag-and-drop file upload zones exist in repo. | — |
| `PROD-024` | `T9` | Background Upload Continuity | **N/A** | No multi-route SPA background upload queues. | — |
| `PROD-025` | `T9` | Corrupt and Password-Protected File Detection | **N/A** | No user file upload parsing (PDF/image); server Worker checks `%PDF-` magic header on outgoing reports (`workers/lis-report-proxy.ts:817`). | — |
| `PROD-026` | `T9` | Streaming CSV and Spreadsheet Pre-Import Preview | **N/A** | No CSV/XLSX bulk import UI. | — |
| `PROD-027` | `T9` | Malware and Content-Disarm Pipeline States | **N/A** | No user-supplied files served to other users. | — |
| `PROD-028` | `T9` | Client-Side Content-Hash Deduplication | **N/A** | No asset library or duplicate-upload deduplication needed. | — |
| `PROD-029` | `T9` | In-Browser Document Viewer Craft | **Fix** | `ReportDownloadModal.tsx:225-264` forces blind PDF blob download or `navigator.share` with no in-browser PDF viewer/zoom/rotation/page-jump. | Consider an opt-in lightweight in-modal preview (blob `<object>`/`<iframe>` with fallback) or clear file-size/page metadata before download. |
| `PROD-030` | `T9` | Per-File Progress, Cancel and Selective Retry | **N/A** | No multi-file web upload queue. | — |
| `PROD-031` | `T9` | Toast Queue Capping and Hover Pause | **Fix** | `App.tsx:128` mounts `<Toaster position="bottom-center" />` (`src/components/ui/sonner.tsx:5-22`) with no `visibleToasts={3}` cap or bottom offset above `MobileBottomDock` (`z-[120]`, `MobileBottomDock.tsx:70`). Only used in `TestDetailModal.tsx:59,62`. | Set `visibleToasts={3}`, `closeButton`, and `offset="92px"` (mobile) so copy-link toasts never hide behind the dock. |
| `PROD-032` | `T9` | Event Deduplication and Digest Batching | **N/A** | No activity feeds, webhook alerts, or bursty notification streams. | — |
| `PROD-033` | `T9` | Cross-Device Read-State Reconciliation | **N/A** | No persistent unread notification bell or cross-device inbox. | — |
| `PROD-034` | `T9` | Notification Deep-Link Context Highlighting | **N/A** | No entity-level in-app notifications or push deep links. | — |
| `PROD-035` | `T9` | Quiet Hours and Channel Preference Granularity | **N/A** | No recurring alert subscriptions or quiet-hours preferences. | — |
| `PROD-036` | `T9` | Inline Micro-Actions Inside Notifications | **N/A** | No actionable inbox notification cards. | — |
| `PROD-037` | `T9` | Notification Audio and Visual Restraint | **Pass** | No audio pings or promo spam. Status pulsing dots (`Hero.tsx:246`, `HomeCollection.tsx:236`, `Contact.tsx:47`) stop under `@media (prefers-reduced-motion: reduce)` (`components.css:626-640`). | — |
| `PROD-038` | `T9` | Clear Mark-Read, Archive and Delete Semantics | **N/A** | Ephemeral toast-only feedback; no persistent notification list. | — |
| `PROD-039` | `T9` | Stale-Alert Auto-Resolution | **Pass** | `ReportDownloadModal.tsx:97,120,168,227,350` clears stale `errorMsg`/`statusMsg` on retry/step change; `HomeCollection.tsx:87-89` resets `calendarError` on reopen. | — |
| `PROD-040` | `T9` | Severity-Mapped Visual and ARIA Semantics | **Pass** | `ReportDownloadModal.tsx:449` uses `role="status"` for OTP/download updates and `:454` uses `role="alert"` for errors; `HomeCollection.tsx:310` uses `role="alert"`; `RequisitionDrawer.tsx:208` uses `role="status" aria-live="polite"`. | — |
| `PROD-041` | `T9` | DST Gap and Ambiguous-Hour Handling | **Pass** | `HomeCollection.tsx:12-25` & `ReportDownloadModal.tsx:35-54` explicitly use IANA `timeZone: 'Asia/Kolkata'` (IST has no DST). | — |
| `PROD-042` | `T9` | Dual Time-Zone Transparency | **Fix** | `HomeCollection.tsx:241-242`, `Footer.tsx:213`, and `site.ts:29` display `07:00 AM–07:00 PM` with no explicit `IST (Asia/Kolkata)` timezone label for out-of-state/NRI family caregivers booking visits. | Append `IST` to operating-hours labels and pass timezone clarity note next to the Cal.com embed. |
| `PROD-043` | `T9` | Lead-Time, Cutoff and Buffer Enforcement | **Investigate** | UI computes IST open window (`HomeCollection.tsx:12-25`), but slot lead-time, cutoff, and travel buffer rules are enforced externally inside Cal.com (`sawariya-lab/30min`). | Verify minimum notice & 07:00–19:00 IST booking windows inside Cal.com settings. |
| `PROD-044` | `T9` | Recurring-Series Edit Scopes | **N/A** | One-off home collection requests only; no recurring appointment series. | — |
| `PROD-045` | `T9` | Universal ICS and Calendar-Link Fidelity | **Investigate** | No native `.ics` generator in repo; calendar invites are delegated to Cal.com. | Run 1 test booking in Cal.com and inspect `.ics` `VTIMEZONE=Asia/Kolkata`, `LOCATION`, and fasting prep notes. |
| `PROD-046` | `T9` | Short-TTL Slot Hold and Concurrency UX | **Investigate** | External Cal.com manages slot concurrency; WhatsApp requisition flow disclaims `"no appointment is booked until confirmed"` (`RequisitionDrawer.tsx:253`). | Confirm Cal.com prevents double-booking across phlebotomist routes. |
| `PROD-047` | `T9` | Locale-Accurate Week Start and Non-Working Framing | **Investigate** | Visual calendar grid is rendered inside external Cal.com iframe (`HomeCollection.tsx:357-362`). | Verify week-start locale and lab holiday blocks on live Cal.com embed. |
| `PROD-048` | `T9` | Natural-Language and Keyboard Date Entry | **N/A** | No native `<input type="date">` or DOB picker fields exist in the repo. | — |
| `PROD-049` | `T9` | Self-Serve Reschedule Token Continuity | **Investigate** | Reschedule/cancel links are handled externally by Cal.com; `HomeCollection.tsx` booking card does not surface the cancellation policy from `terms-patient-rights.ts`. | Add a 1-line link/note on pre-dispatch vs post-dispatch cancellation policy beside the calendar button. |
| `PROD-050` | `T9` | Smart Waitlist and Opening Alerts | **N/A** | Phone/WhatsApp desk coordinates overflow slots directly; no self-serve waitlist. | — |
| `PROD-061` | `T9` | Slider & Usage-Calculator Boundary Safety | **N/A** | No pricing sliders or usage calculators; ₹1,000 progress bar clamps safely via `Math.min(100, ...)` (`RequisitionDrawer.tsx:67`). | — |
| `PROD-062` | `T9` | Billing-Cycle Toggle Honesty | **N/A** | One-time diagnostic test tariffs only; no monthly/annual billing toggle. | — |
| `PROD-063` | `T9` | Regional Currency & Tax Framing | **Fix** | `formatInr` (`src/lib/utils.ts:5`) cleanly formats `en-IN` INR, **but** `RequisitionDrawer.tsx:199-204` gives zero GST/tax-exemption or collection-charge inclusion/exclusion clarity prior to WhatsApp handoff. | Add plain-language note confirming diagnostic pathology GST exemption status and whether home-collection charges are extra (after owner/CA sign-off). |
| `PROD-064` | `T9` | Transparent Mid-Cycle Proration Previews | **N/A** | No recurring subscriptions or mid-cycle proration. | — |
| `PROD-065` | `T9` | Sticky Plan Headers & "Differences Only" Toggle | **N/A** | No multi-tier SaaS plan comparison matrix. | — |
| `PROD-066` | `T9` | Live Seat-Change Cost Previews | **N/A** | No team seat billing; adding/removing tests dynamically recalculates subtotal (`RequisitionDrawer.tsx:14-19`, `MobileBottomDock.tsx:32-34`). | — |
| `PROD-067` | `T9` | Context-Preserving Enterprise Routing | **Pass** | `RequisitionDrawer.tsx:69-77` & `CoverageChecker.tsx:103` pre-fill selected tests, prices, subtotal, and corridor context straight into WhatsApp handoff messages. | — |
| `PROD-068` | `T9` | Grandfathered & Legacy Plan Clarity | **N/A** | No grandfathered/legacy subscriber plans. | — |
| `PROD-069` | `T9` | Shareable Quote & Procurement Export | **Fix** | WhatsApp exports text quote (`RequisitionDrawer.tsx:69-77`), **but** (1) `0` `@media print` rules exist for printable quotes, and (2) `src/utils/whatsappCart.ts` `[VERIFY: SDL-XXXX]` checksum helper is **orphaned** (only imported in `tests/unit/whatsapp-cart.test.ts`). | Wire `generateCartChecksum` into `RequisitionDrawer.tsx` (or delete dead code) and add a minimal clean `@media print` quote view. |
| `PROD-070` | `T9` | Proactive Usage-Cap & Overage Transparency | **N/A** | No metered usage caps/overages; ₹1,000 outstation threshold banner (`RequisitionDrawer.tsx:207-246`) transparently exempts local Charkhi Dadri. | — |
| `PROD-071` | `T9` | Shadow DOM Encapsulation & Intentional Theming | **N/A** | Site consumes third-party embeds; does not ship embeddable widgets to external sites. | — |
| `PROD-072` | `T9` | Zero Global Namespace Pollution | **N/A** | Standalone site; uses isolated Cal.com namespace `'sawariya-booking'` (`site.ts:24`). | — |
| `PROD-073` | `T9` | Origin-Verified postMessage & Auto-Resize | **Fix** | Fallback Cal.com `<iframe>` (`HomeCollection.tsx:348-354`) lacks `referrerPolicy` and `sandbox`, and uses rigid `h-[560px] sm:h-[620px]` inside `overflow-auto` (`:327,356`), risking nested mobile scroll. | Add `referrerPolicy="strict-origin-when-cross-origin"` (and tested `sandbox` flags) on Cal.com iframe; evaluate dynamic resize. |
| `PROD-074` | `T9` | Minimal-KB Async Loader Shim | **Pass** | `HomeCollection.tsx:28,281` defers Cal.com chunk (`cal-embed-W6fBIFnN.js`, 8.4 KB raw) completely until user clicks `"Open appointment calendar"`. | — |
| `PROD-075` | `T9` | Zero-CLS Slot Reservation | **Pass** | Explicit slot heights reserve space before load: Cal.com `h-[560px] sm:h-[620px]` (`HomeCollection.tsx:327`), Maps `h-[320px] sm:h-[400px]` (`Contact.tsx:136`), lazy sections use `SectionSkeleton` (`App.tsx:72-102`). | — |
| `PROD-076` | `T9` | Clean Unmount & SPA Lifecycle Hygiene | **Pass** | `HomeCollection.tsx:80-82,121-125,133` clears timers, disconnects `MutationObserver`, removes iframe `load` listener, and guards async state with `cancelled`. | — |
| `PROD-077` | `T9` | Isolated Error Telemetry | **Pass** | `App.tsx:71-105` isolates every lazy section (`HomeCollection`, `Contact`, `TestCatalog`, `Team`, `Footer`) inside `<SectionErrorBoundary>`. | — |
| `PROD-078` | `T9` | Cross-Frame Focus & Esc Harmony | **Pass** | `HomeCollection.tsx:58-62` auto-collapses inline Cal.com embed when `RequisitionDrawer` opens, avoiding double focus/Esc collision. | — |
| `PROD-079` | `T9` | Host-CSP Compatibility Documentation | **Pass** | `index.html:7` restricts `frame-src`/`script-src` explicitly to Cal.com, Google Maps, and Cloudflare Insights (*note from `00_SUMMARY.md`: promote full CSP from `<meta>` to HTTP header*). | — |
| `PROD-080` | `T9` | Graceful Ad-Blocker & Sandbox Resilience | **Fix** | `HomeCollection.tsx:95-100,129-132` gracefully degrades blocked Cal.com (5s direct iframe → 8s alert + `tel:`), **but** `Contact.tsx:159-170` Google Maps iframe has zero load-timeout/error fallback state. | Add an 8s timeout fallback banner on Maps iframe (keep static address + Google Maps directions link prominent). |
| `PROD-081` | `T9` | Context-Synced Copyable Code Snippets | **N/A** | No public developer docs, SDK guides, or multi-language code snippets. | — |
| `PROD-082` | `T9` | In-Browser Interactive API Explorer | **N/A** | No public API explorer or developer sandbox. | — |
| `PROD-083` | `T9` | Versioned-Docs Canonicalization & Banner Hygiene | **N/A** | No versioned API documentation sets. | — |
| `PROD-084` | `T9` | Error-Code Encyclopedia With Deep Anchors | **N/A** | No public API error-code encyclopedia. | — |
| `PROD-085` | `T9` | Interactive Webhook Payload & Signature Tester | **N/A** | No outbound customer webhooks or signature tester. | — |
| `PROD-086` | `T9` | Unified OpenAPI-to-Docs Single Source of Truth | **N/A** | No public OpenAPI/GraphQL specification portal. | — |
| `PROD-087` | `T9` | Filterable Machine-Readable Changelogs | **N/A** | No public developer SDK changelog or RSS/Atom feed. | — |
| `PROD-088` | `T9` | Intent-Aware Docs Search Ranking | **N/A** | No multi-type developer docs search; Fuse.js catalog search serves patient tests/panels. | — |
| `PROD-089` | `T9` | Copy-as-Markdown & llms-full.txt Parity | **Pass** | Publishes live `/llms.txt` (`45.5 KB` markdown), `/ai.txt` (`3.0 KB`), and `/catalog.json` (`136.6 KB`) linked via `<link rel="alternate">` (`index.html:29-30`). *Note:* Fix `public/_headers` caching (`00_SUMMARY.md`). | — |
| `PROD-090` | `T9` | Section-Anchored Accuracy Feedback | **N/A** | No public API docs subsections requiring doc-bug anchors. | — |
| `PROD-091` | `T9` | Under-100KB Critical-Journey Floor | **Fix** | Critical load exceeds 100 KB floor by >3.5×: HTML (`6.6 KB br`) + CSS (`21.7 KB br`) + JS (`120.5 KB br`) = **`148.8 KB br`**, plus `sawariya-dna-original.svg` **`210.7 KB br`** (`644,754 B` raw) = **`~359.5 KB br`**. `public/_headers` cache bug forces `MISS` on repeat visits. | Fix `public/_headers` `Cache-Control` concatenation immediately, approve a `<20 KB` UI/PWA logo derivative, and unify duplicated `search-fuse` chunks (`16.5 KB` + `26.3 KB`). |
| `PROD-092` | `T9` | Network-Aware Adaptive Loading | **Fix** | 0 hits for `navigator.connection`, `effectiveType`, `saveData`, or `deviceMemory` across repo. | Add lightweight `saveData` / `2g`/`slow-2g` check to disable decorative blur orbs, defer font stylesheet, and keep Maps strictly click-to-load. |
| `PROD-093` | `T9` | Low-RAM (3–4GB Android) Stability Profiling | **Fix** | Heavy GPU layers (`backdrop-filter: blur(24px) saturate(190%)` in `src/index.css:12`, `MobileBottomDock.tsx:79`; `will-change: transform` `:67`; `blur-[100px..140px]` orbs in `Hero.tsx:206-210`, `HomeCollection.tsx:161-165`, `Footer.tsx:57-68`) + memory-only `RequisitionContext` risk jank/cart loss on 3–4 GB Android phones. | Reduce stacked `backdrop-filter` and huge `vw` blur orbs on mobile; persist cart IDs in `sessionStorage` and profile memory in Android Chrome. |
| `PROD-094` | `T9` | System-Font Fast-Path Fallback | **Fix** | `index.html:35-43` loads render-blocking Google Fonts stylesheet (`DM Sans` + `Outfit`, 8 weights) over 2 extra origins; system fallback exists in `base.css:26-32`, **but** loading is still synchronous. | Convert stylesheet to async/non-blocking (`rel="preload"` + `onload`) or self-host subsetted WOFF2 with `font-display: swap`. |
| `PROD-095` | `T9` | High-RTT Handshake Compression | **Fix** | 5–7 external origins across page load/scroll/booking: `fonts.googleapis.com`, `fonts.gstatic.com`, `static.cloudflareinsights.com`, `maps.google.com`/`www.google.com`, `app.cal.com`/`cal.com` (+ `wa.me` on click). Each DNS+TLS+TCP handshake adds 300–800ms on rural Haryana 3G/4G. | Self-host `DM Sans`/`Outfit` subset WOFF2 and make Google Maps click-to-load to trim initial origins from 4+ to 2. |
| `PROD-096` | `T9` | Outdoor Sunlight & High-Glare Contrast | **Investigate** | `tokens.css` uses strong AAA/AA contrast tokens (`17.59:1` ink, `6.08:1` muted, `7.45–12.6:1` badges), **but** 137 sub-12px text classes (`10–11px`) and translucent glass surfaces (`bg-white/60`, `bg-white/10`) need real outdoor sunlight testing. | Run live outdoor/glare visual sweep on 360px Android phone; lift key prices, addresses, and phone numbers to `>=12–14px`. |
| `PROD-097` | `T9` | One-Handed Small-Screen Reachability (360px) | **Pass** | `MobileBottomDock.tsx:68-166` places Reports, Request Visit/Cart, Call, and WhatsApp in the bottom thumb arc with `min-h-11` (`44px`), safe-area insets, and `min-[360px]` spacing. *Follow-up:* Verify visually at `320px/360px`. | — |
| `PROD-098` | `T9` | Offline-Resilient Form Queues | **Fix** | 0 hits for `serviceWorker`, `navigator.onLine`, or `offline`/`online` handlers. Signal drop mid-OTP or mid-requisition loses state with no queued retry banner. | Add lightweight offline status banner (`navigator.onLine`), persist requisition cart locally, and optionally register a tiny NetworkFirst SW caching shell + contact numbers. |
| `PROD-099` | `T9` | Click-to-Load Heavy Embeds (Maps / Video / 3D) | **Fix** | Cal.com (`HomeCollection.tsx:28,281`) IS click-to-load (**Pass**), **but** `Contact.tsx:159-170` auto-initializes Google Maps `<iframe>` on scroll (`loading="lazy"` only). | Replace auto-loaded Maps iframe with a lightweight static placeholder card + `"Load Interactive Map"` button alongside the direct `Open Google Maps` link. |
| `PROD-100` | `T9` | Zero-Web Fallback Escape Hatches | **Pass** | Click-to-call (`tel:+919991941207`, `tel:+917015290782`), pre-filled `wa.me` links, and `<noscript>` fallback (`index.html:298-319`) are surfaced in Hero, ReportDownloadModal, HomeCollection error state, MobileBottomDock, Contact, and Footer. | — |
| `FRONT-001` | `T10` | Hardware & Capability Probing | **N/A** | No WebGPU/WebNN/on-device ML models or AI agents. | — |
| `FRONT-002` | `T10` | Model-Weight Download Transparency | **N/A** | No local model weights downloaded to browser. | — |
| `FRONT-003` | `T10` | Streaming Token & Abort Ergonomics | **N/A** | No streaming LLM/AI chat outputs. | — |
| `FRONT-004` | `T10` | Thermal & Memory Pressure Guardrails | **N/A** | No on-device ML inference workload. | — |
| `FRONT-005` | `T10` | Explicit Local vs. Cloud Privacy Indicators | **N/A** | No AI/LLM prompts or cloud inference APIs. | — |
| `FRONT-006` | `T10` | Structured-Output Fallback Parsing | **N/A** | No LLM structured-output generation/parsing. | — |
| `FRONT-007` | `T10` | Deterministic Citation & Grounding Links | **N/A** | No AI-generated answers requiring inline citations. | — |
| `FRONT-008` | `T10` | Latency-Masking & Progressive Stages | **N/A** | No multi-step AI agent workflows. | — |
| `FRONT-009` | `T10` | Cost & Quota Visibility for AI Features | **N/A** | No metered AI token/run quotas. | — |
| `FRONT-010` | `T10` | Human-in-the-Loop Edit & Undo Controls | **N/A** | No AI autofill/rewrite outputs. | — |
| `FRONT-011` | `T10` | Push-to-Talk vs. Voice-Activity Ergonomics | **N/A** | No microphone/voice input UI. | — |
| `FRONT-012` | `T10` | Real-Time Transcript Correction | **N/A** | No live speech-to-text transcripts. | — |
| `FRONT-013` | `T10` | Graceful Noise, Silence & Accent Fallbacks | **N/A** | No voice input or mic permission usage. | — |
| `FRONT-014` | `T10` | Audio-Focus & Media-Session Integration | **N/A** | No ambient audio playback or MediaSession integration. | — |
| `FRONT-015` | `T10` | Screen-Reader & Voice-Assistant Collision Hygiene | **N/A** | No spoken UI responses or auto-playing sound cues. | — |
| `FRONT-016` | `T10` | Subtlety & Opt-Out on UI Sound Design | **N/A** | No interaction sound effects. | — |
| `FRONT-017` | `T10` | Restrained Tactile Haptics | **N/A** | No `navigator.vibrate` tactile haptics used. | — |
| `FRONT-018` | `T10` | Camera & Barcode/Document Framing Guides | **N/A** | No in-browser camera/barcode scanner; Rx photos hand off to WhatsApp. | — |
| `FRONT-019` | `T10` | Multimodal Input Composition | **N/A** | No multimodal voice+image+text composer. | — |
| `FRONT-020` | `T10` | Hardware-Release Cleanup | **N/A** | No `getUserMedia` / `MediaStreamTrack` hardware access. | — |
| `FRONT-021` | `T10` | Variant-Matrix Stock & Image Sync | **N/A** | Non-checkout diagnostic catalog + WhatsApp handoff; no physical SKU variants/stock matrix. | — |
| `FRONT-022` | `T10` | Unavailable-Option Distinction | **N/A** | No e-commerce variant stock/back-in-stock flows. | — |
| `FRONT-023` | `T10` | Honest Urgency & Scarcity Signals | **N/A** | No countdown scarcity or inventory urgency timers (IST open pill reflects real clock). | — |
| `FRONT-024` | `T10` | Fit, Dosage & Compatibility Calculators | **N/A** | No retail size/dosage/compatibility calculators (vacutainer tube dock is informational). | — |
| `FRONT-025` | `T10` | Bundle, Tiered & Buy-X-Get-Y Clarity | **N/A** | No promo/Buy-X-Get-Y cart discount engine; panels show transparent flat price. | — |
| `FRONT-026` | `T10` | Unified Post-Purchase Tracking Hub | **N/A** | No physical parcel shipping or courier tracking hub. | — |
| `FRONT-027` | `T10` | Self-Serve Returns, Exchanges & Instant Credit | **N/A** | No physical product returns/exchange portal. | — |
| `FRONT-028` | `T10` | Gift, Split-Ship & Tax-Invoice Flows | **N/A** | No gift-packing/split-ship/GSTIN checkout flow. | — |
| `FRONT-029` | `T10` | Verified-Buyer Review Integrity | **N/A** | No customer review submission or rating widgets. | — |
| `FRONT-030` | `T10` | One-Tap Reorder & Consumable Cadence | **N/A** | No logged-in order history or consumable subscription reorder. | — |
| `FRONT-031` | `T10` | Sensitive-Data Privacy Masking | **Fix** | `ReportDownloadModal.tsx:140` reveals full unmasked phone number (`+91 ${clean}`), and `:383-399` displays full `patientName` + test list with zero one-tap hide/mask toggle for shared/public phones. | Mask OTP status number (`+91 ••••••1207`) and add a `Hide / Show details` toggle on unlocked report cards. |
| `FRONT-032` | `T10` | Shared-Kiosk & Idle-Session Auto-Lock | **Fix** | `ReportDownloadModal.tsx:69-100,194-197` leaves unlocked patient reports visible **indefinitely** with zero inactivity timer, countdown warning, or auto-lock purge (Worker returns `expiresInSec: 1800` unused). | Add a 3–5 min idle auto-lock (with 30s warning banner + `Keep open`), clear reports on `visibilitychange`/tab hide, and purge DOM state on expiry. |
| `FRONT-033` | `T10` | Unit, Reference-Range & Context Clarity | **Fix** | `TestDetailModal.tsx:175-212` & `ClinicalPanelDetailModal.tsx:104-133` show specimen/method/TAT/parameter names, **but** omit context notes explaining that measurement units, age/sex reference bands, and analyzer-specific intervals are provided on the pathologist-signed report. | After clinical review (`AGENTS.md`), add a clear note on methodology-specific units & reference ranges on detail modals (do not invent unreviewed numerical ranges). |
| `FRONT-034` | `T10` | Non-Alarmist Critical-Alert Hierarchy | **Pass** | Pre-analytical guidance (`HomeCollection.tsx:440-486`) & pending-report empty state (`ReportDownloadModal.tsx:430-435`) use calm blue/amber containers with clear next steps rather than panic iconography. | — |
| `FRONT-035` | `T10` | Verifiable Document Authenticity | **Investigate** | `privacy-policy.ts:1` mentions QR-code report verification & pathologist sign-off and Worker validates `%PDF-` magic header (`workers/lis-report-proxy.ts:817`), **but** website provides no patient-facing authenticity check guide/note. | Add a concise 2-line note in `ReportDownloadModal` explaining how patients/doctors verify signed PDFs (accession ID/QR/lab desk call). |
| `FRONT-036` | `T10` | Granular Informed-Consent Architecture | **Fix** | **Multiple regulated gaps:** (1) `LegalModal.tsx:81` renders 20KB+ legal docs as raw `<pre>` with no plain-language summary, checkboxes, or downloadable copy; (2) no consent acknowledgment before OTP lookup (`ReportDownloadModal.tsx:284-315`); (3) **contradictions:** `privacy-policy.ts:1` claims `"session cookies ... CSRF"` (site sets 0 cookies), lists `sawariyadiagnosticckd11@gmail.com` vs `info@sawariyadiagnostics.com` (`site.ts:19`), and `terms-patient-rights.ts:1` claims `"Approved for Public Notice"` (`2026-09-21`) while `site.ts:6` enforces `legalReviewStatus: 'owner-review-required'`. | Reconcile legal email/cookie/approval copy with owner + legal counsel, add plain-language DPDP summary cards + download PDF/TXT button in `LegalModal`, and add 1-line consent link under OTP submit. |
| `FRONT-037` | `T10` | Elderly & High-Stress Accessibility Floor | **Fix** | **137 sub-12px text classes** (`text-[10px]`, `text-[10.5px]`, `text-[11px]`) across 25 files (`Hero.tsx`:18, `HomeCollection.tsx`:17, `TestCard.tsx`:14, `RequisitionDrawer.tsx`:11, `TestDetailModal.tsx`:9, `ReportDownloadModal.tsx`:4) plus **`text-[9px]`** (`Team.tsx:45`) hinder readability for elderly/stressed patients. Strengths: `44px` hit targets, `16px` input rule (`components.css:488`), direct phone fallback. | Raise minimum visible patient-facing label size to `12px` (`text-xs`) and body/instructions to `14–16px` on `ReportDownloadModal`, `TestDetailModal`, `HomeCollection`, and `RequisitionDrawer`. |
| `FRONT-038` | `T10` | Immutable Receipt & Audit-Trail Export | **Fix** | Patients can download individual report PDFs (`ReportDownloadModal.tsx:225-244`), **but** no open-format summary/consent-version/requisition export exists; privacy policy routes portability requests to mismatched Gmail `sawariyadiagnosticckd11@gmail.com`. | Align grievance/data-export contact to `info@sawariyadiagnostics.com` and document the verified PDF/structured export request steps inside `LegalModal`. |
| `FRONT-039` | `T10` | Strict Separation of Educational vs. Personalized Guidance | **Pass** | `TestGuidePage.tsx:29,38-45` displays review date + explicit general-info disclaimer; `ReportDownloadModal.tsx:275` separates public site from personal reports; `Team.tsx` stays role-first per `AGENTS.md`. *Note:* `approvedGuideManifest.ts` is currently `[]`. | — |
| `FRONT-040` | `T10` | Zero-Leak Print & Share Sanitization | **Fix** | **Two P0 privacy leaks:** (1) `0` `@media print` rules across entire repo — printing with an open report/drawer prints dark nav chrome, sticky docks, and unredacted screen state; (2) `ReportDownloadModal.tsx:246-256` calls `navigator.share({ files: [file] })` with **zero** warning that sharing via WhatsApp/email creates an unexpiring copy of a sensitive medical PDF. | Add `@media print` rules hiding chrome/modals/report-lookup lists (or clean print-only requisition quote), and show a brief privacy notice before triggering `navigator.share`. |
| `FRONT-041` | `T10` | Deep-Thread Readability & Collapse State | **N/A** | No forums, comments, or nested UGC discussion threads. | — |
| `FRONT-042` | `T10` | Immediate Block, Mute & Restrict Enforcement | **N/A** | No user profiles, social feeds, or block/mute features. | — |
| `FRONT-043` | `T10` | Structured Reporting & Feedback Loops | **N/A** | No user-generated content abuse reporting flows. | — |
| `FRONT-044` | `T10` | Spoiler, Sensitive-Media & Content-Warning Shields | **N/A** | No user-posted media feeds or spoiler masks. | — |
| `FRONT-045` | `T10` | Edit-History Transparency | **N/A** | No public editable posts/comments requiring edit diffs. | — |
| `FRONT-046` | `T10` | Anti-Brigading & Coordinated-Spam Brakes | **N/A** | No public UGC reply threads (OTP endpoint has IP/mobile rate-limiting in Worker `:527-609`). | — |
| `FRONT-047` | `T10` | Safe External Link Unfurling | **N/A** | No user-submitted URL link unfurling. | — |
| `FRONT-048` | `T10` | Clear Verification & Role Badges | **N/A** | No social/community identity or paid-subscriber badges. | — |
| `FRONT-049` | `T10` | User-Controlled Feed Sorting | **N/A** | No algorithmic social feed. | — |
| `FRONT-050` | `T10` | Transparent Moderation & Appeal Flows | **N/A** | No UGC moderation queue or appeal portal. | — |
| `FRONT-051` | `T10` | Guided Listing-Quality Scoring | **N/A** | Single-vendor diagnostic lab; no third-party provider listings. | — |
| `FRONT-052` | `T10` | Transparent Fee-Split Breakdowns | **N/A** | No marketplace commissions, splits, or supplier payouts. | — |
| `FRONT-053` | `T10` | Safe On-Platform Messaging & Guardrails | **N/A** | No on-platform buyer-seller chat. | — |
| `FRONT-054` | `T10` | Escrow & Milestone State Clarity | **N/A** | No marketplace escrow/milestone payment states. | — |
| `FRONT-055` | `T10` | Structured Evidence-Driven Dispute Portals | **N/A** | No two-sided buyer-seller dispute portal. | — |
| `FRONT-056` | `T10` | Double-Blind Review Windows | **N/A** | No double-blind marketplace reviews. | — |
| `FRONT-057` | `T10` | Calendar & Inventory Sync Integrity | **N/A** | Single-lab Cal.com schedule; no multi-vendor iCal aggregation. | — |
| `FRONT-058` | `T10` | Provider Verification & Tier Transparency | **N/A** | No third-party provider verification tiers. | — |
| `FRONT-059` | `T10` | Payout Ledger & Tax-Document Self-Serve | **N/A** | No supplier payout ledger or tax-form portal. | — |
| `FRONT-060` | `T10` | Balanced Supply-Demand Empty-State Recovery | **N/A** | Single-vendor coverage checker already returns nearest corridor/WhatsApp fallback (`CoverageChecker.tsx`). | — |
| `FRONT-061` | `T10` | Smooth Interpolated Remote Cursors | **N/A** | Single-user site; no live collaborative cursors. | — |
| `FRONT-062` | `T10` | Element-Level Selection & Lock Indicators | **N/A** | No simultaneous multi-user editing locks. | — |
| `FRONT-063` | `T10` | One-Click "Follow Presenter" Viewport Sync | **N/A** | No presenter-follow viewport sync. | — |
| `FRONT-064` | `T10` | Per-User Multiplayer Undo Isolation | **N/A** | No multiplayer document undo stacks. | — |
| `FRONT-065` | `T10` | Contextual Anchored Comments & Resolution Threads | **N/A** | No anchored collaborative comment threads. | — |
| `FRONT-066` | `T10` | Offline-Reconnect Merge Visibility | **N/A** | No offline CRDT/OT collaborative merging. | — |
| `FRONT-067` | `T10` | Live Permission Downgrade Handling | **N/A** | No live Editor-to-Viewer role downgrades. | — |
| `FRONT-068` | `T10` | High-Concurrency Spectator Scaling | **N/A** | No multi-user spectator rooms. | — |
| `FRONT-069` | `T10` | Named Version Snapshots & Visual Diffing | **N/A** | No collaborative document version snapshots. | — |
| `FRONT-070` | `T10` | Clean Link-Sharing Access Matrix | **N/A** | No user-authored document link-sharing matrix. | — |
| `FRONT-071` | `T10` | Native Web Crypto API Discipline | **N/A** | No client-side E2E vault; server Worker properly uses Web Crypto `crypto.subtle` HMAC-SHA256 & SHA-256 (`workers/lis-report-proxy.ts:216-307`). | — |
| `FRONT-072` | `T10` | Non-Extractable Key Isolation | **N/A** | No client-side IndexedDB encryption keys. | — |
| `FRONT-073` | `T10` | Actionable Recovery-Kit Generation | **N/A** | No zero-knowledge vault recovery kit. | — |
| `FRONT-074` | `T10` | Honest Zero-Knowledge UX Boundaries | **N/A** | No E2E-encrypted storage product claims. | — |
| `FRONT-075` | `T10` | Clipboard Auto-Clear for Secrets | **N/A** | No secret/API-key/password copy UI (`TestDetailModal` copies only public share URL). | — |
| `FRONT-076` | `T10` | Passphrase Entropy Feedback Without Antiquated Rules | **N/A** | No password creation or passphrase strength meter (SMS OTP only). | — |
| `FRONT-077` | `T10` | Expiring Burn-After-Reading Share Links | **N/A** | No client-encrypted burn-after-reading share links. | — |
| `FRONT-078` | `T10` | Seamless Key-Rotation & Device-Revocation Flows | **N/A** | No encrypted workspace key rotation. | — |
| `FRONT-079` | `T10` | Client-Side Search Indexing Over Encrypted Data | **N/A** | No client-side search over encrypted blobs (Fuse.js searches public catalog). | — |
| `FRONT-080` | `T10` | Verifiable Build & Open-Audit Transparency | **N/A** | No cryptographic vault whitepaper/reproducible binary claim. | — |
| `FRONT-081` | `T10` | 10-Foot Viewing & Spatial D-Pad Navigation | **N/A** | Consumer mobile/desktop website only; no TV wallboard or D-pad interface. | — |
| `FRONT-082` | `T10` | Keyboard-Wedge Barcode & RFID Scanner Support | **N/A** | No keyboard-wedge barcode/RFID scanner UI. | — |
| `FRONT-083` | `T10` | Public Kiosk Session Hygiene | **N/A** | Not a public reception kiosk app (*note:* shared-device report auto-lock is tracked under `FRONT-032`). | — |
| `FRONT-084` | `T10` | QR / NFC Phone-Handoff Continuity | **N/A** | No desktop-to-phone QR/NFC handoff flow. | — |
| `FRONT-085` | `T10` | Thermal Receipt & Label Print Precision | **N/A** | No 58mm/80mm thermal receipt or barcode label printer templates. | — |
| `FRONT-086` | `T10` | Ambient Signage Burn-In & Auto-Recovery | **N/A** | No OLED ambient signage wallboards. | — |
| `FRONT-087` | `T10` | Touch-Kiosk Ergonomics & Oversized Hit Areas | **N/A** | Not a standing touch-kiosk terminal (mobile uses `44px`+ targets). | — |
| `FRONT-088` | `T10` | Live Counter & Queue-Display Synchronization | **N/A** | No waiting-room queue token display. | — |
| `FRONT-089` | `T10` | Offline-First Counter Continuity | **N/A** | No front-desk offline POS/receipt terminal. | — |
| `FRONT-090` | `T10` | Distance-Readable Contrast & Glare Calibration | **N/A** | No lobby signage dashboards viewed at 3–5m. | — |
| `FRONT-091` | `T10` | Cohort-Retention & Repeat-Use Instrumentation | **Investigate** | No cohort-retention instrumentation exists in repo; only Cloudflare Web Analytics allowed in CSP (`index.html:7`). | Decide if privacy-safe Day-7/30 aggregate reporting is needed (without tracking patient health queries). |
| `FRONT-092` | `T10` | Activation-to-Revenue Causal Mapping | **Fix** | 0 conversion-event hooks link catalog search / panel selection / requisition drawer to WhatsApp clicks, Cal.com opens, or OTP report views. | Optional lightweight aggregate counter (no PII/test names) on WhatsApp booking click, Cal.com open, and call CTA. |
| `FRONT-093` | `T10` | Feature-Adoption Decay Audits | **Investigate** | No usage telemetry to detect unused sections; `approvedGuideManifest.ts` is currently `[]`. | Review section usage before investing in additional widgets. |
| `FRONT-094` | `T10` | Support-Ticket-to-UI-Friction Loop | **Fix** | WhatsApp links pre-fill intent copy, **but** `RequisitionDrawer.tsx:74` does not embed `whatsappCart.ts`'s `[VERIFY: SDL-XXXX]` checksum or source section tag. | Wire `generateCartChecksum` (`src/utils/whatsappCart.ts:17`) into `RequisitionDrawer.tsx` to correlate WhatsApp desk bookings cleanly. |
| `FRONT-095` | `T10` | Shadow-Launch & Dark-Traffic Verification | **N/A** | Simple static/Worker lab site (`workers_dev: false`, `preview_urls: false` in `wrangler.jsonc:5-6`); dark-traffic proxy unnecessary. | — |
| `FRONT-096` | `T10` | Honest Pricing & Packaging Experiment Hygiene | **Pass** | Single deterministic published catalog (`catalog.json` / `publishedCatalog.ts`); zero cookie/device price randomization or fake urgency timers (*note:* Thyroid 3-vs-5 param copy parity in `00_SUMMARY.md`). | — |
| `FRONT-097` | `T10` | Branded-Search & Direct-Traffic Lift Correlation | **Investigate** | Full discovery stack present (`robots.txt`, `sitemap.xml`, `llms.txt`, `ai.txt`, `scripts/ping-indexnow.mjs`, Google site verification); external Search Console tracking unverified. | Review Search Console branded-query lift monthly. |
| `FRONT-098` | `T10` | Technical-Debt Interest Tracking | **Fix** | `src/styles/components.css` is **1,210 lines** (`>800` limit); `src/utils/whatsappCart.ts` is orphaned; two `search-fuse-*.js` chunks (`16.5 KB` + `26.3 KB`); `knip` OOM'd on Node `v24.13.1` (`00_SUMMARY.md`). | Split `components.css` by section, wire/remove `whatsappCart.ts`, unify `search-fuse` chunk, and run `knip` on Node 20/22 LTS. |
| `FRONT-099` | `T10` | Bus-Factor & Solo-Operator Resilience | **Investigate** | Strong runbook docs (`AGENTS.md`, `ENGINEERING.md`, `wrangler.jsonc`, `.env.example`, `.github/workflows/quality.yml`), **but** no confirmed external uptime alert on `/api/reports/health`, and `dist-pages/release.json` holds stale SHA `d54cd26` vs audited `68aa59a`. | Wire external uptime alert on `/api/reports/health` and document owner vault recovery checklist. |
| `FRONT-100` | `T10` | The "Zero-Regret" Deletion & Simplicity Review | **Fix** | Empty `approvedGuideManifest.ts` (`[]`) still ships `TestGuidePage` routing (`App.tsx:43-53`), `public/placeholder.svg` & `public/og-image.svg` sit alongside `.png`, orphaned `whatsappCart.ts`, and `644,754 B` SVG in `manifest.webmanifest:13`. | Prune unused assets/orphan helpers or populate guides; drop 630 KB SVG from PWA manifest. |

---

## Read-Only Verification Note
- Repository `C:\Users\Dell\Desktop\python\website-github-sync` was **not modified**.
- Tally verified programmatically: `Pass={tally['Pass']} + Fix={tally['Fix']} + Investigate={tally['Investigate']} + N/A={tally['N/A']} = {sum(tally.values())}`.
