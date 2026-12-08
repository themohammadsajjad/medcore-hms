# Frontend architecture

The diagram separates the currently running browser demo from the proposed live integration. Open `ARCHITECTURE.drawio` in diagrams.net and use File > Export as > PNG/PDF if an image export is needed.

```mermaid
flowchart TD
  U[Hospital staff / patient] --> R[Next.js App Router]
  R --> W[Role-aware workspace UI]
  W --> V[React Hook Form + Zod]
  V --> D[Demo domain functions]
  D --> Z[Zustand stores]
  Z --> S[Browser sessionStorage]
  D --> I[IndexedDB attachments]
  Z --> C[Recharts analytics and derived notifications]
  V -. future feature calls .-> Q[TanStack Query + typed REST client]
  Q -. authenticated REST .-> B[NestJS backend - external]
  B -. server events .-> W
  B -. external .-> P[PostgreSQL / Redis / file storage / payment providers]
```

## Runtime data flow

1. The auth store restores a fictional session and checks expiry. Dashboard entry checks role/section access. These guards are UI constraints, not server authorization.
2. Forms collect inputs with React Hook Form or controlled inputs and validate in Zod/domain functions. Domain updates return a new state object or a validation error.
3. The HMS store persists fictional workflow state in sessionStorage. Attachment blobs are stored separately in IndexedDB. Role switching in the same tab retains the demo workflow state.
4. Dashboards derive KPIs and recipient-scoped notifications from current records. Recharts is lazy-loaded; charts do not query a live backend.
5. The typed `apiRequest` helper validates API response envelopes, attaches credentials and supports a CSRF header. TanStack Query's provider is installed, but the feature domains are still demo implementations.

## Conceptual relationships

Hospital -> departments, staff, doctors, patients, beds, subscriptions and billing configuration. Appointment -> doctor + patient + hospital. Encounter -> appointment; prescriptions and lab orders -> encounter. Inventory batches -> dispensing allocations; invoice -> visit + line items; payment and insurance claim -> invoice. Notifications derive from workflow records. This is a conceptual frontend data flow, not a Prisma ER diagram or physical database schema.

## Boundary and limitations

Production identity, authorization, persistence, transactions, report signing, gateway confirmation and notification delivery belong to the backend integration. Confirm DTOs, permissions, cookie/CORS/CSRF policy and event contracts with the backend team before connecting them. Never expose medical records through the fictional demo.
