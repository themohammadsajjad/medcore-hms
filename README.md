# MedCore HMS

Role-based hospital management frontend built with Next.js 15 and React 19. The application demonstrates hospital administration, scheduling, clinical care, pharmacy, billing and patient self-service with fictional data.

**Scope:** frontend internship deliverable. The current demo is not connected to a hospital backend, a real payment gateway, or a clinical database. Do not enter real patient information.

## Quick start

Prerequisites: Node.js 20.x, pnpm 9.15.9 and Git 2.40+.

```bash
git clone https://github.com/themohammadsajjad/medcore-hms.git
cd medcore-hms
# If using nvm:
nvm use
corepack enable
corepack prepare pnpm@9.15.9 --activate
pnpm install --frozen-lockfile
cp frontend/.env.example frontend/.env.local
pnpm dev
```

Open http://localhost:3000. The example environment selects `demo` mode. Do not commit `.env.local` or use real credentials in this application.

## Demo accounts

All nine accounts use the **public fictional demo password** `MedCoreDemo@2026`. On the login screen, select a role and choose **Use demo credentials**.

| Role | Email | Dashboard |
|---|---|---|
| Super Admin | super.admin@medcore.example | `/super-admin` |
| Hospital Admin | hospital.admin@medcore.example | `/admin` |
| Doctor | doctor@medcore.example | `/doctor` |
| Nurse | nurse@medcore.example | `/nurse` |
| Receptionist | receptionist@medcore.example | `/reception` |
| Lab Technician | lab.technician@medcore.example | `/laboratory` |
| Pharmacist | pharmacist@medcore.example | `/pharmacy` |
| Accountant | accountant@medcore.example | `/accounts` |
| Patient | patient@medcore.example | `/patient` |

The fictional seed includes two hospitals, eight doctors, thirty patients and two weeks of appointment history. Sign out and switch accounts in the **same browser tab** to demonstrate linked workflows. Session storage is not a shared database; attachments use IndexedDB. Use a fresh browser context to reset the demo (clear site data only if you intend to discard local fictional records).

## Demonstrated workflows

- Role-aware login, registration, simulated OTP/recovery, session expiry and protected navigation.
- Hospital, department, staff, subscription, patient, ward/bed and billing configuration.
- Weekly doctor availability, appointment conflict checks, emergency slots, follow-up classification and status transitions.
- Appointment-linked encounters, append-only clinical notes, vitals and BMI, prescriptions and laboratory orders/results.
- Batch inventory, expiry/quarantine checks and FIFO dispensing.
- Single-visit invoices, simulated payment outcomes, insurance/TPA and reconciliation.
- Patient-owned records, approved report attachment downloads, invoice tracking, derived notifications and operational analytics.

## Architecture and implementation

```text
Browser / Next.js App Router
    Auth routes | Dashboard routes | Patient portal
                       |
             Role-aware workspace UI
                       |
       RHF + Zod / demo domain validation
                       |
       Zustand stores + fictional workflow data
          sessionStorage | IndexedDB files

       Typed REST client + TanStack Query provider
                       : (live integration pending)
             NestJS API / Socket.IO server
```

Next.js App Router, React 19, strict TypeScript, Tailwind CSS, Shadcn UI, Framer Motion, React Hook Form, Zod, TanStack Query, Zustand, Recharts and DOMPurify are used. Socket.IO client and Sentry dependencies are installed; production event delivery and live monitoring need configuration and integration. Shared API types live in `packages/types`.

| Directory | Responsibility |
|---|---|
| `frontend/app` | Public, auth, role and patient portal routes |
| `frontend/components/ui` | Shadcn UI primitives |
| `frontend/components/modules` | Landing page, authentication and workspace features |
| `frontend/components/shared` | Branding and providers |
| `frontend/lib` | Domain functions, validation, permissions, analytics and file handling |
| `frontend/services` | Typed REST client and demo patient authentication |
| `frontend/store` | Session, workflow, UI and notification state |
| `frontend/tests` | Jest, Vitest and Playwright tests |
| `packages/types` | Shared TypeScript contracts |

See [architecture](docs/ARCHITECTURE.md), [editable draw.io diagram](docs/ARCHITECTURE.drawio), [API integration](docs/API-INTEGRATION.md), [endpoint permission matrix](docs/API-PERMISSIONS.csv), [PRD audit](docs/FRONTEND-PRD-AUDIT.md) and [requirements tracker](CHECKLIST.md).

## Configuration

| Variable | Demo value | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_MODE` | `demo` | Enables fictional demo accounts and workflows |
| `NEXT_PUBLIC_API_BASE_URL` | blank | Future backend API origin and prefix |
| `NEXT_PUBLIC_SENTRY_DSN` | blank | Optional privacy-restricted monitoring configuration |

Public environment variables are not secrets. Configuring an API URL alone does not connect all feature workflows. Live authentication and mutations must be implemented against the backend contract before non-demo use.

## Quality checks

```bash
pnpm --dir frontend format:check
pnpm typecheck
pnpm --dir frontend exec eslint . --max-warnings 0
pnpm test
pnpm build
pnpm --dir frontend exec playwright install chromium
pnpm test:e2e
pnpm --dir frontend test:coverage
```

Run the commands from the repository root. The Playwright config starts its own demo server. Open the last coverage report at `frontend/coverage/index.html` and browser test report at `frontend/playwright-report/index.html`. Generated test reports remain local unless separately submitted.

### Verified local checkpoint — 8 December 2026

| Check | Result |
|---|---:|
| Jest | 110 / 110 (17 suites) |
| Vitest | 3 / 3 |
| Playwright Chromium | 65 / 65 |
| Total | 178 / 178 |
| Statement coverage | 92.11% |
| Branch coverage | 84.74% |
| Function coverage | 90.55% |
| Line coverage | 94.95% |
| Production build | 26 / 26 static pages generated |
| Dashboard first-load JS | 396 kB (previously 499 kB) |

Coverage is measured over the configured Jest `lib`, `types` and `services` scope, not every React component. These are local results; latest GitHub CI and hosted deployment must be verified separately. Nine keyboard/landmark tests are not a full WCAG certification.

## Integration and submission status

The frontend does not enforce real tenant isolation or payment verification on a server. Production JWT rotation, OTP/SMS, concurrent booking locks, authorization, signed PDFs, storage scanning, payment webhooks and background notifications require the backend. Multi-department doctor assignment, structured family history flags, distinct senior lab approval, signature overlay, full generated PDF exports and live API/realtime connections are still partial or outstanding. Review the audit rather than treating a passing suite as complete PRD compliance.

The deployment URL, final CI, technical report and recorded walkthrough are separate submission checkpoints. See [walkthrough guide](docs/DEMO-WALKTHROUGH.md).
