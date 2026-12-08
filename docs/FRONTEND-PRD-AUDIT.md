# MedCore HMS — Frontend requirement audit

**Baseline:** Step 37 local regression, 8 December 2026. Scope: assigned frontend only. The original `CHECKLIST.md` is retained. This audit summarizes implementation evidence, not a production or accessibility certification.

## Verified baseline

- 110 Jest tests across 17 suites, 3 Vitest component tests, 65 Playwright Chromium tests: 178 total passed locally.
- Formatting, strict TypeScript, ESLint and Next.js production build passed (26/26 static pages).
- Jest coverage in the configured `lib`, `types`, `services` scope: 92.11% statements, 84.74% branches, 90.55% functions, 94.95% lines. Not full React UI coverage.
- Dashboard first-load JS 396 kB (previously 499 kB). Bundle size is not a measured web-vitals score.
- Step 37 adds nine keyboard/landmark checks, extends the clinical journey to verify actual attached PDF bytes after download, and enforces the four 80% thresholds. All 178 tests passed in the local rerun.

## PRD sections 7–10: requirement disposition

| Requirement group | Status | Evidence / limitation |
|---|---|---|
| Authentication and 9 roles | Demo | Login, patient registration, OTP, recovery, optional MFA, logout, session expiry, route permissions. Session storage is not secure server authentication. |
| Tenant scoping / patient ownership | Demo / partial | Domain-level scope tests, role-restricted pages and filtered views. Server authorization, endpoint matrix and full cross-tenant UI verification remain outstanding. |
| Hospital onboarding, subscription, department, staff, bed and billing configuration | Demo | Administration and extension workspaces; plan changes, staff edits and department allocation. Live verification, subscription collection and complete administrative lifecycle pending. |
| Doctor profiles and availability | Partial | Roster edits and recurring weekly slots; one department per doctor currently. Multi-department assignment remains outstanding. |
| Appointment booking | Demo | All six statuses, emergency override, conflict and elapsed-time checks, follow-up flag. Same-tab state; real concurrent booking locks and scheduled notifications require API. |
| EMR | Demo / partial | Appointment-linked append-only encounters, vitals, BMI, symptoms, ICD-10 entry, treatment, allergies, vaccination fields, family-history notes, attachments. Structured family-history flags and full server data validation pending. |
| Prescriptions | Partial | Multi-item inventory-backed medicine entry, dosage, frequency, form, duration, optional PNG/SVG attachment, print view. Signature preview/overlay, signed PDF and direct generated PDF download remain outstanding. |
| Laboratory | Partial | Multi-test order, reception or tech collection, structured result and optional PDF upload, approval and patient visibility. A distinct senior-tech/manager permission and PDF-only reporting workflow are outstanding. Step 37 report-download byte comparison passed. |
| Pharmacy | Demo | Batch inventory, reorder/expiry indicators, quarantine, FIFO, duplicate dispensing protection. Real stock transactions, batch locking and authenticated API pending. |
| Billing | Demo / partial | Single visit invoice, integer-paise line totals, finalization/sharing, medicine and consultation amounts, manual other charges, simulated payment failure/success, TPA and reconciliation. Service-generated lab/room aggregation, draft lifecycle refinements, live payment confirmation and receipt email pending. |
| Notifications | Demo / partial | Derived recipient-scoped events, local read states and reminder windows. Socket.IO client subscription, server events, email/SMS and persistent event timestamps pending. |
| Patient portal | Demo / partial | Own bookings, records, prescriptions, approved reports, shared invoices and simulated payment. Actual report attachment download verified in Step 37; backend ownership and signed PDF generation pending. |
| Analytics and search | Demo / partial | Nine role summaries, Recharts trends, scoped search with category filters/pagination, department occupancy, appointment calendar and follow-up list. Long-term patient growth metrics and dedicated follow-up mini-calendar need refinement. |
| REST contracts / TanStack Query | Partial | Typed envelope parsing, API error, pagination, credentials/CSRF hooks, Query provider. Live feature queries/mutations, refresh rotation, session revocation and API endpoint integrations pending. |
| Security | Partial | Zod, DOMPurify SVG sanitization, file type/size/header checks, fictional data, demo scope tests. Backend authentication, cookie flags, rate limits, authorization, encryption, scanning and audit logging not certified. |
| Frontend UX and accessibility | Partial | Responsive layouts, labels, empty states, loading chart, reduced motion and 320/360/768px regression. Step 37 keyboard checks passed. Full screen-reader, contrast, form-error, loading/retry and cross-browser review pending. |

## PRD sections 11–13: submission and test status

| Deliverable | Status |
|---|---|
| Monorepo / approved frontend toolchain | Implemented; local Node 20 and pnpm 9 |
| Unit coverage 80%+ / coverage HTML >70% | Passed at Step 36; rerun after changes |
| E2E registration, booking, invoice payment | Demo journeys passed |
| E2E download report | Step 37 uploaded attachment download and byte comparison passed |
| Cross-hospital / patient ownership / slot conflict | Domain and selected UI checks present; full integrated backend concurrency/authorization tests pending |
| Refresh-token rotation and payment verification | Requires backend and gateway integration |
| Component testing | Three button component tests; broader form component coverage outstanding |
| GitHub CI | Existing workflow; latest merged/pushed branch status must be checked before submission |
| Branch protection | Verify repository settings; do not claim until enabled |
| Dockerfile, production Compose, Vercel | Pending; backend Compose/AWS handled by backend scope |
| README, architecture diagram, API contract notes | README, editable architecture diagram and API handoff prepared in Step 38; external Swagger pending |
| ER diagram / deployed Swagger | Backend deliverables; coordinate with backend team |
| Technical report 6–10 pages / walkthrough 5–8 minutes | Pending |
| Demo dataset and 9 demo credentials | Implemented using fictional data only |

## Manual acceptance checks (not yet certified)

- Review landing, login, all role dashboards and all module forms at desktop, tablet and mobile widths. Check overflow, focus visibility, labels, errors, contrast, modal/menu dismissal and reduced motion.
- Navigate by keyboard only, then test using VoiceOver or another screen reader. Verify table headers, form error announcements, status changes, chart text alternatives and logical focus order.
- Verify report upload/download, reject invalid MIME/header/oversize files, inspect sanitized signature behavior, and keep real medical data out of the demo.
- Review the final GitHub diff and CI. Do not publish PRD files, `.env.local`, real data or generated reports in the public repository.

## Remaining integration boundary

Frontend simulation is confined to browser-local fictional data. A public demo is not a clinically deployable system. The full-stack PRD remains the reference; backend-dependent or partial requirements are not removed. Never infer HIPAA compliance from frontend tests.
