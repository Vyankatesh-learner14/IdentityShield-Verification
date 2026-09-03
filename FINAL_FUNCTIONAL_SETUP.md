# IdentityShield — Final Functional Screening Build

This build keeps the existing IdentityShield UI and connects the complete prototype screening flow to the central PostgreSQL-backed verification records.

## What is now persisted

- Verification request status, risk score, risk level and decision
- Full prototype screening analysis JSON
- Extracted identity fields
- All 10 screening-module results
- Fraud/risk indicators
- Uploaded document metadata and hashes
- Audit event for completed screening

## Workspace / Report / History

- Workspace reloads verification data from PostgreSQL.
- Report fetches its verification directly from PostgreSQL by case ID.
- Report continues to work after browser refresh.
- History is loaded from PostgreSQL and refreshed through Socket.IO events.
- Officer decisions are persisted and reflected in the report/history.

## LAN configuration

Frontend:
`http://10.161.120.102:5173`

Backend:
`http://10.161.120.102:4000`

Set `backend/.env` using the existing database URL and JWT secret, with:

```env
PORT=4000
UPLOAD_DIR="./uploads"
NODE_ENV="development"
CORS_ORIGIN="http://10.161.120.102:5173"
```

Frontend `artifacts/identityshield/.env`:

```env
VITE_API_BASE_URL=http://10.161.120.102:4000
VITE_SOCKET_URL=http://10.161.120.102:4000
```

## First run after updating the project

From the project root:

```powershell
& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" install
```

Apply the new Prisma migration:

```powershell
cd backend
& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" prisma:generate
& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" prisma:migrate
```

Start backend:

```powershell
& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" run dev
```

In a second terminal, from the project root:

```powershell
& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" --filter @workspace/identityshield dev
```

Open:

`http://10.161.120.102:5173`

Demo Officer A:
`officer.a@identityshield.local`

Demo password:
`IdentityShield@123`

## Important prototype disclosure

The screening engine is functional prototype/demo analysis. It is not a live government watchlist, identity authority, or production-grade biometric/forensic decision system.
