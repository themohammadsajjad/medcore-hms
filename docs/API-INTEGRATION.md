# API integration handoff

This is a frontend contract handoff, not deployed Swagger documentation. Endpoint paths below follow the PRD's endpoint summary and authentication requirements. Confirm all actual DTOs, authorization rules, base URL, error codes and response fields against the backend team's OpenAPI specification before implementing live feature calls.

## Existing client

`frontend/services/api-client.ts` provides `apiRequest(path, schema, options)` with Zod parsing and `ApiError`. The base URL comes from `NEXT_PUBLIC_API_BASE_URL`. Requests use `credentials: 'include'`, accept JSON, and optionally attach `X-CSRF-Token`. HTTP failures and invalid envelopes are rejected. The parsed return value is the validated success envelope, including `data` and optional pagination `meta`. Network errors and cancellation handling are implemented. The notification adapter is configurable and disabled in demo mode; confirm the backend event name, payload and authentication contract before enabling it.

Illustrative envelopes (fictional values):

```json
{"success":true,"data":{"id":"demo-record"},"message":"OK","meta":{"page":1,"limit":10,"total":1,"totalPages":1}}
```

```json
{"success":false,"error":{"code":"SLOT_UNAVAILABLE","message":"The appointment slot is unavailable."}}
```

## Frontend role mapping

See `API-PERMISSIONS.csv` for the nine-role mapping of the named routes. `Y` indicates a PRD-listed role or authenticated access; `S` means the caller must also satisfy ownership/tenant scope; `?` means the PRD does not specify a precise role permission; `-` means not listed. Public and refresh-token endpoints have separate access rules, and webhooks are provider-only. This matrix is a proposed integration aid, not a backend authorization implementation or a complete Swagger inventory.

## Authentication and transport

The PRD describes access tokens with a 15-minute TTL and rotating refresh tokens with a seven-day TTL in an HttpOnly cookie. The frontend demo instead has its own disposable session. Live login, refresh, forgot/reset, email verification, phone verification, logout and current-user retrieval are pending. The backend must define CSRF token retrieval, SameSite policy, CORS, logout/revocation, token expiry behavior and replay protection. On authentication failure, clear sensitive caches and navigate to login; avoid retrying a failed mutation automatically.

## Feature integration sequence

| Domain | Current demo | Live connection needed |
|---|---|---|
| Administration | In-memory/domain changes persisted in browser | Hospital, department, staff, bed, subscription and billing configuration APIs |
| Appointments | Recurring availability, conflict checks, statuses | Availability API, transactional booking, status changes, reminder delivery |
| EMR | Append-only fictional encounters and vitals | Authorized record API, attachments and audited writes |
| Prescriptions | Items, optional signature, print view | Inventory lookup, signature overlay and signed PDF |
| Laboratory | Order, collection, result, approval and attachment download | Role-specific approval, structured or PDF result APIs, signed attachment access |
| Pharmacy | FIFO, quarantine and stock updates | Transactional stock locking and prescription fulfilment |
| Billing | Invoice and simulated settlement | Service line items, gateway checkout, verified payment confirmation and receipt |
| Notifications | Derived local events and read state | Authenticated Socket.IO, event schema, persisted notifications and read API |
| Analytics | Local scoped aggregates | Server-side scoped metrics, pagination and search |

Never send card details to the demo; gateway secrets and webhook verification are backend-only. Never use guessed realtime event names or pass clinical data to monitoring. No real patient information should be placed in logs, screenshots, browser demo state or the public repository.
