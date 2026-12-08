# MedCore HMS - Frontend Requirements Tracker

Reference: MedCore HMS PRD v1.0
Scope: Frontend only
Target: 5 development days + 1 contingency day

Mark requirements complete only after implementation
and verification. Backend-dependent features must
be clearly identified as demo or integration-ready.

## 01. Project Foundation

- [x] Node.js 20
- [x] pnpm 9
- [x] Git 2.40+
- [x] Next.js 15 App Router
- [x] React 19
- [x] Strict TypeScript
- [x] Tailwind CSS
- [x] Shadcn UI initialization
- [x] Framer Motion installation
- [x] React Hook Form installation
- [x] Zod installation
- [x] TanStack Query installation
- [x] Zustand installation
- [x] Recharts installation
- [x] DOMPurify installation
- [x] Socket.IO client installation
- [x] Sentry package installation
- [x] ESLint verification
- [x] Prettier installation
- [x] Jest configuration
- [x] Vitest configuration
- [x] Testing Library configuration
- [x] Playwright configuration
- [x] pnpm workspace setup
- [x] Initial frontend smoke test
- [ ] Verify complete PRD folder structure
- [x] Shared TypeScript API contracts
- [x] Environment variable configuration
- [x] GitHub repository and automated CI
- [ ] Branch protection configuration
- [ ] Complete deployment configuration
- [x] TanStack Query provider
- [x] Zustand domain stores
- [x] Sentry privacy-safe configuration

## 02. Original Design and Landing Page

- [x] Original MedCore branding and logo
- [x] Crimson editorial colour palette and typography
- [x] Reusable landing page components
- [x] Responsive navigation and footer
- [x] Continuous three-beat ECG hero animation
- [x] ECG pause and resume controls
- [x] Scroll-linked visual effects
- [x] Cinematic blood-cell artwork
- [x] DNA-inspired module explorer
- [x] All eight interactive module previews
- [x] Patient care journey timeline
- [x] All nine role-specific workspace previews
- [x] Role-specific responsibilities and benefits
- [x] Public dashboard preview navigation
- [x] Reduced-motion support
- [x] Final desktop design approval
- [ ] Complete mobile and tablet visual audit
- [ ] Final accessibility and performance audit
- [x] Protected dashboard access (frontend/demo checkpoint; see audit)

Design revision: The original hospital illustration was
replaced by the approved animated ECG hero.

## 03. Authentication and Permissions

- [x] Login (demo frontend)
- [x] Registration (demo frontend)
- [x] Six-digit email OTP verification (demo frontend)
- [x] Phone OTP verification (demo frontend)
- [x] Forgot password (demo frontend)
- [x] Reset password (demo frontend)
- [x] MFA interface (demo frontend)
- [x] Logout (demo frontend)
- [x] Current user profile (read-only demo)
- [ ] Access and refresh token integration
- [x] Session expiry handling (demo frontend)
- [x] Permission matrix (frontend foundation)
- [x] Role-aware navigation
- [x] Protected routes (demo frontend)
- [x] Unauthorized access page (demo frontend)
- [x] Tenant-scoped demo data (frontend/demo checkpoint; see audit)
- [x] Patient ownership restrictions (frontend/demo checkpoint; see audit)
- [ ] Validation and error states

### Authentication checkpoint — Step 10A

- [x] Nine fictional demo accounts
- [x] Nine dashboard entry routes
- [x] Session persistence and expiry
- [x] Invalid credentials rejection
- [x] Cross-role UI access restrictions
- [x] Logout and session removal
- [x] Workspace preview to login navigation
- [x] 14 authentication E2E tests
- [x] 46/46 regression tests passed
- [x] Patient journey repeated test passed 5/5
- [ ] Login visual and accessibility audit

Frontend demo authentication only.
Production authentication and authorization require backend enforcement.

### Step 10A — Final verification

- [x] Nine fictional demo accounts
- [x] Nine dashboard entry routes
- [x] Login form validation
- [x] Session persistence and expiry
- [x] Cross-role UI access restrictions
- [x] Logout and session removal
- [x] Direct navbar login access
- [x] Desktop and mobile login navigation
- [x] 320px mobile overflow correction
- [x] 46/46 regression tests passed
- [x] Mobile repeated tests passed 6/6
- [x] Patient journey repeated tests passed 5/5
- [ ] Complete visual and accessibility audit

