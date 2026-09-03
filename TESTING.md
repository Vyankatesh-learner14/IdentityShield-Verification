# IdentityShield passport verification test plan

## Test 1 — genuine reference

1. Sign in to the prototype.
2. Open **Current verification** → **Upload passport**.
3. Upload one of the supplied files from `artifacts/identityshield/public/dataset/source/`, for example `6.jpg`.
4. Run authentication.
5. Expected result: a strong reference match, low tamper risk, and Consistent results for Photo, Name, DOB and Passport number.

## Test 2 — name tamper

Make a copy of `6.jpg`, edit only the printed name area, then upload the edited copy.

Expected result: the same reference should still be matched because the portrait is unchanged, while **Name** becomes **Suspicious** and the tamper risk increases.

## Test 3 — DOB tamper

Make a copy of a reference image and edit only the DOB area.

Expected result: the same reference should still be matched, **Date of birth** becomes **Suspicious**, and **Age** is marked untrusted because age is derived from the authenticated DOB.

## Test 4 — photo tamper

Make a copy of a reference image and alter the main portrait area.

Expected result: **Photo** becomes **Suspicious**. A large portrait change can also reduce the reference confidence below the authentication threshold, in which case the report intentionally says that the supplied database could not authenticate the document rather than guessing.

## Test 5 — unknown document

Upload a passport/document that is not represented in the supplied 15-document dataset.

Expected result: **No supplied reference**, elevated/high risk, and field results marked **Unavailable** where a safe field attribution cannot be made.

> The prototype is intentionally conservative: visual similarity is used as an explainable forensic signal. It is not a legal authenticity decision, chip/NFC validation, or live government/watchlist lookup.


## Updated passport screening pipeline

The current build now exercises OCR/MRZ extraction, document-rule validation, image-forensic tamper analysis, JPEG metadata checks, traveller photo/webcam verification, identity-link search, simulated watchlist/expiry lookup, a multi-signal 0–100 risk engine, and a SHA-256 chained local audit ledger. See `INTERNAL_HACKATHON_UPDATES.md` for the internal-hackathon demo cases and limitations.
