# IdentityShield supplied passport dataset

The prototype now uses the supplied `archive (7).zip` dataset as its local reference database.

- 15 optimized runtime copies are bundled under `artifacts/identityshield/public/dataset/`; the exact supplied files are preserved under `artifacts/identityshield/public/dataset/source/`.
- The source CSV is retained as `source.csv` and also preserved with the original dataset files under `source/`.
- Records 6–15 are used for the consistent field-level comparison profile.
- Records 1–5 are retained as additional supplied visual/capture references.
- Upload analysis happens in the browser; no uploaded image is sent to an external service.

## Verification flow

1. Officer uploads a JPG/PNG/WEBP passport image.
2. The browser loads all 15 supplied reference images.
3. A visual matcher finds the closest supplied record, with the portrait region weighted most heavily.
4. If the match crosses the authentication threshold, the system compares the photo, name, DOB and passport-number regions against that reference.
5. DOB is also used to derive an age value. If the DOB region is suspicious, the derived age is marked untrusted.
6. A 0–100 tampering risk is produced and stored with the case.
7. The report identifies each field as Consistent, Suspicious, or Unavailable and explains the evidence.

This is a prototype forensic comparison layer. It does not establish legal passport authenticity, validate an e-passport chip, or query a live government/watchlist service.
