# PDPA (Malaysia, Act 709) — Where QubuR Stands

**Not legal advice.** This maps the Personal Data Protection Act 2010's principles to what is
actually implemented in this codebase, verified by reading the code. Where something is uncertain or
unverified, it's marked as a gap in [[../50-todo/pdpa-gaps|50-todo/pdpa-gaps.md]] rather than assumed.

## Why this matters here specifically

QubuR stores, per `DeadPerson` and `DeathCharityMember` alone: **full name, IC (identity card)
number, date of birth, date of death, cause of death, home address, phone number, email, heir
name/phone, GPS coordinates of burial, and photographed documents** (death confirmation, police
report, supporting documents). Cause of death is health-related data — PDPA treats this as more
sensitive than ordinary personal data. `VisitLog`/`Suggestion` also capture visitor IP addresses.

## What's already implemented

### Notice & Choice Principle
`src/pages/Settings/PrivacyPolicy.jsx` is a real, shipped privacy policy page (linked from
Settings on both web and mobile) that:
- names the PDPA 2010 explicitly and lists the principles it claims to follow (General, Notice and
  Choice, Disclosure, Security, Retention, Data Integrity, Access)
- states users can access/correct/delete their data and withdraw consent "by contacting us"
- is paired with `src/pages/Settings/TermsAndConditions.jsx`

This is real, user-facing policy text — treat edits to it as a legal-content change, not just a
copy change (get sign-off before rewording PDPA claims).

### Security Principle — field-level encryption (partial)
`backend/src/helpers/cryptoHelper.ts` implements AES-256-GCM field encryption
(`encryptField`/`decryptField`) plus HMAC-SHA256 search hashing (`hashForSearch`), applied via
TypeORM column transformers. See [[../20-knowledge/security/field-encryption|20-knowledge/security/field-encryption.md]]
for the mechanism and [[../10-architecture/entity-system|10-architecture/entity-system.md]] for the
full table of which columns use it. `backend/src/db/scripts/backfillPdpaEncryption.ts` exists
specifically to retrofit encryption onto previously-plaintext rows — this was a deliberate,
named-as-such PDPA remediation effort, not incidental.

