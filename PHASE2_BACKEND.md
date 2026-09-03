# IdentityShield Phase 2 — Backend + Prisma + PostgreSQL

Phase 2 replaces the prototype backend with a central PostgreSQL-backed Express API. PostgreSQL is the source of truth; browser storage is not used for authentication, passport records, or verification history in the production path.

## Stack
- Node.js + Express 5 + TypeScript
- Prisma + PostgreSQL
- Argon2 password hashing
- JWT in an HttpOnly session cookie (Bearer tokens are also accepted by the auth middleware)
- Zod validation
- Helmet, CORS, rate limiting
- Multer + local storage abstraction for development uploads
- Socket.IO authenticated event channel
- OpenAPI specification: `backend/openapi.yaml`

## Backend layout
`backend/src/` contains config, middleware, routes, controllers, services, validators, auth, sockets, storage-ready upload handling, and utilities. `backend/prisma/` contains the Prisma schema, migration, and development seed.

## Environment
Copy `backend/.env.example` to `backend/.env` and set a real PostgreSQL connection string and a random JWT secret of at least 32 characters. Never commit `.env`.

## Local setup
```bash
pnpm install
pnpm --filter identityshield-api prisma:generate
pnpm --filter identityshield-api prisma:migrate
pnpm --filter identityshield-api prisma:seed
pnpm --filter identityshield-api dev
```

Frontend:
```bash
VITE_API_BASE_URL=http://localhost:4000
VITE_SOCKET_URL=http://localhost:4000
pnpm --filter @workspace/identityshield dev
```

For a same-origin production setup, `VITE_API_BASE_URL` can be empty and the frontend can call `/api/...` through the configured reverse proxy.

## Build / verification
```bash
pnpm --filter identityshield-api prisma:validate
pnpm --filter identityshield-api prisma:generate
pnpm --filter identityshield-api build
pnpm --filter @workspace/identityshield typecheck
pnpm --filter @workspace/identityshield build
```

Database deployment:
```bash
pnpm --filter identityshield-api prisma:deploy
```

Seed development/demo accounts:
- `admin.demo@identityshield.local`
- `officer.a@identityshield.local`
- `officer.b@identityshield.local`
- Demo password for all three: `IdentityShield@123`

These accounts are explicitly development/demo accounts and must not be used in a real deployment.

## Shared database acceptance test
The required Officer A → Officer B → Officer A flow is implemented in `backend/tests/shared-database.integration.test.ts`. It intentionally requires a real PostgreSQL test database and does not silently substitute SQLite, JSON, arrays, or an in-memory database.

Run with:
```bash
TEST_DATABASE_URL="postgresql://.../identityshield_test" pnpm --filter identityshield-api test
```

## API
- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET/POST /api/passports`
- `GET /api/passports/search`
- `GET/PUT/DELETE /api/passports/:id`
- `GET/POST /api/verifications`
- `GET /api/verifications/:id`
- `GET /api/verifications/:id/results`
- `GET/POST /api/admin/users`
- `PATCH /api/admin/users/:id`
- `GET /api/admin/passports`
- `GET /api/admin/audit-logs`

## Phase 2 boundary
No OCR, computer vision, ML fraud detection, Python/FastAPI engine, or fabricated verification scores are implemented. New verification requests are persisted as `PENDING` with uploaded document metadata. Phase 3 can process them and populate extracted identity data, results, fraud indicators, risk, and completion state.

## Remaining issues
1. A real PostgreSQL instance must be supplied to run migrations/seed/integration tests; this environment did not have a PostgreSQL server or package registry access available, so those runtime checks could not be executed here.
2. The frontend retains the visual report components for Phase 3 compatibility, but Phase 2 now displays backend verification requests as pending instead of fabricating OCR/AI results.
3. Passport decision persistence is intentionally deferred; Phase 2 exposes verification request persistence but not an AI decision endpoint.
4. Local disk is the development document storage provider. A production object/blob provider can be implemented behind the storage abstraction later without moving document binaries into PostgreSQL.
