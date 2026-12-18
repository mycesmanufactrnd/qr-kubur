# Phone & email inputs (user pages) — added 2026-12-07

- **One rule set**: `src/utils/contactFormat.js` — `formatMyPhone` (Malaysian dash mask: `012-3456789`,
  `011-23456789`, `03-12345678`, `088-123456`; `+`/`60…` international kept without dash; per-prefix
  length caps), `isValidPhone` (same check the server and Billplz apply: 10–15 digits once `0…`
  becomes `60…`), `formatEmail` (no spaces), `isValidEmail`.
- **Where**: `TextInputForm` applies mask + live hint for `isPhone` / `isEmail`; plain inputs use
  `components/forms/ContactInputs.jsx` (`PhoneInput`, `EmailInput`, `*ValidityHint`). New phone/email
  fields on user pages must use one of these — never a bare `<Input>`.
- **Phone lives on the account, not the device**: `components/SavePhonePrompt.jsx` pre-fills from
  `GoogleUser.phone` and, on submit, blocks an invalid phone, then offers to save a typed one
  (sign-in first if needed; sign-in not finished → "Try again" / "Continue to payment"). Saving
  never blocks the payment. See [[../../60-compliance/pdpa-malaysia|pdpa-malaysia.md]].
- **"Signed in" ≠ a Google token on web**: the app's signed-in state is the stored Google user in
  localStorage; `getGoogleIdToken()` needs the browser's Firebase session too. They can drift (seen
  on live 2026-12-18: signed in, but every save said "sign in with Google again"). On web,
  `SavePhonePrompt` and `GoogleProfileDialog` now open `GoogleSignInDialog` in place and retry once
  (`signInOnExpiry` option on the hooks; native keeps the toast — `isNativeGoogleSignIn()`). The
  profile retry is skipped if a different Google account was chosen (never write IC/address to it).
- **Donation donor info is required** (2026-12-18, user request): email or phone, at least one, on
  `DonationPage` and `QuickDonation`, because they pay through Billplz. No fake phone is sent any more.

Parent: [[index|frontend-conventions/]].
