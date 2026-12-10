# Desktop / web layout (lg = 1024px and up) — added 2026-12-09

User pages were phone-first. Wide screens (desktop browsers, tablets held sideways) now get their own
look **in the same page files**, with the phone layout kept pixel-identical.

- **Rule**: below 1024px nothing changes. Desktop styling is only `lg:`/`xl:`/`2xl:` classes,
  `hidden lg:block` desktop-only elements, `contents lg:grid` wrappers (display:contents is
  layout-neutral on phones), CSS inside `@media (min-width: 1024px)`, or `useIsNarrow()`
  (`hooks/useIsNarrow.js`, true below 1024) when JS must differ. No separate Desktop/ folder.
- **Shell** (`Layout.jsx`): user pages get `components/layout/DesktopSidebar.jsx` (`hidden lg:flex`,
  fixed, w-64) and `lg:pl-64`; the bottom bar stays `lg:hidden`. Admin/staff pages
  (`isAdminOnlyPage`, `STAFF_TOOL_PAGE_NAMES`, `Inventory*`) keep the old green top header instead.
  The sidebar's top group is Layout's own `bottomNavItems` (Settings moved to the sidebar foot);
  logo → `UserDashboard`; logged out, the foot button is **"Admin Login"** → `AppUserLogin` (the
  staff/admin login page — public users sign in with Google elsewhere).
- **Page width**: on lg `<main>` has padding but no max-width; each page picks its own
  (`lg:max-w-5xl/6xl mx-auto`). `UserDashboard` styles itself in its `css` string (`@media` blocks).
  `ScanQR.jsx` is the small reference example (lg two-column grid with explicit `lg:col-start-*`).
- **Back button**: `BackNavigation`/`BackKeyNavigation` show a round button + larger title on lg.
- **Dark mode**: `.dark` `--primary` is emerald-600 with white `--primary-foreground` (shadcn's
  default white/near-black left dark text on every `<Button className="bg-emerald-…">`).
  `index.css` also tones down light `hover:bg-*-50/100` tints in dark mode via `:where(.dark)`
  (below any explicit `dark:hover:` class). `ConfirmDialog` with `isMobile` is compact with
  right-aligned buttons on lg, and its Cancel is readable in dark.
- **Scan QR on web**: lg shows "Upload QR Image" beside "Open Camera". The image is decoded in the
  browser (object URL → canvas → `@zxing/library` `QRCodeReader`), never uploaded or stored.
  Pitfall: zxing 0.19's `BrowserQRCodeReader.decodeFromImageUrl` returns NotFound on valid codes —
  decode the canvas directly (`HTMLCanvasElementLuminanceSource` + `HybridBinarizer`).
- **Verifying "phones unchanged"**: screenshot every user page at 390/768 before and after with
  Playwright (freeze animations, block remote images, await fonts) and pixel-compare; also
  classify the git diff so every non-`lg:` hunk gets a human look. Light mode only — `dark:` fixes
  are intended to change phones too.

Related: [[onboarding-tour]] (tour targets exist twice), [[admin-mobile-pattern]] (the opposite
split, for admin pages).

Parent: [[index|frontend-conventions/]].
