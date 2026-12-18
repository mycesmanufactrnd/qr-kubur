# frontend-conventions - Folder Index

- **[[mutation-hooks-pattern|mutation-hooks-pattern.md]]** -> Copy-paste template for adding a new
  entity's `use<Entity>Mutations.ts` file: the query-hook shape, the mutations-hook shape,
  `invalidateAll()`, admin gating, and which existing files to copy from.
- **[[admin-mobile-pattern|admin-mobile-pattern.md]]** -> New admin "Manage" pages need a mobile
  view too: the `useIsNarrow()` desktop/mobile split, `src/pages/Mobile/ManageX.jsx` card-list
  convention, and which existing pages still lack it.
- **[[dialog-custom-animation|dialog-custom-animation.md]]** -> Replacing a Radix dialog's CSS
  animation with a grow-from-origin Web Animation (QR modal), and the ref re-attach flash pitfall.
- **[[kariah-saved-membership|kariah-saved-membership.md]]** -> Ahli Kariah registration on
  `deathcharitymember` (2026-11-30): Google sign-in gate on submit, the narrow public status lookup,
  `getMyKariah` for the user's own card + family members (`?mode=family`), no device save, the org-scoped admin approve page (Reject
  hidden), and the `refetchOnMount` / `UNAUTHORIZED` pitfalls.
- **[[onboarding-tour|onboarding-tour.md]]** -> Fresh-install welcome tour on `UserDashboard`
  (public users only): the localStorage flags, skip = seen, sign-in at the end, `TourDemo` demo
  pages for Google-gated features, the Android permission wait, and a headless-testing pitfall.
- **[[burial-simulations|burial-simulations.md]]** -> Animated step simulations on the Burial
  Guidance page: page wrapper + controlled guide, the shared SVG design system, captions resolved
  from `TABS` by `ref`, the player clock, modesty rules and the qiblah geometry.
- **[[desktop-web-layout|desktop-web-layout.md]]** -> Web/desktop (lg ≥ 1024px) look for user
  pages in the same files: phones must stay pixel-identical, `DesktopSidebar` shell, page widths,
  dark-mode primary/button fixes, Scan QR image upload (zxing pitfall), how to verify.
- **[[app-links-sharing|app-links-sharing.md]]** -> Shared links use the public
  qubur.mycesgroup.com URL (not the app's `https://localhost`), and Android App Links open them in
  the installed app: `toPublicUrl`, `useDeepLinks`, manifest paths, `assetlinks.json` fingerprints.
- **[[contact-inputs|contact-inputs.md]]** -> Phone/email masks + live validity on user pages
  (`contactFormat.js`, `ContactInputs.jsx`, TextInputForm isPhone/isEmail) and the account-phone save
  prompt.

- **[[location-default|location-default.md]]** -> No GPS = Selangor: `DEFAULT_STATE`,
  `listFilters`, no distance, map on the state.

Parent: [[../index|20-knowledge/]].
