# Replit installation — IdentityShield updated app

The folder `artifacts/identityshield` is the application that must be served by the Replit workspace.

If the ZIP was uploaded as `IdentityShield-Verification-Updated/IdentityShield-Verification/...`, do NOT leave the updated app only in that nested folder. Copy/replace the contents of:

`IdentityShield-Verification/artifacts/identityshield/`

to the active Replit project folder:

`artifacts/identityshield/`

Keep the existing root `lib/`, `scripts/`, `.replit`, `package.json`, and workspace configuration unless you are intentionally replacing the entire project.

After replacing the active app:

1. Run `pnpm install` from the project root.
2. Run `pnpm run build` from the project root.
3. Open Preview.
4. Sign in.
5. Start a new verification and upload `artifacts/identityshield/public/dataset/1.jpg`.
6. The result should identify reference document #1 / AHMAD AL-FARSI, not the old Amelia demo case.
7. An exact copy of a dataset image should report `0` tamper risk.
8. For a modified copy, the report should identify the changed field region when the edit is within the photo, name, DOB, or passport-number ROI.
9. Republish only after Preview shows the expected result.

The application is a prototype visual-forensics comparison system, not a government authenticity service.
