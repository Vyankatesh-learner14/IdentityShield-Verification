# IdentityShield – static cloud deployment

## What was fixed

- Passport upload + traveller photo are now a single verification flow.
- OCR is run before database matching.
- OCR fields (passport number, name, DOB, issue date, expiry date, nationality) are compared against **every** passport record.
- Visual similarity is used as a secondary signal, so an edited passport can be detected even when its layout still resembles a known document.
- Traveller face similarity contributes directly to the risk score.
- Expiry, simulated watchlist, missing database records and field conflicts contribute to risk.
- Each signed-in account has its own verification history.
- Logout is available.
- Passport dataset is dynamic: officers can add new JPG/PNG/WEBP or PDF records. PDF first pages are rendered in-browser with PDF.js.
- New records immediately participate in subsequent verification.
- No Clerk key, PORT variable or server runtime is required for the static deployment.

## Direct IBM Cloud Object Storage deployment

Use the `DEPLOY_STATIC` folder.

1. Upload **everything inside `DEPLOY_STATIC/`** to the bucket/static website root.
2. Open the bucket's website URL and `index.html`.
3. The app uses hash routing (`#/...`), so server-side rewrite rules are not required.
4. The first OCR operation downloads Tesseract.js from jsDelivr. PDF upload downloads PDF.js from cdnjs.
5. The bundled 15 passport images are under `dataset/`.

### Important database limitation

Object Storage is a static file host. It cannot execute Node.js/Express or provide a shared PostgreSQL database. Therefore the direct Object Storage build uses `localStorage` as a **browser-local prototype database** and account-isolated history. This makes the complete demo functional from an `index.html` link, but records are not shared between different browsers/devices.

For a genuinely shared dynamic database, deploy `backend/` to a Node.js runtime (IBM Code Engine/Cloud Foundry/etc.) and PostgreSQL separately. The included `backend/schema.sql` and `backend/server.js` provide the REST starting point.

## Source layout

- `DEPLOY_STATIC/` – zero-build browser deployment; this is the folder to publish.
- `artifacts/identityshield/src/` – React/TypeScript source and original component structure.
- `artifacts/identityshield/public/dataset/` – original bundled reference dataset.
- `backend/` – optional Express/PostgreSQL API for a shared production deployment.

This is a hackathon prototype and does not establish legal passport authenticity or query a live government registry.