Production authentication and authorization
require backend enforcement.

### Step 10B.1 — Registration verification

- [x] Patient-only registration
- [x] Email and phone verification workflow
- [x] Duplicate email rejection
- [x] OTP expiry and attempt-limit unit tests
- [x] Registered patient login
- [x] Registered patient session persistence
- [x] Cross-role access denial
- [x] 53/53 automated tests passed locally
- [ ] OTP resend browser verification
- [ ] Production email and SMS integration

### Step 10B.2 — Recovery and MFA verification

- [x] Registered patient password recovery
- [x] Six-digit recovery OTP
- [x] Recovery code validation
- [x] Password reset and confirmation
- [x] Old password rejection after reset
- [x] Optional demo MFA verification
- [x] MFA cancellation
- [x] Recovery form hydration guard
- [x] Recovery tests passed 3/3
- [x] Repeated recovery tests passed 5/5
- [x] Complete regression suite passed 56/56
- [ ] Production authentication API integration
- [ ] Complete authentication accessibility audit
- [ ] Shared JavaScript bundle optimization

### Step 10C — Dashboard framework verification

- [x] Shared responsive dashboard framework
- [x] Nine role-specific navigation menus
- [x] Collapsible sidebar interaction
- [x] Active module highlighting
- [x] Dashboard header and breadcrumbs
- [x] Current user profile interface
- [x] Notification center interface
- [x] Frontend permission matrix
- [x] Hospital scope utility
- [x] Patient ownership utility
- [x] Login readiness guard
- [x] 66/66 local automated tests passed
- [x] Desktop expanded dashboard visual review
- [ ] Collapsed sidebar visual review
- [ ] Mobile dashboard visual review
- [ ] Complete accessibility audit
- [ ] Backend-enforced authorization
- [ ] Functional clinical module integration

## 04. Role Dashboards and Administration

- [x] Super Admin dashboard (frontend/demo checkpoint; see audit)
- [x] Hospital Admin dashboard (frontend/demo checkpoint; see audit)
- [x] Doctor dashboard (frontend/demo checkpoint; see audit)
- [x] Nurse dashboard (frontend/demo checkpoint; see audit)
- [x] Receptionist dashboard (frontend/demo checkpoint; see audit)
- [x] Lab Technician dashboard (frontend/demo checkpoint; see audit)
- [x] Pharmacist dashboard (frontend/demo checkpoint; see audit)
- [x] Accountant dashboard (frontend/demo checkpoint; see audit)
- [x] Patient dashboard (frontend/demo checkpoint; see audit)
- [x] Hospital onboarding and verification (frontend/demo checkpoint; see audit)
- [x] Hospital subscription interface (frontend/demo checkpoint; see audit)
- [x] Department management (frontend/demo checkpoint; see audit)
- [x] Staff management (frontend/demo checkpoint; see audit)
- [ ] Doctor profile management
- [x] Patient registration and directory (frontend/demo checkpoint; see audit)
- [x] Room, ward and bed management (frontend/demo checkpoint; see audit)
- [x] Hospital billing configuration (frontend/demo checkpoint; see audit)
- [x] Audit activity interface (frontend/demo checkpoint; see audit)

## 05. Appointments

- [x] Weekly doctor availability calendar (frontend/demo checkpoint; see audit)
- [x] Configurable appointment slots (frontend/demo checkpoint; see audit)
- [x] Doctor and department selection (frontend/demo checkpoint; see audit)
- [x] Patient and receptionist booking (frontend/demo checkpoint; see audit)
- [x] Appointment conflict checks (frontend/demo checkpoint; see audit)
- [x] Patient overlapping appointment checks (frontend/demo checkpoint; see audit)
- [x] PENDING status (frontend/demo checkpoint; see audit)
- [x] CONFIRMED status (frontend/demo checkpoint; see audit)
- [x] IN_PROGRESS status (frontend/demo checkpoint; see audit)
- [x] COMPLETED status (frontend/demo checkpoint; see audit)
- [x] CANCELLED status (frontend/demo checkpoint; see audit)
- [x] NO_SHOW status (frontend/demo checkpoint; see audit)
- [x] Emergency booking (frontend/demo checkpoint; see audit)
- [x] SLOT_UNAVAILABLE error handling (frontend/demo checkpoint; see audit)
- [ ] 24-hour and 1-hour reminder integration
- [ ] Appointment history and follow-ups

