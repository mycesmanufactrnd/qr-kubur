# Billplz payment flow (active gateway)

Since 2026-10-21 every payment page (`DonationPage`, `TahlilRequestPage`, `DeathCharityUserPayment`,
`OrganisationDetails`, `QuickLink/QuickDonation`, `QuickLink/QuickTahlil`) calls
`trpc.billplz.createBill`. Billplz is the only payment gateway.

One platform-wide Billplz collection (`BILLPLZ_COLLECTION_ID`). Per-recipient bank accounts in
payment config are for manual payout (`billplz.saveTransactionAccount`), not separate gateway
accounts. `db/seeder/gateway/billplzSeeder.ts`
(per-entity API keys) is never called.

## Flow

1. `billplz.createBill` (input incl. `returnTo`) →
   `POST /v3/bills` with `reference_1` = our order no (`DON-…` etc.),
   `redirect_url` = `BILLPLZ_REDIRECT_URL/<returnTo>`.
2. Billplz → `POST /api/payment/billplz/callback` (form-encoded, must be publicly reachable).
3. Payer's browser → `GET /api/payment/billplz/redirect/:returnTo?billplz[id]=…` → backend
   verifies, then 302s to `BILLPLZ_RETURN_URL_*` with `?status_id=1|3&order_id=&billcode=` — the
   query shape the pages parse (`status_id` decoded via `paymentStatus` in `src/utils/enums.ts`).
4. Both 2 and 3 fetch the bill (`GET /v3/bills/:id`, the only way to get `reference_1` back) and
   upsert `OnlineTransaction` by `billcode` (= Billplz bill id). Native polling
   (`src/utils/payment.ts`) uses `billplz.getTransactionStatusByOrderNo`, a DB lookup by order no.

## Receipts (added 2026-12-01)

- `billplz.getReceipt({ orderNo })` — public (guest payers have no session), rate-limited. Returns
  only receipt fields (order no, bill id, transaction id, paid at, amounts in **sen**, purpose,
  recipient name); never payer name/IC/phone/email, so it stays PDPA-safe as a public endpoint.
  `null` unless an `OnlineTransaction` with that order no has `gatewaystatus = "success"`.
- **Order no → record**: the paying page builds the order no (`DON-` DonationPage/QuickDonation,
  `THL-` TahlilRequestPage/QuickTahlil, `DCP-` DeathCharityUserPayment, `QUO-` OrganisationDetails),
  sends it as Billplz `reference_1` (→ `OnlineTransaction.orderno`), and after success saves its own
  row with `referenceno` = the same value. No FK; the prefix picks the table. The record is written
  client-side after the redirect, so the recipient can be briefly missing.
- `OnlineTransactionAccount.bankname` is the **recipient's** payout bank, not the payer's FPX bank;
  Billplz does not give us the payer's bank, and `fpxtransactionid` is never written. Neither is on
  the receipt.
- PDF: `src/components/PDF/PaymentReceipt.ts` (shared layout in `ReceiptTemplate.ts`); button
  `src/components/PaymentReceiptButton.jsx`, on the success screen (`receiptOrderNo` prop of
  `PaymentSuccessfulComponent`, which turns off the auto-redirect) and the status/records dialogs.
- **QR payments get no receipt**: payer → mosque bank directly, never recorded. The QR display shows a
  note telling the payer to keep their banking-app slip.

## Pitfalls

- **X-Signature**: every callback/redirect is HMAC-SHA256 verified (`isValidXSignature`). Redirect
  keys are signed as `billplzid`, `billplzpaid`… (brackets dropped). Sort is plain lowercase
  code-unit order — not `localeCompare`. Verified against the docs example.
- `BILLPLZ_BASE_URL` must end in `/api/v3` (code appends `/bills`).
- Billplz amount is in cents; `OnlineTransaction.orderamount` stores RM.
- Billplz only calls back on payment; a failed attempt is recorded via the redirect instead. A late
  unpaid record never downgrades a `success` row.
- Bill creation fails (422) if `callback_url` is not a valid URL, so in dev `BACKEND_NGROK_URL` must
  be set.
- Prod `.env` is written from the `PROD_ENV_FILE` GitHub secret — Billplz vars must be added there.

Parent: [[index|payments/]].
