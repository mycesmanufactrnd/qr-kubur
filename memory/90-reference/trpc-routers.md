# tRPC Routers (Generated)

**Generated from `backend/src/routers/` on 2026-10-12. Regenerate rather than hand-edit** (`ls
backend/src/routers`). Each one is registered as a sub-router in `appRouter.ts` and has a matching
frontend `src/mutations/use<Entity>Mutations.ts` (or the shared `src/hooks/useInventoryMutations.ts`
for the inventory group) per the convention in
[[../10-architecture/frontend-patterns|10-architecture/frontend-patterns.md]].

activityLogsRouter · activityPostRouter · authRouter · billplzRouter · collectionTreeRouter ·
dashboardRouter · deadpersonRouter · deathCharityClaimRouter · deathCharityMemberRouter ·
deathCharityPaymentRouter · deathCharityRouter · donationRouter · familyTreeRouter ·
financialReportRouter · googleRouter · graveMappingRouter · graveRouter · heritageRouter ·
inventoryAuditRouter · inventoryItemRouter · inventoryPackageRouter · inventoryTransactionRouter ·
islamicEventRouter · jenazahCaseRouter · kariahDeviceRouter · kariahNotificationRouter ·
mosqueOrganisationChartRouter · mosqueRouter · ollamaRouter · organisationPaymentConfigRouter ·
organisationRouter · organisationTypeRouter · paymentDistributionRouter · paymentFieldRouter ·
paymentPlatformRouter · permissionRouter · publicRouter · quotationRouter ·
reusableItemGroupRouter · runningNoRouter · suggestionRouter · surahRouter ·
tahfizPaymentConfigRouter · tahfizRouter · tahlilRequestRouter · tempOrganisationRouter ·
usersRouter · visitLogsRouter · waqfProjectRouter

`publicProcedure` (no auth) is used across **32 of the 50 routers**, not just `publicRouter` (which
itself only exposes `getClientIp`). The QR grave-lookup flow's actual public endpoints are
`deadpersonRouter.getDeadPersonById` / `getDeadPersonByGraveId` and `graveRouter.getGraveById` /
`getGraveByCoordinates` — **confirmed to return the full `DeadPerson` entity with no field
selection**, which includes the decrypted `icnumber` and `causeofdeath` (the TypeORM transformer
decrypts on read regardless of caller). See the confirmed finding in
[[../60-compliance/pdpa-malaysia|60-compliance/pdpa-malaysia.md]] before changing or extending any
`publicProcedure` on a PII-bearing router.

`billplz.getReceipt({ orderNo })` (added 2026-12-01) is public and rate-limited (30/min/IP): receipt
fields only, never payer data, `null` unless the payment succeeded. Frontend hook:
`src/mutations/useBillplzMutations.ts`. Details in
[[../20-knowledge/payments/billplz|20-knowledge/payments/billplz.md]].

`deathCharityMember` Google-account kariah procedures (rate-limited, Firebase ID token in the body,
`FORBIDDEN` on a bad token): `registerKariah` (optional `relationship` = register a family member
under the account's main member), `getMyKariah` (main member + `family`), and
`deleteMyKariahFamilyMember({ googleIdToken, id })` (added 2026-12-01 — only the account's own
family member, only while pending). Hooks: kariah section of
`src/mutations/useDeathCharityMemberMutations.ts`. Details in
[[../20-knowledge/frontend-conventions/kariah-saved-membership|kariah-saved-membership.md]].

`google` own-profile procedures (added 2026-12-03, Settings > Account "Edit Profile"; rate-limited,
Firebase ID token in the body, `FORBIDDEN` on a bad token — never a client `googleUserId`):
`getMyProfile({ googleIdToken })` → name, email, picture, phone, address, icnumber, `icLocked`;
`updateMyProfile({ googleIdToken, name, phone?, address?, icnumber? })` (absent = unchanged, `""` =
clear; IC 12 digits after stripping dashes, sets `icnumberhash`). IC lock is server-side: an IC
change on an account with `deathCharityMemberId` is `FORBIDDEN`, and the UPDATE's WHERE repeats
`deathCharityMemberId IS NULL`. Hooks: `src/mutations/useGoogleProfileMutations.ts`; UI:
`src/components/GoogleProfileDialog.jsx`. `auth.loginGoogle` now fills `name` only when empty.
`deleteMyAccount({ googleIdToken })` (added 2026-12-09, Edit Profile > Delete Account, 5/min):
deletes the Firebase user, then the `googleuser` row (FK cascades). Hook `useDeleteMyAccount`;
UI `src/components/DeleteAccountDialog.jsx`.

`auth.loginGoogle({ credential, name? })` since 2026-12-09 accepts Google **and Apple** Firebase
tokens (`FORBIDDEN` for a bad token or another provider), finds the row by `firebaseuid` then
email, returns `CONFLICT` when the email's account uses the other provider, and returns
`provider` with the user. Rule: [[../20-knowledge/security/public-sign-in|20-knowledge/security/public-sign-in.md]].

Not tRPC but kariah PII (added 2026-12-02): `POST /api/upload/kariah/bulk?mosqueId=` in
`backend/src/api/upload.ts` — CSV/Excel import of approved main members, superadmin or staff with an
enabled `kariah_create` permission, mosque must be in `resolveScopeOrgIds`; rows parsed as text
(`raw: true`) because the shared `parseSpreadsheet` turns `010203…` ICs into numbers. Hook:
`useImportKariahMembers`; export pages `getKariahPaginated` via `fetchAllKariahMembers`.

Parent: [[index|90-reference/]].
