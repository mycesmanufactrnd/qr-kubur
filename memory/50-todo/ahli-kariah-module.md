# Ahli Kariah module — what's left

## Decision 2026-11-30 (senior, via user) — built the same day

- **`qariahmember` is removed** from the code (entity, router, enum, hooks). Kariah registration is
  back on `deathcharitymember` (`deathCharityMember.registerKariah`); `isapproved` false = pending.
  Backup of the table (3 rows, restore-tested) is outside the repo:
  `Desktop/Intern/qariahmember_backup_2026-11-30.sql` — PII, never commit.
- **Registering requires a Google sign-in.** `registerKariah` takes a required `googleIdToken`,
  verified server-side; it saves the member and, in the same transaction, sets the account's
  `googleuser.icnumber`/`phone` (encrypted), `icnumberhash` and **`deathCharityMemberId`**
  (FK → `deathcharitymember.id`, ON DELETE SET NULL). One account = one member: a second
  registration from a linked account gets `CONFLICT`. The FK is on `googleuser`, so there is still
  no `googleUserId` on `deathcharitymember`.
- **Status lookups**: `checkKariahStatus` (public, IC + mosque → `{ isapproved, mosque{id,name} }`
  or null) and `getMyKariah` (Google token → the linked member's status, name, date, mosque).
  How the UI uses them: [[../20-knowledge/frontend-conventions/kariah-saved-membership|kariah-saved-membership.md]].
- **Staff side**: `getKariahPaginated`, `approveMember`, `delete` use `staffProcedure` (trpc.ts) +
  `resolveScopeOrgIds` (helpers/orgScope.ts): superadmin = all; admin/employee = own organisation
  **plus its direct child organisations** (same rule as `getOrganisations`, keeps the parent-org
  death-notification page working). `delete`/`approveMember` also accept a member whose death
  charity's organisation is in scope (the death-charity page deletes members with no organisation).
- **Device save removed.** The plain-text IC under `kariahRegisteredMember*` is wiped on app load
  (`src/main.jsx`).
- Dropped by the user: first-login "complete registration" popup, Settings profile, kariah PDF.
- Linking members created by an admin (e.g. the 6 local ones) to a Google account: not built.

## Decision 2026-12-01 (senior + user) — family members, built the same day

One Google account (the "Ahli Utama", main member) registers family members as kariah members.

- **Same table**: two nullable columns on `deathcharitymember` — `parentId` (self-FK, ON DELETE SET
  NULL, indexed) and `relationship` (a `FamilyRelation` value). Main member = `parentId` NULL. One
  level only (the main member must have no parent). No new table; `googleuser.deathCharityMemberId`
  still points at the main member only.
- `registerKariah` with `relationship` = family registration: needs the account's main member
  (else `PRECONDITION_FAILED`), max **10** per main member (`FORBIDDEN`), sets
  `parentId`/`relationship`, never touches the `googleuser` columns, skips the one-account `CONFLICT`.
  IC stays unique system-wide (someone registered elsewhere gets "IC number is already
  registered."). Family members may be at another mosque; organisation comes from that mosque and
  its admin approves.
- `getMyKariah` returns the main member + `family` (ordered by `createdat`); with `icnumber`, the one
  matching person (main or family) + `relationship` + `parentName`, else null.
- `deleteMyKariahFamilyMember`: own family member (`parentId` = account's main member) and still
  pending only, else `FORBIDDEN`; also removes that IC's `kariahdevice` rows like the staff delete.
  Approved ones are admin-only.
- Consent checkbox required in family mode (PDPA) — see
  [[../60-compliance/pdpa-malaysia|60-compliance/pdpa-malaysia.md]]. Not stored server-side.
- Count-then-insert for the 10 cap is not locked: two simultaneous requests could make 11
  (registerKariah is rate-limited to 5/min/IP).
- The relationship label map is shared: `FAMILY_RELATION_LABEL_KEYS` in `src/utils/enums.ts` (also
  used by `AddFamilyMemberButton`). The PDF slip takes the Malay text from `ms.json`.

## Held — Reject (for the user/senior to decide)

`deathcharitymember` only has `isapproved`, so a rejection has nowhere to live. Options: (a) Reject
deletes the pending row (person can re-register), (b) no Reject button, (c) add a status column.
Until decided the Reject button is **hidden** on both `ManageQariahRegistration` pages.

## Before deploying to production (blocking for deploy)

- Run `DROP TABLE qariahmember; DROP TYPE qariahmember_status_enum;` on production too, only
  after this code is deployed (take a backup first if it has rows). Locally it is dropped as the
  last step of the 2026-11-30 change.
- Run `backend/src/db/scripts/backfillDeathCharityMemberIcHash.ts` on production: members with an
  `icnumber` but NULL `icnumberhash` are invisible to the status check and the duplicate-IC check
  (locally: 6 filled, 2026-11-30).
- `DATABASE_SYNC=true` adds the 4 `googleuser` columns + FK on startup (seen working locally).

## Outstanding

- `deathCharityMember.update`, `create`, `getPaginated`, `getMemberByDeathCharity` and others are
  still bare `protectedProcedure` (any JWT holder, incl. `google`/`user` roles since the 2026-11-30
  authHelper change). Only the three kariah staff endpoints were moved to `staffProcedure`.
- Admin dashboard "Total Kariah Members" / mobile "Total Ahli Kariah" count all `deathcharitymember`.

## Gaps found while surveying (not fixed, out of scope)

- `KariahDevice.icnumber` is stored **plaintext** (approval pushes match it against the member IC).
- `deathCharityMember.searchByIcNumber` is public and returns full decrypted member records
  (rate-limited only). Still used by admin pages and `User/JenazahEmergencyRequest.jsx`.
- `familyTree.getByGoogleUser`-style lookups take `googleUserId` from client input with no check —
  anyone can read another Google user's family tree by id (`familyTreeRouter.ts:10`). Same
  unverified-id pattern in donation/deathCharityPayment/billplz writes.
- tRPC error responses include server stack traces (seen on the local dev backend).
- `GoogleSignInDialog` signs in with the web SDK popup, but `getGoogleIdToken()` on native reads
  the Capacitor plugin — on the Android app the post-sign-in token may be null (not tested).

## Other orphan `qariah*` tables

`qariahdevice` (1 row) and `qariahdeathnotification` (0 rows) in the local DB have no entity —
leftovers from the July 2026 "Qariah" naming (renamed to Kariah in `e8917d1`).

Parent: [[index|50-todo/]].
