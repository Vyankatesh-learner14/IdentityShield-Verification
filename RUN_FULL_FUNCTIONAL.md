# IdentityShield — Full Functional Hackathon Build

## Run on the LAN IP

Frontend: http://10.161.120.102:5173
Backend: http://10.161.120.102:4000

### Backend
1. Open PowerShell in `backend`.
2. Keep your existing `backend/.env` with DATABASE_URL and JWT_SECRET.
3. Set `CORS_ORIGIN="http://10.161.120.102:5173"`.
4. Run:
   `& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" run dev`

### Frontend
From the project root run:
`& "C:\Users\HP\AppData\Roaming\npm\pnpm.cmd" --filter @workspace/identityshield dev`

Open `http://10.161.120.102:5173`.

## Screening flow
Run Full Screening now performs the prototype OCR/MRZ + visual reference matching + metadata + face similarity + identity-link + simulated watchlist/validity + risk pipeline. The resulting ten checks and extracted identity data are persisted to PostgreSQL through the authenticated API. Refreshing the page or opening the case from another officer session reads the persisted results from PostgreSQL.

## Scope note
The watchlist and reference dataset are controlled prototype data, not live government services. OCR, face similarity and visual-forensics results are prototype signals and are not certified identity/authenticity determinations.
