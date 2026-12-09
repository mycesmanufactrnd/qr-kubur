# Apple sign-in launch (code done 2026-12-09)

Code is merged-ready with the Apple button hidden (`VITE_APPLE_SIGN_IN_ENABLED`). The full,
ordered checklist lives in `markdown_files/APPLE_SIGN_IN.md` (authoritative — not copied here):
Apple Developer account, Apple + Firebase console setup, switching the flag on, the iOS project
(needs a Mac), App Store prep. Rule and pitfalls:
[[../20-knowledge/security/public-sign-in|20-knowledge/security/public-sign-in.md]].

Open items that are code, not console work:
- [ ] Reword the many "Sign in with Google" / "Please sign in with Google to continue." strings
  (all 3 locales) before turning the flag on.
- [ ] iOS push: `sendPushNotifications` has no `apns` payload — verify on an iPhone.
- [ ] Decide: re-link a kariah registration to a new account after a Google ↔ Apple switch (admin
  action?) or offer Firebase account linking instead of delete-and-switch.
- [ ] Not yet run end to end: the emulator checklist in the doc (section 2), then real Apple.

Delete this file once Apple sign-in is live and the items above are done.

Parent: [[index|50-todo/]].