## 06. Electronic Medical Records

- [x] Encounter creation (frontend/demo checkpoint; see audit)
- [x] Blood pressure (frontend/demo checkpoint; see audit)
- [x] Pulse (frontend/demo checkpoint; see audit)
- [x] Temperature (frontend/demo checkpoint; see audit)
- [x] SpO2 (frontend/demo checkpoint; see audit)
- [x] Height and weight (frontend/demo checkpoint; see audit)
- [x] BMI calculation utility and unit tests
- [x] BMI integration with EMR form (frontend/demo checkpoint; see audit)
- [x] Chief complaint and symptoms (frontend/demo checkpoint; see audit)
- [x] Differential and confirmed diagnosis (frontend/demo checkpoint; see audit)
- [x] ICD-10 code interface (frontend/demo checkpoint; see audit)
- [x] Treatment plan (frontend/demo checkpoint; see audit)
- [x] Allergies and adverse reactions (frontend/demo checkpoint; see audit)
- [x] Medication history (frontend/demo checkpoint; see audit)
- [x] Vaccination history and next due date (frontend/demo checkpoint; see audit)
- [x] Vaccine batch number (frontend/demo checkpoint; see audit)
- [x] Family medical history (frontend/demo checkpoint; see audit)
- [x] Document and image attachments (frontend/demo checkpoint; see audit)
- [x] Maximum 20 MB per attachment (frontend/demo checkpoint; see audit)
- [x] Append-only clinical notes (frontend/demo checkpoint; see audit)
- [x] Nurse vitals and medication notes (frontend/demo checkpoint; see audit)
- [x] Medical history viewer (frontend/demo checkpoint; see audit)

## 07. Prescriptions

- [x] Prescription linked to medical record (frontend/demo checkpoint; see audit)
- [x] Medicine inventory search (frontend/demo checkpoint; see audit)
- [x] Multiple medicine items (frontend/demo checkpoint; see audit)
- [x] Tablet, capsule, syrup, injection, topical (frontend/demo checkpoint; see audit)
- [x] Dosage and duration (frontend/demo checkpoint; see audit)
- [x] OD, BD, TDS, QID and SOS frequency (frontend/demo checkpoint; see audit)
- [x] Special instructions (frontend/demo checkpoint; see audit)
- [ ] Doctor signature preview
- [x] Hospital letterhead (frontend/demo checkpoint; see audit)
- [x] Prescription printing (frontend/demo checkpoint; see audit)
- [ ] PDF preview and download
- [x] Pharmacy fulfilment workflow (frontend/demo checkpoint; see audit)

## 08. Laboratory

- [x] Lab and radiology order interface (frontend/demo checkpoint; see audit)
- [x] Multiple tests per order (frontend/demo checkpoint; see audit)
- [x] Lab order queue (frontend/demo checkpoint; see audit)
- [x] Sample collection (frontend/demo checkpoint; see audit)
- [x] SAMPLE_COLLECTED status (frontend/demo checkpoint; see audit)
- [x] Structured result entry (frontend/demo checkpoint; see audit)
- [x] PDF report upload (frontend/demo checkpoint; see audit)
- [ ] Authorized report approval
- [x] Reference ranges (frontend/demo checkpoint; see audit)
- [x] Abnormal value highlighting (frontend/demo checkpoint; see audit)
- [x] Approved report visibility (frontend/demo checkpoint; see audit)
- [x] Report downloads
- [x] Lab approval notifications (frontend/demo checkpoint; see audit)

## 09. Pharmacy

