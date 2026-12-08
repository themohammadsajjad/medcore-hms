# MedCore HMS — Frontend requirement audit

**Baseline:** Step 40A.4 local regression, 8 December 2026 (feature commit `5501daf`). Scope: assigned frontend only. The original `CHECKLIST.md` is retained. This audit summarizes implementation evidence, not a production or accessibility certification.

## Verified baseline

- 130 Jest tests across 20 suites, 7 Vitest component tests, 73 Playwright Chromium tests: 210 total passed locally.
- Formatting, strict TypeScript, ESLint and Next.js production build passed (26/26 static pages).
- Jest coverage in the configured `lib`, `types`, `services` scope: 90.09% statements, 82.22% branches, 89.45% functions, 92.54% lines. Not full React UI coverage.
- Dashboard first-load JS 406 kB (previously 499 kB). Bundle size is not a measured web-vitals score.
- Step 37 adds nine keyboard/landmark checks, extends the clinical journey to verify actual attached PDF bytes after download, and enforces the four 80% thresholds. Those tests remain in the 210-test suite. Coverage reruns with and without open-handle diagnostics passed without reproducing the earlier worker warning.

## PRD sections 7–10: requirement disposition

| Requirement group | Status | Evidence / limitation |
|---|---|---|
| Authentication and 9 roles | Demo | Login, patient registration, OTP, recovery, optional MFA, logout, session expiry, route permissions. Session storage is not secure server authentication. |
| Tenant scoping / patient ownership | Demo / partial | Domain-level scope tests, role-restricted pages and filtered views. Second-hospital receptionist UI checks passed. Server authorization and comprehensive cross-tenant integration testing remain outstanding. |
| Hospital onboarding, subscription, department, staff, bed and billing configuration | Demo | Administration and extension workspaces; plan changes, staff edits and department allocation. Live verification, subscription collection and complete administrative lifecycle pending. |
| Doctor profiles and availability | Partial | Roster edits and recurring weekly slots; multi-department assignment, department-aware booking and shared doctor slot conflicts verified in the demo. |
| Appointment booking | Demo | All six statuses, emergency override, conflict and elapsed-time checks, follow-up flag. Same-tab state; real concurrent booking locks and scheduled notifications require API. |
| EMR | Demo / partial | Appointment-linked append-only encounters, vitals, BMI, symptoms, ICD-10 entry, treatment, allergies, vaccination fields, family-history notes, attachments. Structured family-history flags implemented; full server data validation pending. |
| Prescriptions | Partial | Multi-item inventory-backed medicine entry, dosage, frequency, form, duration, optional PNG/SVG attachment, print view. Signature preview and browser print overlay implemented; cryptographically signed PDF and direct generated PDF download remain outstanding. |
| Laboratory | Partial | Multi-test order, reception or tech collection, structured result and optional PDF upload, approval and patient visibility. Senior and junior lab permissions and PDF-only reporting implemented and tested in the demo. Step 37 report-download byte comparison passed. |
| Pharmacy | Demo | Batch inventory, reorder/expiry indicators, quarantine, FIFO, duplicate dispensing protection. Real stock transactions, batch locking and authenticated API pending. |
| Billing | Demo / partial | Single visit invoice, integer-paise line totals, finalization/sharing, medicine and consultation amounts, manual other charges, simulated payment failure/success, TPA and reconciliation. Linked approved lab orders, verified room days and draft refresh implemented; live payment confirmation and receipt email pending. |
| Notifications | Demo / partial | Derived recipient-scoped events, local read states and reminder windows. Configurable Socket.IO notification adapter, recipient checks and workflow timestamps implemented in the frontend; live server subscription/authentication, actual delivery and persisted server event/read state pending. |
| Patient portal | Demo / partial | Own bookings, records, prescriptions, approved reports, shared invoices and simulated payment. Actual report attachment download verified in Step 37; backend ownership and signed PDF generation pending. |
| Analytics and search | Demo / partial | Nine role summaries, Recharts trends, scoped search with category filters/pagination, department occupancy, appointment calendar and follow-up list. Thirty-day completed-visit patient growth comparison and follow-up mini-calendar implemented. |
| REST contracts / TanStack Query | Partial | Typed envelope parsing, API error, pagination, credentials/CSRF hooks, Query provider. Live feature queries/mutations, refresh rotation, session revocation and API endpoint integrations pending. |
| Security | Partial | Zod, DOMPurify SVG sanitization, file type/size/header checks, fictional data, demo scope tests. Backend authentication, cookie flags, rate limits, authorization, encryption, scanning and audit logging not certified. |
| Frontend UX and accessibility | Partial | Responsive layouts, labels, empty states, loading chart, reduced motion and 320/360/768px regression. Step 37 keyboard checks passed. Full screen-reader, contrast, form-error, loading/retry and cross-browser review pending. |

## PRD sections 11–13: submission and test status

| Deliverable | Status |
|---|---|
| Monorepo / approved frontend toolchain | Implemented; local Node 20 and pnpm 9 |
| Unit coverage 80%+ / coverage HTML >70% | Passed at Step 40A.4; scoped line coverage 92.54%, all four thresholds above 80% |
| E2E registration, booking, invoice payment | Demo journeys passed |
| E2E download report | Step 37 uploaded attachment download and byte comparison passed |
| Cross-hospital / patient ownership / slot conflict | Domain and selected UI checks present; full integrated backend concurrency/authorization tests pending |
| Refresh-token rotation and payment verification | Requires backend and gateway integration |
| Component testing | Three button and four login-form component tests passed; other forms remain less extensively tested |
| GitHub CI | Existing workflow; latest merged/pushed branch status must be checked before submission |
| Branch protection | Verify repository settings; do not claim until enabled |
| Dockerfile, production Compose, Vercel | Docker smoke and container Vercel baseline verified on main before PR #9; latest release verification pending; backend Compose/AWS handled by backend scope |
| README, architecture diagram, API contract notes | README, editable architecture diagram and API handoff prepared in Step 38; external Swagger pending |
| ER diagram / deployed Swagger | Backend deliverables; coordinate with backend team |
| Technical report 6–10 pages / walkthrough 5–8 minutes | Pending |
| Demo dataset and 9 demo credentials | Implemented using fictional data only; nine role shortcuts plus junior lab and second-hospital receptionist accounts |

## Manual acceptance checks (not yet certified)

- Review landing, login, all role dashboards and all module forms at desktop, tablet and mobile widths. Check overflow, focus visibility, labels, errors, contrast, modal/menu dismissal and reduced motion.
- Navigate by keyboard only, then test using VoiceOver or another screen reader. Verify table headers, form error announcements, status changes, chart text alternatives and logical focus order.
- Verify report upload/download, reject invalid MIME/header/oversize files, inspect sanitized signature behavior, and keep real medical data out of the demo.
- Review the final GitHub diff and CI. Do not publish PRD files, `.env.local`, real data or generated reports in the public repository.

## Remaining integration boundary

Frontend simulation is confined to browser-local fictional data. A public demo is not a clinically deployable system. The full-stack PRD remains the reference; backend-dependent or partial requirements are not removed. Never infer HIPAA compliance from frontend tests.
