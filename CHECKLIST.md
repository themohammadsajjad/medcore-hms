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
- [ ] Protected dashboard access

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
- [ ] Tenant-scoped demo data
- [ ] Patient ownership restrictions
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

- [ ] Super Admin dashboard
- [ ] Hospital Admin dashboard
- [ ] Doctor dashboard
- [ ] Nurse dashboard
- [ ] Receptionist dashboard
- [ ] Lab Technician dashboard
- [ ] Pharmacist dashboard
- [ ] Accountant dashboard
- [ ] Patient dashboard
- [ ] Hospital onboarding and verification
- [ ] Hospital subscription interface
- [ ] Department management
- [ ] Staff management
- [ ] Doctor profile management
- [ ] Patient registration and directory
- [ ] Room, ward and bed management
- [ ] Hospital billing configuration
- [ ] Audit activity interface

## 05. Appointments

- [ ] Weekly doctor availability calendar
- [ ] Configurable appointment slots
- [ ] Doctor and department selection
- [ ] Patient and receptionist booking
- [ ] Appointment conflict checks
- [ ] Patient overlapping appointment checks
- [ ] PENDING status
- [ ] CONFIRMED status
- [ ] IN_PROGRESS status
- [ ] COMPLETED status
- [ ] CANCELLED status
- [ ] NO_SHOW status
- [ ] Emergency booking
- [ ] SLOT_UNAVAILABLE error handling
- [ ] 24-hour and 1-hour reminder integration
- [ ] Appointment history and follow-ups

## 06. Electronic Medical Records

- [ ] Encounter creation
- [ ] Blood pressure
- [ ] Pulse
- [ ] Temperature
- [ ] SpO2
- [ ] Height and weight
- [x] BMI calculation utility and unit tests
- [ ] BMI integration with EMR form
- [ ] Chief complaint and symptoms
- [ ] Differential and confirmed diagnosis
- [ ] ICD-10 code interface
- [ ] Treatment plan
- [ ] Allergies and adverse reactions
- [ ] Medication history
- [ ] Vaccination history and next due date
- [ ] Vaccine batch number
- [ ] Family medical history
- [ ] Document and image attachments
- [ ] Maximum 20 MB per attachment
- [ ] Append-only clinical notes
- [ ] Nurse vitals and medication notes
- [ ] Medical history viewer

## 07. Prescriptions

- [ ] Prescription linked to medical record
- [ ] Medicine inventory search
- [ ] Multiple medicine items
- [ ] Tablet, capsule, syrup, injection, topical
- [ ] Dosage and duration
- [ ] OD, BD, TDS, QID and SOS frequency
- [ ] Special instructions
- [ ] Doctor signature preview
- [ ] Hospital letterhead
- [ ] Prescription printing
- [ ] PDF preview and download
- [ ] Pharmacy fulfilment workflow

## 08. Laboratory

- [ ] Lab and radiology order interface
- [ ] Multiple tests per order
- [ ] Lab order queue
- [ ] Sample collection
- [ ] SAMPLE_COLLECTED status
- [ ] Structured result entry
- [ ] PDF report upload
- [ ] Authorized report approval
- [ ] Reference ranges
- [ ] Abnormal value highlighting
- [ ] Approved report visibility
- [ ] Report downloads
- [ ] Lab approval notifications

## 09. Pharmacy

- [ ] Medicine inventory
- [ ] Medicine search
- [ ] Batch number
- [ ] Manufacturing and expiry dates
- [ ] Stock quantity
- [ ] Unit cost and MRP
- [ ] Configurable reorder levels
- [ ] Low-stock alerts
- [ ] Expiring within 30 days alerts
- [ ] Expired stock quarantine
- [ ] FIFO dispensing
- [ ] Expired medicine dispensing prevention
- [ ] Prescription verification
- [ ] Stock updates after demo dispensing

## 10. Billing and Payments

- [ ] One invoice per visit
- [ ] Consultation charges
- [ ] Laboratory charges
- [ ] Medicine charges
- [ ] Room charges
- [ ] Draft invoices
- [ ] Invoice line items
- [ ] Accurate total calculation
- [ ] Invoice finalization
- [ ] Invoice sharing
- [ ] Stripe card payment interface
- [ ] Razorpay UPI and netbanking interface
- [ ] Cash payment workflow
- [ ] Payment processing and failure states
- [ ] Verified payment response handling
- [ ] Receipt preview and download
- [ ] Insurance and TPA workflow
- [ ] Financial reports
- [ ] Payment reconciliation