- [x] Medicine inventory (frontend/demo checkpoint; see audit)
- [x] Medicine search (frontend/demo checkpoint; see audit)
- [x] Batch number (frontend/demo checkpoint; see audit)
- [x] Manufacturing and expiry dates (frontend/demo checkpoint; see audit)
- [x] Stock quantity (frontend/demo checkpoint; see audit)
- [x] Unit cost and MRP (frontend/demo checkpoint; see audit)
- [x] Configurable reorder levels (frontend/demo checkpoint; see audit)
- [x] Low-stock alerts (frontend/demo checkpoint; see audit)
- [x] Expiring within 30 days alerts (frontend/demo checkpoint; see audit)
- [x] Expired stock quarantine (frontend/demo checkpoint; see audit)
- [x] FIFO dispensing (frontend/demo checkpoint; see audit)
- [x] Expired medicine dispensing prevention (frontend/demo checkpoint; see audit)
- [x] Prescription verification (frontend/demo checkpoint; see audit)
- [x] Stock updates after demo dispensing (frontend/demo checkpoint; see audit)

## 10. Billing and Payments

- [x] One invoice per visit (frontend/demo checkpoint; see audit)
- [x] Consultation charges (frontend/demo checkpoint; see audit)
- [x] Laboratory charges (frontend/demo checkpoint; see audit)
- [x] Medicine charges (frontend/demo checkpoint; see audit)
- [x] Room charges (frontend/demo checkpoint; see audit)
- [x] Draft invoices (frontend/demo checkpoint; see audit)
- [x] Invoice line items (frontend/demo checkpoint; see audit)
- [x] Accurate total calculation (frontend/demo checkpoint; see audit)
- [x] Invoice finalization (frontend/demo checkpoint; see audit)
- [x] Invoice sharing (frontend/demo checkpoint; see audit)
- [x] Stripe card payment interface (frontend/demo checkpoint; see audit)
- [x] Razorpay UPI and netbanking interface (frontend/demo checkpoint; see audit)
- [x] Cash payment workflow (frontend/demo checkpoint; see audit)
- [x] Payment processing and failure states (frontend/demo checkpoint; see audit)
- [ ] Verified payment response handling
- [ ] Receipt preview and download
- [x] Insurance and TPA workflow (frontend/demo checkpoint; see audit)
- [ ] Financial reports
- [x] Payment reconciliation (frontend/demo checkpoint; see audit)

## 11. Notifications and Patient Portal

- [x] Notification centre (frontend/demo checkpoint; see audit)
- [x] Read and unread indicators (frontend/demo checkpoint; see audit)
- [x] Appointment confirmation events (frontend/demo checkpoint; see audit)
- [x] Appointment reminder events (frontend/demo checkpoint; see audit)
- [x] Lab report approval events (frontend/demo checkpoint; see audit)
- [x] Prescription ready events (frontend/demo checkpoint; see audit)
- [x] Invoice generated events (frontend/demo checkpoint; see audit)
- [x] Payment received events (frontend/demo checkpoint; see audit)
- [x] Staff-only low-stock events (frontend/demo checkpoint; see audit)
- [x] Emergency appointment events (frontend/demo checkpoint; see audit)
- [ ] Socket.IO integration layer
- [x] Patient appointment booking and tracking (frontend/demo checkpoint; see audit)
- [x] Patient medical records (frontend/demo checkpoint; see audit)
- [x] Patient prescriptions (frontend/demo checkpoint; see audit)
- [x] Patient report downloads
- [x] Patient invoice and payment management (frontend/demo checkpoint; see audit)

## 12. Analytics and Global Search

- [x] Doctor appointment timeline (frontend/demo checkpoint; see audit)
- [x] Time sorting and status colours (frontend/demo checkpoint; see audit)
- [x] Quick patient lookup (frontend/demo checkpoint; see audit)
- [x] Pending lab approval widget (frontend/demo checkpoint; see audit)
- [ ] Monthly follow-up calendar
- [x] Recent prescriptions (frontend/demo checkpoint; see audit)
- [x] Total patients today KPI (frontend/demo checkpoint; see audit)
- [x] Revenue today KPI (frontend/demo checkpoint; see audit)
- [x] Occupied beds KPI (frontend/demo checkpoint; see audit)
- [x] Active doctors KPI (frontend/demo checkpoint; see audit)
- [x] Seven-day appointment volume chart (frontend/demo checkpoint; see audit)
- [x] Department occupancy heat map (frontend/demo checkpoint; see audit)
- [x] Low-stock dashboard panel (frontend/demo checkpoint; see audit)
- [x] Recent activity log (frontend/demo checkpoint; see audit)
- [x] Revenue analytics (frontend/demo checkpoint; see audit)
- [ ] Patient growth analytics
- [x] Global patient, doctor and medicine search (frontend/demo checkpoint; see audit)
- [x] Search filters and pagination (frontend/demo checkpoint; see audit)
- [x] Debounced search (frontend/demo checkpoint; see audit)
- [x] Recharts client components (frontend/demo checkpoint; see audit)

