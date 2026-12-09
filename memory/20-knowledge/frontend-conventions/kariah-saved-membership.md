# Ahli Kariah registration & status (rebuilt on `deathcharitymember` 2026-11-30)

`User/UserKariahRegistration.jsx` keeps the original layout (user decision 2026-11-26): pick state +
mosque + IC → **Cari**; if not found, the 5-field form (name, IC, phone, email, address) appears.
Step indicator Semak→Daftar (Menunggu→Diluluskan once found); the search card collapses to a
Masjid · Negeri · IC summary after Cari (inputs stay mounted but hidden so the form keeps them).

- **Table**: `deathcharitymember` (`isapproved` false = pending). `qariahmember` was removed
  2026-11-30 — see [[../../50-todo/ahli-kariah-module|50-todo/ahli-kariah-module.md]].
  Hooks: kariah section of `src/mutations/useDeathCharityMemberMutations.ts`
  (`useCheckKariahStatus`, `useKariahMemberMutations`, `useMyKariahMembership`,
  `useGetKariahMemberPaginated`, `kariahStatusOf`).
- **Guest Cari**: `deathCharityMember.checkKariahStatus` — public, rate-limited, returns only
  `{ isapproved, mosque: { id, name } }` or `null`. Never name/IC/contact. Not `searchByIcNumber`.
- **Hantar Pendaftaran needs Google**: no Firebase ID token → `GoogleSignInDialog` opens, the form
  data waits in a ref, and the submit continues in `onLoginSuccess`. `registerKariah` requires the
  token, verifies it, and links the account (`googleuser.deathCharityMemberId`).
- **Family mode** (`?mode=family`, 2026-12-01): the "Tambah Ahli Keluarga" button on
  `MyKariahMosques` opens the same page with a Hubungan select + a required consent checkbox, and
  sends `relationship` to `registerKariah`. The page first checks `useMyKariahMembership` and shows
  sign-in / "register yourself first" / "10 reached" instead of the form when needed.
- **"My" membership** (dashboard "Masjid Berdaftar" card, `User/MyKariahMosques.jsx`, the
  Register/Check-Status button in `MosqueDetails.jsx`): `deathCharityMember.getMyKariah` — a
  mutation so the token is in the POST body, wrapped in `useQuery`. Returns the main membership
  (one account = one main member) with a `family` array, or null. Not signed in → nothing shown.
  Optional `icnumber` input: returns that one person (main or family member, plus `relationship`
  and `parentName`) or null — the IC search card's slip button uses it (`fetchMyKariahForIc`) to
  give the full slip only for the account's own people. `MyKariahMosques` lists the family below
  the main card (slip each; Remove → `deleteMyKariahFamilyMember`, pending only).
- **Nothing is saved on the device** any more. The old "Simpan" feature stored the IC in plain
  text (`kariahRegisteredMember*`); `src/main.jsx` deletes those keys on every app load.
- **`loginGoogle` returns only id/name/email/picture/provider/createdat** — the client stores that
  object in localStorage, and `googleuser` now also holds the (decrypted-on-read) IC and phone.
  Never return the whole `GoogleUser` entity.
- **Deleting the account doesn't free the IC** (2026-12-09): the `deathcharitymember` row stays with
  the mosque, so a new account (e.g. after switching Google → Apple) gets "IC number is already
  registered." — no re-link tool yet. See [[../security/public-sign-in|security/public-sign-in.md]].
- **Admin**: `ManageQariahRegistration` (desktop + `Mobile/`) lists `getKariahPaginated`
  (pending first), Approve → `approveMember`, which sets `approvedat` once (added 2026-12-01; NULL
  for members approved earlier — `updatedat` is not an approval date, any edit moves it; admin
  `create` sets it too). **Reject hidden** (held decision). Scoped
  server-side (`staffProcedure` + `resolveScopeOrgIds`). The admin dashboard tile and
  `KariahRegistrationAlert` read the same list.
- **Pitfall**: the app's global query default is `refetchOnMount: false`; the status hooks set
  `refetchOnMount: true` so an approval shows when the user navigates back.
- **Pitfall**: never throw `UNAUTHORIZED` from a Google-user endpoint — `main.jsx`'s global
  `handleAuthError` treats it as an expired *admin* session (refresh, then `clearSession()`). Use
  `FORBIDDEN`.

Parent: [[index|frontend-conventions/]].
