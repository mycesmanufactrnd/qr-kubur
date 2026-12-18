# Shared links + Android App Links — added 2026-12-18

- **Problem**: inside the Android app the WebView runs at `https://localhost` (Capacitor serves the
  bundled `dist/`), so `window.location.href` is useless to share.
- **Sharing**: every share goes through `shareLink()` in `src/utils/helpers.ts`, which calls
  `toPublicUrl()` — own-page links become `PUBLIC_SITE_URL` (`VITE_APP_URL` or
  `https://qubur.mycesgroup.com`) + lower-cased path + query/hash. Native uses `@capacitor/share`
  (the WebView has no `navigator.share`). Never build a share URL from `window.location` directly.
- **Opening links in the app**: `AndroidManifest.xml` has an `autoVerify` intent-filter for
  `https://qubur.mycesgroup.com` with lower-case path prefixes (`/scanqr`, `/gravedetails`,
  `/deadpersondetails`, `/mosquedetailspage`, `/tahfizdetails`, `/heritagedetails`, `/waqfdetail`,
  `/organisationdetails`). Android matches paths case-sensitively — new shareable pages need a
  prefix there. `src/hooks/useDeepLinks.js` (mounted in `App.jsx`) routes to the link's page on
  cold start (`getLaunchUrl`) and while running (`appUrlOpen`). Not installed → the browser opens it.
- **Verification file**: `public/.well-known/assetlinks.json` (copied to `dist/`) lists the signing
  certificate SHA-256s. It holds the upload key (`capacitor/release-key.jks`); a Play-installed app
  is signed with the **Play App Signing** key, whose SHA-256 must be added from Play Console → App
  integrity → App signing, or verification fails and links keep opening in the browser.
  Must be served as JSON at `https://qubur.mycesgroup.com/.well-known/assetlinks.json` with no
  redirect (nginx falls back to `index.html` for missing files, which also fails verification).
- Manifest changes only reach users with a new Play Store release.

Parent: [[index|frontend-conventions/]].