## 13. Frontend Security and Quality

- [x] Typed REST API service layer (frontend/demo checkpoint; see audit)
- [x] Success, error and pagination envelopes (frontend/demo checkpoint; see audit)
- [ ] TanStack Query caching and mutations
- [ ] Correct server/client component boundaries
- [x] Cookie-aware API requests (frontend/demo checkpoint; see audit)
- [x] CSRF integration readiness (frontend/demo checkpoint; see audit)
- [x] DOMPurify HTML sanitization (frontend/demo checkpoint; see audit)
- [x] Zod form validation (frontend/demo checkpoint; see audit)
- [x] File extension, MIME and size checks (frontend/demo checkpoint; see audit)
- [ ] No secrets, passwords or OTPs in logs
- [x] No real patient data in demos (frontend/demo checkpoint; see audit)
- [ ] Loading skeletons
- [x] Empty states (frontend/demo checkpoint; see audit)
- [ ] Error recovery and retry
- [ ] Accessible keyboard navigation
- [ ] Screen reader labels
- [ ] Visible focus and colour contrast
- [ ] Desktop, tablet and mobile verification
- [x] Performance verification (frontend/demo checkpoint; see audit)

## 14. Testing

- [x] Initial TypeScript type-check
- [x] Initial ESLint check
- [x] Five BMI unit tests
- [x] Three button component tests
- [x] One homepage E2E smoke test
- [x] Registration E2E journey (frontend/demo checkpoint; see audit)
- [x] Appointment booking E2E journey (frontend/demo checkpoint; see audit)
- [x] Invoice payment demo E2E journey (frontend/demo checkpoint; see audit)
- [x] Report download E2E journey
- [ ] Cross-hospital UI access test
- [ ] Patient ownership UI access test
- [ ] Appointment conflict UI test
- [ ] Refresh failure handling test
- [x] Expired medicine dispensing test (frontend/demo checkpoint; see audit)
- [x] Invoice calculation test (frontend/demo checkpoint; see audit)
- [x] All nine roles tested (frontend/demo checkpoint; see audit)
- [x] Unit coverage target of at least 80% (frontend/demo checkpoint; see audit)
- [ ] CI lint, type-check, test and build
- [x] Final regression testing

## 15. Deployment and Submission

- [x] Two fictional hospitals (frontend/demo checkpoint; see audit)
- [x] Eight fictional doctors (frontend/demo checkpoint; see audit)
- [x] Thirty fictional patients (frontend/demo checkpoint; see audit)
- [x] Two weeks of appointment history (frontend/demo checkpoint; see audit)
- [x] Demo credentials for all nine roles (frontend/demo checkpoint; see audit)
- [ ] Frontend Dockerfile
- [x] GitHub Actions workflow (frontend/demo checkpoint; see audit)
- [ ] Protected main branch
- [ ] Initial Vercel deployment
- [ ] Final Vercel deployment
- [x] README with setup instructions
- [x] Architecture diagram
- [x] API integration documentation
- [x] Backend dependency documentation
- [x] Jest HTML coverage report above 70% (frontend/demo checkpoint; see audit)
- [ ] Technical project report (6-10 pages)
- [ ] Video walkthrough (5-8 minutes)
- [ ] Final PRD requirement audit

## Backend Dependencies - Not Our Assigned Scope

- Database schema, Prisma migrations and ER diagram
- PostgreSQL and Redis infrastructure
- NestJS REST API implementation and Swagger
- Server-side JWT, OTP and RBAC enforcement
- Secure token rotation and session revocation
- Actual multi-tenant security enforcement
- Concurrent booking database locks
- Cloud file storage and malware scanning
- Signed medical PDF generation
- Payment webhook signature verification
- Resend email and Twilio SMS delivery
- Socket.IO server and background jobs
- Backend encryption, audit logging and rate limits
- AWS backend deployment and database integration

These dependencies must not be reported as completed
production features based on frontend simulations.

## Excluded by PRD

