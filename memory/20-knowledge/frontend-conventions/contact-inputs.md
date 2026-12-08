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

Parent: [[index|frontend-conventions/]].
