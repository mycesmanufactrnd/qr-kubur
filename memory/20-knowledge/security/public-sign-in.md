# Public sign-in: Google + Apple, one account per email (2026-12-09)

`googleuser` is **every** public (non-admin) account — Google *and* Apple. Names (`googleuser`,
`auth.loginGoogle`, `googleIdToken`, `GoogleProfileDialog`) were kept to avoid churn.

- **Rule (user decision 2026-12-09):** one account per email, owned by the provider that created
  it (`googleuser.provider`: `google.com` / `apple.com`, NULL = pre-Apple row = Google). The other
  provider with the same email is refused (`CONFLICT`, translated message) until the account is
  deleted. No account linking. The rule is a pure function (no DB/Firebase imports):
  `backend/src/helpers/accountMatch.ts` — 12 scenarios checked with `tsx` on 2026-12-09 (no test
  runner in `backend/`, so the check is not in the repo).
- **Lookup order:** `firebaseuid` (Firebase uid) first, then email case-insensitive (exact case
  preferred, then oldest id). Same email + same provider + new uid = same account (uid rebound).
  Old rows get `firebaseuid`/`provider` filled on next `loginGoogle`. Only `google.com`/`apple.com`
  tokens are accepted (`verifySignIn`). Every token-protected Google-user procedure goes through
  `resolveGoogleUserFromIdToken`, so the rule holds everywhere.
- **Two layers block the second provider:** Firebase itself (`auth/account-exists-with-different-credential`
  when the project keeps "one account per email") and the backend `CONFLICT`. Both show the same
  i18n key (`EMAIL_REGISTERED_WITH_*` in `accountMatch.ts` and `src/utils/firebaseSignIn.ts` —
  change together).
- **Delete Account** (`google.deleteMyAccount`, Settings > Edit Profile): deletes the **Firebase
  user first** (else Firebase keeps the email tied to the old provider), then the row; FKs cascade
  devices + family tree, SET NULL records + suggestions; mosque-owned kariah/payments untouched.
  Apple accounts revoke Apple tokens first (best effort, App Store 5.1.1(v)).
- **Frontend:** all sign-in UI is `components/SignInButtons.jsx` → `utils/firebaseSignIn.ts`
  (web popup vs native plugin). Apple button hidden unless `VITE_APPLE_SIGN_IN_ENABLED=true`.
- **Pitfalls:** Apple "Hide My Email" (`@privaterelay.appleid.com`) = a separate account, can't be
  detected or blocked (Guideline 4.8). Apple sends the name only on first sign-in and never a photo
  (`loginGoogle` takes an optional `name`; UI avatar falls back to the email initial). After a
  delete-and-switch the new account cannot re-register the same kariah IC ("IC number is already
  registered.") — no re-link tool yet.
- **Local test:** Firebase Auth emulator (`firebase.json`, `VITE_FIREBASE_AUTH_EMULATOR_HOST`,
  `FIREBASE_AUTH_EMULATOR_HOST`), dev server only.

Setup, local test checklist, launch steps: `markdown_files/APPLE_SIGN_IN.md`. Flow runbook:
`flow/google-sign-in.md`.

Parent: [[index|security/]]. See also [[../../60-compliance/pdpa-malaysia|60-compliance/pdpa-malaysia.md]].
