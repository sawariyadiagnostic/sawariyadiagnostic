# Sawariya Diagnostic Lab — DPDP Act 2023 & Rules 2025 Internal SOP & Vendor DPA Checklist

> **Operational Document (Internal Review Template — Not Public Web Copy)**  
> Target Compliance Deadline: Before May 13, 2027 DPDP enforcement milestone.

## 1. 72-Hour Personal Data Breach Response SOP (Section 8(6))

**Trigger Events:** Report linked to a wrong mobile number, unauthorized WhatsApp/SMS PDF transmission, suspected unauthorized OTP portal/LIMS access, or stolen/lost reception device containing unpurged prescription images.

1. **Hour 0–2 — Immediate Containment:**
   - Revoke or disable the affected patient billing link / OTP session / staff device access inside Flabs LIS and Cloudflare KV (`REPORT_STATE`).
   - Delete misdirected WhatsApp messages ("Delete for Everyone" where within window) and document exact accession ID / phone numbers involved.
2. **Hour 2–24 — Assessment & Audit Trail Export:**
   - Export matching 1-year non-PII OTP/download logs (`audit:<YYYY-MM-DD>:*` in Cloudflare Worker logs / `REPORT_STATE`) and Flabs LIS accession logs.
   - Determine affected Data Principals, test sensitivity (e.g., HIV, STI, pregnancy, minor data), and likelihood of harm.
3. **Without Delay — Affected Patient Notification:**
   - Notify affected patient(s) directly in clear plain language describing what happened, likely impact, corrective steps taken, and Grievance Officer contact (`Rupesh Kadian`, `info@sawariyadiagnostics.com`, `+91 83076 33852`).
4. **Within 72 Hours — Regulatory Filing:**
   - Submit formal breach notification to the **Data Protection Board of India (DPBI)** with root-cause summary, affected record count, containment status, and remediation measures.

## 2. Reception Device Hygiene (WhatsApp Prescriptions & Report Assistance)
- Do **not** auto-save patient prescription photos to personal phone galleries/iCloud/Google Photos.
- Use WhatsApp Business on lab-controlled reception hardware with screen lock enabled.
- Purge prescription quote photos once the booking/quote is closed or at most **within 30 days**.
- Direct patients to OTP-verified online report download by default; send WhatsApp PDFs only on explicit request after confirming the registered 10-digit mobile and patient name.

## 3. Data Processing Agreements (DPAs) to Execute (Section 8(2))
- [ ] **Flabs LIS / Report & Billing Provider:** Signed DPA covering patient demographics, specimen metadata, AWS S3 report storage, OTP SMS gateway, and sub-processor limits.
- [ ] **Cloudflare (DNS, Workers, KV, Turnstile, Logpush):** Execute/accept Cloudflare Data Processing Addendum in account dashboard; configure Cloudflare Logpush / R2 long-term log sink if Worker traffic exceeds KV audit capacity.
- [ ] **GitHub (Source Hosting / CI) & Official Email Routing:** Verify administrative access 2FA + DMARC/SPF/DKIM for `info@sawariyadiagnostics.com`.
- [ ] **Reference Laboratories (Outsourced Tests):** Written DPA & specimen confidentiality clauses in B2B referral SLAs.