- Video consultation
- DICOM rendering
- AI-assisted diagnostics and ML predictions
- Native mobile applications
- HL7 / FHIR connectors

## Step 35B — Verified local checkpoint (8 December 2026)

- [x] Step 11–14: seeded data and administration checkpoint (80 regression tests).
- [x] Step 15–18: availability and booking checkpoint (90 regression tests).
- [x] Step 19–22: clinical records, prescriptions and lab checkpoint (99 regression tests).
- [x] Step 23–26: inventory, dispensing and simulated billing checkpoint (109 regression tests).
- [x] Step 27–30: operational dashboards, search and derived notifications (117 regression tests).
- [x] Step 31–34: file validation, emergency slots, responsive regression and lazy-loaded charts (124 regression tests).
- [x] Step 35B: 104 Jest, 3 Vitest and 54 Playwright tests passed locally (161 total).
- [x] Jest configured scope (lib/types/services): 91.62% statements, 83.58% branches, 89.69% functions, 94.67% lines.
- [x] Dashboard first-load JS reduced from 499 kB to 394 kB in local Next.js build.
- [x] Step 36: verified local checkpoint — 169 tests passed; 92.11% statements, 84.74% branches, 90.55% functions, 94.95% lines.
- [ ] Complete UI accessibility and visual audit, signature preview, multi-department doctor assignments, separate senior-lab approval permissions, PDF export/preview, full endpoint integration, final documentation and deployment.

These checkpoints refer to browser-local fictional data. Existing unchecked requirement rows are retained for a requirement-level audit; no backend authorization, live notification delivery, signed medical document, or verified payment is implied.

## Step 37 — Audit and accessibility gate

- [x] Step 36 full local regression: 110 Jest + 3 Vitest + 56 Playwright = 169.
- [ ] Step 37 regression (including keyboard and actual PDF download tests).
- [ ] Manual visual contrast, assistive technology and full browser matrix review.
- [ ] Remaining partial and integration requirements in docs/FRONTEND-PRD-AUDIT.md.

Checked demo rows do not certify production functionality, full UI coverage or backend compliance. Coverage is for the original Jest lib/types/services scope.

## Step 37–38 verified checkpoint

- [x] 178 local automated tests passed (110 Jest, 3 Vitest, 65 Playwright).
- [x] Nine keyboard/landmark regression checks and actual uploaded PDF download byte comparison passed.
- [x] Configured Jest coverage: 92.11% statements, 84.74% branches, 90.55% functions, 94.95% lines.
- [x] README, editable architecture diagram and preliminary API permission matrix prepared.
- [ ] Final hosted deployment, GitHub CI and branch protection verification.
- [ ] Full manual accessibility review and remaining partial PRD requirements.
- [ ] Technical report and actual recorded walkthrough.

Documentation does not certify production integration or complete PRD compliance.

### Step 39 — Release infrastructure (verification pending)

- [ ] Build frontend Node 20 compatibility Docker image and smoke-test it
- [ ] Verify frontend-only Docker Compose startup and health
- [ ] Verify latest CI coverage and Docker jobs
- [ ] Verify required main branch protection and merge reviewed PR
- [ ] Confirm approved Vercel runtime or container route and verify live demo URL

Node 20 is end-of-life; ordinary Vercel Node 20 deployments are disabled. No runtime upgrade or production-readiness claim is implied. The remaining frontend gaps and backend dependencies in the preceding audit still apply.

## Step 40A.4 verified checkpoint — 8 December 2026

- [x] 210/210 local automated tests (130 Jest, 7 Vitest, 73 Chromium)
- [x] All four scoped coverage thresholds above 80%
- [x] Structured family history, signature preview/print overlay, PDF-only lab reports
- [x] Multi-department doctor assignment and senior/junior lab approval (demo)
- [x] Linked lab/room billing, draft refresh, patient visit growth and follow-up calendar (demo)
- [x] Notification adapter readiness, API error handling and second-hospital UI tests
- [x] Docker and hosted production baseline on main before PR #9
- [ ] Final PR #9 remote CI and redeployment
- [ ] Firefox/WebKit verification and manual accessibility audit
- [ ] Direct generated PDF download; signed PDF and live integrations need backend contract
- [ ] Verify branch protection and live acceptance
- [ ] Technical report and recorded walkthrough
