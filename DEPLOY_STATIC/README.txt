IdentityShield Static Deployment

1. Upload the ENTIRE contents of this folder to your IBM Cloud Object Storage static website bucket.
2. Open index.html (or the bucket website endpoint).
3. Create an officer account.
4. Go to Passport dataset to add reference records.
5. Go to Current verification, upload passport + traveller photo, and run verification.
6. Open Verification history -> Open report to inspect OCR/database/face/risk evidence.

No PORT, Node server, Clerk key, or build command is required for this folder.

The browser-local database is intentionally used because Cloud Object Storage cannot execute Node.js or host PostgreSQL. For a shared database across devices, deploy backend/ separately with PostgreSQL.
