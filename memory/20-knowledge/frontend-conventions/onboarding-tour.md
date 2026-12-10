# Welcome tour (public users, fresh install) — added 2026-12-07

- **Where**: `UserDashboard` mounts `components/onboarding/AppTour.jsx` — a hand-written spotlight
  (no library; `driver.js` was skipped because its repo had just moved org with a burst of
  releases). Steps point at `data-tour="..."` attributes on the dashboard and the Layout bottom nav.
  Steps whose target is hidden are dropped. The `nav-*` targets exist twice — Layout's bottom bar
  (phones) and `DesktopSidebar` (lg+, see [[desktop-web-layout]]) — and `AppTour`'s `findTarget`
  uses whichever copy is on screen.
- **State** (`utils/onboarding.ts`, localStorage): `onboardingTourPending`, `onboardingTourDone`,
  `onboardingTourStep` (resume id). Finish **and** skip both call `markTourDone()` (counts as seen),
  then the dashboard opens `GoogleSignInDialog` if not signed in.
- **Fresh-install detection**: `queueTourForFreshInstall()` runs in the dashboard's first render,
  before `useFirstInstallPermissions` marks `onboardingPermissionsDone`. Existing users are not
  queued; anyone can replay via Settings → Guides → "Replay app tour" (`restartTour()`).
- **Public only**: skipped when `appUserAuth` (staff/admin login) is in storage.
- **Android**: waits for `ONBOARDING_PERMISSIONS_DONE_EVENT` (fired by
  `markOnboardingPermissionsDone`) so permission dialogs don't cover it. Android back during the
  tour = skip.
- **Demo pages**: Google-gated features (Late Family Members, Suggestion, Enrolled Mosques) open
  `pages/User/TourDemo.jsx?feature=family|suggestion|kariah` while the tour is open — local
  sample data only, no tRPC calls, generic sample names (no IC numbers). Back/"Continue tour"
  returns to the dashboard, which resumes at the stored step.
- **"Show me" on real pages** (added 2026-12-07): tour steps with `demo: realPage(X)` open the
  real page and run its walkthrough — `components/onboarding/pageTours.jsx` (content, keyed by
  page name) + `<PageTour id="X" />` in the page + `data-tour` targets there. State key
  `onboardingPageTour`. Pages: SearchTahlil, GraveService, Favorites, MapView, StatusCheck,
  SearchGrave (QubuR), ScanQR, DonationPage. `sample(X)` = the TourDemo pages. "Next" skips a
  demo; one button label "Show me" (ms "Tunjukkan" — "Cuba demo" was rejected as awkward).
  Steps whose target isn't rendered (empty list, no GPS) are dropped, so "Continue tour" is
  AppTour's `finishLabel`, never a per-step label. Bottom-bar steps don't allow tapping the
  link itself (Layout's Link would navigate without tour state) — the button does it.
- **"?" in page headers**: every page with a walkthrough passes
  `rightAction={<TourHelpButton id="X" />}` to BackNavigation / BackKeyNavigation (QubuR's header
  got a `rightAction` slot for this). Confirm dialog → `pagetour:start` window event → PageTour
  runs in "manual" mode (ends on the page, no navigation). The dashboard's "?" (next to the
  moon button, hidden for staff) confirms, then `restartTour()` + opens the welcome tour.
  New walkthrough page = add its entry to pageTours.jsx + PageTour + TourHelpButton + targets.
  OrganisationDetails (2026-12-08) has a walkthrough reachable only from its "?" (in the hero,
  next to Share, since that page has no BackNavigation).
- **Dummy previews for steps the page can't show**: GraveService's walkthrough ends with two
  target-less steps whose `preview` is sample JSX in pageTours.jsx — `SampleOrgServices` (a made-up
  org with one service ticked) and `QuotationSteps` (details → total incl. maintenance fee →
  location photo → pay, mirroring OrganisationDetails' quotation dialog). OrganisationDetails reuses
  `QuotationSteps`. Keep these in sync if the quotation dialog changes.
- **Dev-server pitfall**: after moving/renaming a `.jsx` file, the Docker dev frontend's
  Tailwind can keep the old path and 500 on `src/index.css` (blank app). `docker restart frontend`.
- **Headless test pitfall**: on a fresh profile, headless Chromium draws no frames while the
  first-install permission prompts are pending (rAF never fires) — happens with the tour off too.
  Seed `onboardingPermissionsDone=1` + `onboardingTourPending=1` to test the tour.

Parent: [[index|frontend-conventions/]].
