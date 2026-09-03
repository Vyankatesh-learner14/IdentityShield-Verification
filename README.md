
## Current build status — Frontend Phase 1

The React/Vite frontend has been prepared for the target server-backed architecture. See `artifacts/identityshield/FRONTEND_PHASE1.md`.

The existing local-first verification module is retained temporarily for UI continuity and is not the target production data path. Phase 2 must replace local persistence and prototype authentication with Node/Express + Prisma + PostgreSQL.

## Phase 2 — Central PostgreSQL backend

The project now includes a maintainable `backend/` Express + TypeScript API using Prisma and one central PostgreSQL database. Authentication uses an HttpOnly JWT session cookie, authorization is enforced server-side, passport/verification/audit data are persisted centrally, and Socket.IO provides authenticated minimal-change events. See `PHASE2_BACKEND.md` and `backend/openapi.yaml` for setup and API details.

## Phase 2 final validation note

The application uses Prisma with PostgreSQL as the central source of truth. The Phase 2 package includes a real shared-database integration test at `backend/tests/shared-database.integration.test.ts`. Run it only after configuring a network-accessible development PostgreSQL database through `DATABASE_URL`. Do not substitute SQLite, JSON, localStorage, or mocks for this acceptance test.
