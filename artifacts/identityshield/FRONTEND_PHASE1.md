# IdentityShield — Frontend Phase 1

This phase prepares the existing React/Vite UI for the real backend without redesigning the product.

## Added

- Typed frontend API contracts in `src/types/api.ts`.
- Centralized REST client in `src/services/api.ts`.
- Socket.IO client adapter in `src/services/socket.ts`.
- Admin control-center screens:
  - `/admin`
  - `/admin/users`
  - `/admin/passports`
  - `/admin/audit-logs`
- Frontend 404 route.
- Server-backed login contract. The sign-in form calls `POST /api/auth/login` and does not store passwords.
- Server logout contract.

## Existing UI preserved

The existing IdentityShield visual system, officer workspace, verification modal, history, report, passport dataset and responsive shell are retained.

## Intentional Phase 1 boundary

The existing `src/lib/verification.ts` contains the old local-first prototype verification engine. It remains only so the existing visual/interaction prototype is not destroyed during the frontend phase. It must be removed from the production data path in the backend/verification phases.

The final production source of truth will be:

React → Node/Express → Prisma → PostgreSQL

The browser must not be the production passport database.

## Environment variables

- `VITE_API_BASE_URL` — public base URL of the Node/Express API.
- `VITE_SOCKET_URL` — Socket.IO server URL. If omitted, the API URL/current origin is used.

No database credentials or server secrets belong in these variables.

## Expected API surface

Authentication:

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Passports:

- `GET /api/passports`
- `GET /api/passports/:id`
- `POST /api/passports`
- `PUT /api/passports/:id`
- `DELETE /api/passports/:id`
- `GET /api/passports/search`

Verification:

- `POST /api/verifications`
- `GET /api/verifications`
- `GET /api/verifications/:id`
- `GET /api/verifications/:id/results`

Administration:

- `GET /api/admin/users`
- `GET /api/admin/passports`
- `GET /api/admin/audit-logs`

Socket.IO events prepared:

- `passport.created`
- `passport.updated`
- `verification.created`
- `verification.updated`