## 11. Notifications and Patient Portal

- [ ] Notification centre
- [ ] Read and unread indicators
- [ ] Appointment confirmation events
- [ ] Appointment reminder events
- [ ] Lab report approval events
- [ ] Prescription ready events
- [ ] Invoice generated events
- [ ] Payment received events
- [ ] Staff-only low-stock events
- [ ] Emergency appointment events
- [ ] Socket.IO integration layer
- [ ] Patient appointment booking and tracking
- [ ] Patient medical records
- [ ] Patient prescriptions
- [ ] Patient report downloads
- [ ] Patient invoice and payment management

## 12. Analytics and Global Search

- [ ] Doctor appointment timeline
- [ ] Time sorting and status colours
- [ ] Quick patient lookup
- [ ] Pending lab approval widget
- [ ] Monthly follow-up calendar
- [ ] Recent prescriptions
- [ ] Total patients today KPI
- [ ] Revenue today KPI
- [ ] Occupied beds KPI
- [ ] Active doctors KPI
- [ ] Seven-day appointment volume chart
- [ ] Department occupancy heat map
- [ ] Low-stock dashboard panel
- [ ] Recent activity log
- [ ] Revenue analytics
- [ ] Patient growth analytics
- [ ] Global patient, doctor and medicine search
- [ ] Search filters and pagination
- [ ] Debounced search
- [ ] Recharts client components

## 13. Frontend Security and Quality

- [ ] Typed REST API service layer
- [ ] Success, error and pagination envelopes
- [ ] TanStack Query caching and mutations
- [ ] Correct server/client component boundaries
- [ ] Cookie-aware API requests
- [ ] CSRF integration readiness
- [ ] DOMPurify HTML sanitization
- [ ] Zod form validation
- [ ] File extension, MIME and size checks
- [ ] No secrets, passwords or OTPs in logs
- [ ] No real patient data in demos
- [ ] Loading skeletons
- [ ] Empty states
- [ ] Error recovery and retry
- [ ] Accessible keyboard navigation
- [ ] Screen reader labels
- [ ] Visible focus and colour contrast
- [ ] Desktop, tablet and mobile verification
- [ ] Performance verification

## 14. Testing

- [x] Initial TypeScript type-check
- [x] Initial ESLint check
- [x] Five BMI unit tests
- [x] Three button component tests
- [x] One homepage E2E smoke test
- [ ] Registration E2E journey
- [ ] Appointment booking E2E journey
- [ ] Invoice payment demo E2E journey
- [ ] Report download E2E journey
- [ ] Cross-hospital UI access test
- [ ] Patient ownership UI access test
- [ ] Appointment conflict UI test
- [ ] Refresh failure handling test
- [ ] Expired medicine dispensing test
- [ ] Invoice calculation test
- [ ] All nine roles tested
- [ ] Unit coverage target of at least 80%
- [ ] CI lint, type-check, test and build
- [ ] Final regression testing

## 15. Deployment and Submission

- [ ] Two fictional hospitals
- [ ] Eight fictional doctors
- [ ] Thirty fictional patients
- [ ] Two weeks of appointment history
- [ ] Demo credentials for all nine roles
- [ ] Frontend Dockerfile
- [ ] GitHub Actions workflow
- [ ] Protected main branch
- [ ] Initial Vercel deployment
- [ ] Final Vercel deployment
- [ ] README with setup instructions
- [ ] Architecture diagram
- [ ] API integration documentation
- [ ] Backend dependency documentation
- [ ] Jest HTML coverage report above 70%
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
- [ ] Step 36: verify added department allocation, staff profile edits, plan changes, follow-up classification, reception sample collection and search category filters.
- [ ] Complete UI accessibility and visual audit, signature preview, multi-department doctor assignments, separate senior-lab approval permissions, PDF export/preview, full endpoint integration, final documentation and deployment.

These checkpoints refer to browser-local fictional data. Existing unchecked requirement rows are retained for a requirement-level audit; no backend authorization, live notification delivery, signed medical document, or verified payment is implied.
