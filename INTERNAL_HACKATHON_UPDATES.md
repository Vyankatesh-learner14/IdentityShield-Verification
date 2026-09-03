# IdentityShield — Internal Hackathon Prototype (Passport Edition)

This build extends the original browser-side IdentityShield prototype without changing its overall React/Vite/Wouter structure.

## Connected screening pipeline

1. Passport image upload
2. SHA-256 document fingerprint
3. OCR using Tesseract.js (with an automatic reference-assisted fallback when OCR cannot load)
4. MRZ parsing and structured field extraction
5. Visual reference matching against all 15 supplied passport records
6. Document validation:
   - DOB
   - issue date
   - expiry
   - passport-number format
   - required fields
   - cross-field consistency
   - MRZ structure
7. Image-forensic tamper checks:
   - portrait
   - name
   - DOB
   - passport number
   - security-print/page-mark region
8. JPEG metadata analysis
9. Traveller face verification:
   - upload a person portrait, or
   - capture a webcam frame
10. Identity-link search against the supplied biometric reference set
11. Simulated watchlist / expiry status
12. Multi-signal risk engine (0–100)
13. Officer decision
14. Local chained audit ledger using SHA-256

## Important prototype boundaries

- The supplied passport dataset and watchlist are demonstration data, not government records.
- The identity-link relationship for references 7 and 13 is intentionally seeded so the internal demo can reliably demonstrate the "possible multiple identity" workflow. The real external-hackathon implementation should replace this with a proper biometric embedding/index service.
- Browser face verification in this prototype is a visual descriptor comparison designed for demonstration; it is not a certified biometric identification system.
- Metadata anomalies are supporting evidence, not proof of fraud.
- Tesseract.js is loaded from jsDelivr at runtime. If internet access is unavailable, the system falls back to the matched reference record so the supplied dataset remains demonstrable. When Tesseract loads successfully, the OCR/MRZ path is used first.

## Running

This repository keeps the original pnpm workspace. With Node.js installed:

```text
corepack enable
corepack prepare pnpm@latest --activate
pnpm install
pnpm --filter @workspace/identityshield run dev
```

The original Replit environment variables (`PORT` and `BASE_PATH`) are still required by the existing Vite configuration.

## Demo scenarios

### Genuine / valid
Use reference passport #7 or #13 and provide a matching portrait. These records are currently within their stated validity period.

### Expired
Use reference passport #6 or another record whose expiry date has passed. The validation and watchlist/validity modules will raise the expired status.

### Blacklisted
Use reference passport #9. Its passport number is present in the simulated watchlist.

### Possible multiple identity
Use reference passport #7 or #13. The controlled biometric identity-link index intentionally associates these two records so the dashboard demonstrates a secondary identity conflict after the normal passport/person match.

### Tampered
Edit a copy of a supplied passport (for example the DOB/name area) and upload it. The visual-region analysis should show suspicious field findings and increase the risk score. If the edited file's metadata contains a recognizable editing-software tag, that is also surfaced as a supporting signal.
