# IdentityShield — Fully Functional Prototype Screening

This version keeps the existing UI/UX and central PostgreSQL architecture, and adds a working prototype screening pipeline.

## What happens after Run full screening
1. Passport and traveller files are uploaded to the Node/Express API.
2. The verification request and document metadata are stored in PostgreSQL.
3. The browser runs the existing IdentityShield prototype engine: OCR/MRZ parsing, reference-document comparison, visual tamper signal analysis, metadata inspection, face similarity, identity-link checks, simulated watchlist/validity checks, database lookup and risk scoring.
4. The resulting analysis is sent to the authenticated backend.
5. The backend persists extracted identity data, ten verification results, fraud/risk indicators, risk score/level, completion state and audit information in PostgreSQL.
6. Socket.IO broadcasts the updated verification so other authenticated officers can refresh their shared view.

## Important scope note
The watchlist is a controlled demo dataset and is not a government or live watchlist. OCR/visual-forensics/face comparison are prototype algorithms, not certified border-control or government authenticity determinations.

## LAN setup
Frontend: `http://10.161.120.102:5173`
Backend: `http://10.161.120.102:4000`

Backend `.env` should use `CORS_ORIGIN="http://10.161.120.102:5173"`.
Frontend `.env` should use `VITE_API_BASE_URL=http://10.161.120.102:4000` and `VITE_SOCKET_URL=http://10.161.120.102:4000`.
