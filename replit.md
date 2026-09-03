# IdentityShield Verification

An officer-facing identity verification console that makes passport evidence and risk decisions explainable.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/identityshield` — the runnable React/Vite officer console
- `artifacts/identityshield/src/App.tsx` — local demo data, verification state, routes, and report interactions
- `artifacts/identityshield/src/index.css` — IdentityShield visual language and responsive styles
- `lib/api-spec/openapi.yaml` — shared API contract; currently unchanged for the local-first prototype

## Architecture decisions

- The first prototype is intentionally local-first: seeded verification cases and localStorage persistence make the core demonstration runnable without external identity-service credentials.
- The risk result is transparent and module-based, separating document authenticity, data consistency, person authenticity, and demonstration database screening.
- Any watchlist/database result is labeled as demonstration data; it is not presented as a live government or production source.
- Authentication uses Replit-managed Clerk with branded `/sign-in` and `/sign-up` routes; the public home remains accessible before authentication.

## Product

Officers can review a latest verification, start a new verification, choose seeded demo cases, upload a local document preview, run a deterministic verification pipeline, inspect evidence modules, record a decision, search history, and open detailed reports for genuine, tampered, and wrong-person scenarios.

## User preferences

The user approved a convincing prototype scope over a full production identity system; prioritize the OCR → MRZ → consistency → forensics → face → risk narrative before adding advanced integrations.

## Gotchas

The web workflow supplies `PORT` and `BASE_PATH`; use the managed `artifacts/identityshield: web` workflow for preview.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

## Passport dataset verification update

The upload flow in `artifacts/identityshield/src/App.tsx` is now backed by `artifacts/identityshield/src/lib/verification.ts` and the supplied passport dataset in `artifacts/identityshield/public/dataset/`.

- Uploads are image-only (JPG/PNG/WEBP) and are analyzed in-browser.
- All 15 supplied dataset images are bundled as the reference database.
- The matcher uses the portrait region plus identity-field regions and whole-image similarity.
- A matched record is then checked for photo, name, DOB, derived age, and passport-number changes.
- Each verification produces a 0–100 tamper-risk score and a field-level forensic report.
- Verification history is persisted in localStorage and contains only the new dataset-backed verification cases.
- The dataset page exposes the 15 reference documents used by the matcher.