**Currently encrypted**: `DeadPerson.icnumber`/`causeofdeath`,
`DeathCharityMember.icnumber`/`phone`/`email`/`address`,
`GoogleUser.icnumber`/`phone` (2026-11-30, copied from the account's kariah registration; plus
`icnumberhash` and `deathCharityMemberId` FK; `auth.loginGoogle` returns only profile fields so
they never reach the client's stored Google user), `GoogleUser.address` (2026-12-03, `text`), `Quotation.payerphone`/`payeremail`,
`TahlilRequest.requestorphoneno`/`requestoremail`, `Donation.donorphoneno`/`donoremail`.
`GoogleUser.firebaseuid`/`provider` (2026-12-09, Apple sign-in) are deliberately plaintext: a
pseudonymous Firebase uid used for lookup, and the sign-in method (`google.com`/`apple.com`).
`GoogleUser.email` stays plaintext as before; for Apple "Hide My Email" users it is an
`@privaterelay.appleid.com` relay address (still personal data).

**Not yet encrypted** (full list + reasoning per field in
[[../50-todo/pdpa-gaps|50-todo/pdpa-gaps.md]]): `DeadPerson.name`/`heirname`/`heirphoneno`/
`biography`, the three case-document photo URLs on `DeadPerson`/`JenazahCase`, `JenazahCase.details`
(jsonb), `VisitLog.visitorip`, `Suggestion.visitorip`.

### Access control
Role-gated tRPC procedures (`protectedProcedure`/`adminProcedure`/`superAdminProcedure`, see
[[../10-architecture/backend-patterns|10-architecture/backend-patterns.md]]) limit which roles can
read/write PII-bearing routers. Not independently audited per-router in this pass — if adding a new
endpoint that reads `DeadPerson`/`DeathCharityMember` fields, default to `protectedProcedure` or
stricter, never `publicProcedure`, unless the data is intentionally public (e.g. a public grave-lookup
QR flow, which is the app's actual purpose for non-sensitive fields like name/location).

## Confirmed finding: encryption-at-rest does not stop a public endpoint from returning the data

`backend/src/routers/deadpersonRouter.ts`'s `getDeadPersonById` and `getDeadPersonByGraveId` are
`publicProcedure` (no auth, called by the QR-code grave-lookup flow) and return the **full**
`DeadPerson` entity via `findOne`/`find` with no field selection/omission. TypeORM's column
`transformer` decrypts `icnumber` and `causeofdeath` on every read regardless of caller — so these
two public, unauthenticated endpoints currently serve the deceased's **decrypted IC number and cause
of death** to anyone who calls them with a valid id. `graveRouter.ts`'s `getGraveById` /
`getGraveByCoordinates` are also `publicProcedure` and worth the same check for whatever they join in.

This is a field-selection gap, not an encryption-at-rest gap — the DB-level protection is working as
designed, but it doesn't help here because the application layer hands the decrypted value back out.
Fixing it means explicitly selecting only the public-safe fields (name, photo, grave
location/lot, biography) in those two procedures rather than returning the full entity — this is a
real, verified, fixable issue, tracked as the top item in
[[../50-todo/pdpa-gaps|50-todo/pdpa-gaps.md]].

## Public status lookups mask contact details (2026-12-07)

`quotation.getByReferenceNo` and `jenazahCase.getByReferenceNo` (public, rate-limited; Semak Status,
CheckServiceStatus, UserTransactionRecords) return the payer email/phone and heir phone **masked**
(`012-***5798`, `na***@gmail.com`) via `backend/src/helpers/maskContact.ts`. Admin views use the
`...Admin` procedures and still get full values. Still open: `jenazahCase.getByReferenceNo` returns
the deceased's full IC number.

## What's not confirmed implemented (gaps)

Tracked in detail in [[../50-todo/pdpa-gaps|50-todo/pdpa-gaps.md]]:
- No confirmed **retention/deletion policy** for live production data (only backups are pruned, at
  14 days, and that's a DR measure, not a PDPA retention control).
- No confirmed **self-service or admin tooling** for the data-subject access/correction/deletion
  requests the Privacy Policy promises — currently "contact us," manually.
- Uploaded **documents on disk** (`storage_data/`) are not encrypted at rest, only certain DB text
  columns are.
- `FIELD_ENCRYPTION_KEY` backup/escrow process not confirmed.

## Rules for working on this codebase

1. **Any new column storing IC number, name, address, phone, email, date of birth/death,
   cause of death, or similar health-related data is a Red assumption** per
   [[../00-project/00-behaviour-core|00-project/00-behaviour-core.md]] — ask whether it needs
   `encryptField`/`decryptField` before writing the entity, don't silently decide either way.
2. **Never add a new public (`publicProcedure`) endpoint that returns IC number, cause of death,
   address, phone, or email** without an explicit decision that it's meant to be public. Name,
   grave location, and photo of the grave are the fields this app is actually designed to expose
   publicly (QR-code grave lookup) — IC number and cause of death are not.
3. **When adding a feature that touches PII, check whether `PrivacyPolicy.jsx`'s claims still hold**
   (e.g. a new third-party integration that receives personal data should be disclosed there).
4. **Log changes to the field-inventory table above in the same edit** that adds/removes/encrypts a
   PII column — this file drifts fast otherwise.

## Registering someone else's data (kariah family members, 2026-12-01)

A main kariah member's Google account can register up to 10 family members
(`deathcharitymember.parentId`/`relationship`) — so one person submits another person's name, IC,
phone, email and address. Mitigations in place: a **required consent checkbox** in family mode
("I confirm I have this person's permission to register them." — enforced in the UI only, the
consent is **not stored** server-side); the same encrypted columns as any member; the account sees
only status, name, dates and mosque of its family members (never IC/contact back from
`getMyKariah`); it can delete them only while pending. Not done: a stored consent record
(who/when), notifying the family member, and a way for that person to see or remove their own
record. Design: [[../50-todo/ahli-kariah-module|50-todo/ahli-kariah-module.md]].

## Self-service profile correction (2026-12-03)

A Google-signed-in user can view and correct their own `GoogleUser` name, phone, address and IC
from Settings > Account (`google.getMyProfile`/`updateMyProfile`, keyed only by a verified Firebase
ID token — see [[../90-reference/trpc-routers|90-reference/trpc-routers.md]]). This is a partial
answer to the Access/Data Integrity principle for the account's *own* data only. The IC is
read-only (UI and server) once the account is linked to a kariah registration — the kariah record
is corrected by the mosque. `DeathCharityMember` rows are never changed by this flow, so the
account copy and the kariah record can diverge for name/phone/address. Deleting the account: see
the next section.

## Self-service account deletion (2026-12-09)

Settings > Edit Profile > **Delete Account** (`google.deleteMyAccount`, verified Firebase ID token
only) — for Google and Apple accounts; also how a user moves an email between the two (one account
per email, [[../20-knowledge/security/public-sign-in|20-knowledge/security/public-sign-in.md]]).
**Deleted:** the `googleuser` row (name, email, picture, encrypted IC/phone/address), its Firebase
Auth user, `googleuserdevice` push tokens and `familytree` rows (FK CASCADE); Apple accounts also
revoke the app's Apple tokens (best effort). **Kept, unlinked:** `googleuserrecord` and
`suggestion` (FK SET NULL); **not touched:** the mosque's `deathcharitymember` registrations
(incl. family members this account registered) and payment records — the dialog tells the user to
contact the mosque for those. Answers the deletion promise in `PrivacyPolicy.jsx` for the app
account only; the policy text still says "by contacting us" (unchanged — legal copy, needs
sign-off). Still not done: deletion of the mosque-held kariah record by its own subject, and any
retention policy.

**Payer phone is no longer kept on the device (2026-12-07).** The old Settings "Phone Number" card
and the `localStorage.userphoneno` plaintext copy are gone (`main.jsx` deletes any leftover on
start). Payment/request forms pre-fill from the account's `GoogleUser.phone` (encrypted) via
`getMyProfile`, and on submit offer to save a typed number to the account — signing in with
Google first if needed (`components/SavePhonePrompt.jsx`, `useSaveMyPhone`). Not changed:
`SubmitSuggestion.jsx` still keeps its own `suggestion_phoneno` on the device.

## Kariah bulk import and export (2026-12-02)

- **Import**: staff upload a CSV/Excel of other people's name, IC, phone, email and address
  (`POST /api/upload/kariah/bulk`, see [[../90-reference/trpc-routers|90-reference/trpc-routers.md]]);
  saved through the entity so the same columns are encrypted. No consent is recorded per row.
- **Export**: Urus Ahli Kariah (`ManageKariahMember.jsx`, desktop + mobile) exports decrypted IC, phone, email and address to
  Excel/PDF on the admin's device (scoped by `getKariahPaginated`); the file is outside any control
  once downloaded.

## Death charity and claim export (2026-12-03) — unscoped claim list

- Urus Khairat Kematian and Urus Tuntutan Khairat Kematian (desktop) export to Excel/PDF through
  the same `getPaginated` the table uses (`fetchAllDeathCharities`, `fetchAllDeathCharityClaims`).
  Claim export holds deceased names and payout amounts.
- **Unfixed, pre-existing**: `deathCharityClaim.getPaginated` is a plain `protectedProcedure` with
  **no organisation filter and no role check** — any signed-in user can list every org's claims.
  `deathCharity.getPaginated` scopes by a client-sent `organisationId`/`isSuperAdmin`, so a caller
  can send `isSuperAdmin: true`. The export adds no new access; the API already allowed it.

Parent: [[index|60-compliance/]].
