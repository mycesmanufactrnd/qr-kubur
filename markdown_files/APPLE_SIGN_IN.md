# Apple Sign-In + Delete Account: what's done, how to test, what's next

Last updated: 2026-12-09.

The code is done. **The "Sign in with Apple" button stays hidden** until you switch it on
(step 5), so you can deploy now without breaking anything.

---

## 1. What the code does now

### One account per email

The account belongs to the method that created it.

| What the user does | Result |
|---|---|
| Signs in with Google for the first time | New account (as before) |
| Signs in with Apple for the first time | New account |
| Used Google before, now tries Apple **with the same email** | **Blocked**: "This email is already registered with Google sign-in. Sign in with Google, or delete that account first (Settings > Edit Profile > Delete Account) to use Apple." |
| Used Apple before, now tries Google with the same email | **Blocked**, same message with Google and Apple swapped |
| Deleted the Google account, then signs in with Apple using that email | Allowed: a new account |
| Uses Apple's **"Hide My Email"** (`xxxx@privaterelay.appleid.com`) | Allowed: a separate account. We cannot tell it's the same person. Apple's rules forbid blocking hidden emails. |
| Existing Google users | Nothing changes for them. Their next sign-in fills in the new columns automatically. |

### Delete Account

It's in **Settings > Edit Profile > Delete Account**, on web and in the app, for Google and Apple users.

| Deleted | Kept, but no longer linked to the user |
|---|---|
| The account and its saved details (name, phone, address, IC) | Kariah registration (it belongs to the mosque) |
| Saved late family members | Payments and donations (financial records) |
| Devices registered for notifications | Transaction-record links and suggestions |
| The Firebase sign-in user (so the email can switch provider) | |

For Apple users, deleting also disconnects QubuR from their Apple ID, which Apple requires.
Apple asks the user to confirm once more first.

### Where the code is

| Part | File |
|---|---|
| The one-account-per-email rule (no database code, so it can be tested on its own) | `backend/src/helpers/accountMatch.ts` |
| Token check + finding the account | `backend/src/helpers/googleIdToken.ts` |
| Sign-in (Google + Apple) | `backend/src/routers/authRouter.ts` → `loginGoogle` |
| Delete account | `backend/src/routers/googleRouter.ts` → `deleteMyAccount` |
| New DB columns `firebaseuid`, `provider` | `backend/src/db/entities/GoogleUser/GoogleUser.entity.ts` (same `googleuser` table, no new table) |
| Google/Apple sign-in on web + app | `src/utils/firebaseSignIn.ts`, `src/components/SignInButtons.jsx` |
| Delete Account screen | `src/components/DeleteAccountDialog.jsx` (opened from `GoogleProfileDialog.jsx`) |
| The on/off switch | `VITE_APPLE_SIGN_IN_ENABLED` (`docker-compose.yml`, `dockerfiles/frontend.prod.dockerfile`) |
| Local test setup | `firebase.json` (Auth emulator) |

---

## 2. Test it on your own PC (no Apple account needed)

This uses the **Firebase Auth Emulator**: a fake Firebase on your PC. You type any email and pick
"Google" or "Apple", and nothing touches the real Firebase project or real accounts.

It uses the dev Docker stack (`npm run docker:compose:dev`, local Postgres), never production.

### Setup (once)

**a) Start the emulator.** Open a new terminal in the repo folder and keep it running. The first run
downloads `firebase-tools`, which takes a minute.

```bash
npx firebase-tools@latest emulators:start --only auth --project myces-qr-kubur
```

You should see `Auth Emulator ... 0.0.0.0:9099` and an Emulator UI at http://127.0.0.1:4000/auth,
where you can see and delete the fake users. If Windows Firewall asks about Node.js, allow it on
private networks: the backend container needs to reach the emulator.

**b) Point the frontend at the emulator and show the Apple button.** Create a file
`.env.development.local` in the repo root (it's gitignored, and only the dev server reads it, never
a real build):

```
VITE_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
VITE_APPLE_SIGN_IN_ENABLED=true
```

**c) Point the backend at the emulator.** Add this line to `.env.dev`:

```
FIREBASE_AUTH_EMULATOR_HOST=host.docker.internal:9099
```

**d) Restart the dev stack** so both sides pick up the new settings:

```bash
npm run docker:restart:dev
```

Open http://localhost:5174/settings. You should see **Sign in with Google** and
**Sign in with Apple**, plus a small "running in emulator mode" banner at the bottom. That banner is
normal.

### Test checklist

Each sign-in opens an emulator popup. Click **Add new account**, type an email and a name, then
**Sign in**.

- [ ] **A. Google, then Apple with the same email → blocked**
  1. Sign in with Google as `ali@gmail.com`, name `Ali`. You're signed in.
  2. Settings → **Sign out of Google**.
  3. Sign in with Apple and add a new account with the same `ali@gmail.com`.
  4. Expect the red message "This email is already registered with Google sign-in. …"
- [ ] **B. Delete, then switch to Apple**
  1. Sign in with Google (`ali@gmail.com`).
  2. Settings → **Edit Profile** → **Delete Account** → read the warning → **Delete Account**.
  3. Expect "Account deleted". Press **OK** and you're back on the dashboard, signed out.
  4. Check the Emulator UI: the Google user for `ali@gmail.com` is gone.
  5. Sign in with Apple as `ali@gmail.com`. Expect it to work, and Settings now shows **Sign out of Apple**.
- [ ] **C. Apple, then Google with the same email → blocked**, with the message that mentions Apple.
- [ ] **D. Hidden Apple email** `abc123@privaterelay.appleid.com` → signs in as a separate new account
  (expected).
- [ ] **E. Apple user without a name**: sign in with Apple with an empty name. The avatar shows the
  first letter of the email, and you can set the name in Edit Profile.
- [ ] **F. Check the database:**
  ```bash
  npm run docker:psql
  ```
  ```sql
  SELECT id, email, provider, firebaseuid FROM googleuser ORDER BY id DESC LIMIT 5;
  ```
  New rows have `provider` = `google.com` or `apple.com` and a `firebaseuid`.
- [ ] **G. Kariah stays with the mosque**: register as a kariah member, then delete the account. The
  `deathcharitymember` row is still there.
- [ ] **H. Switch the language** to Bahasa Melayu and Arabic. The new messages and buttons are
  translated.

### What the emulator can't test

- The real Apple sign-in page, and the native Apple sheet on iPhone. That needs steps 3–6 below.
- Disconnecting the Apple ID on delete. With the emulator this step fails quietly and the delete
  still goes through, which is the intended behaviour.
- Sign-in inside the Android app. The emulator is wired for the web only; test the app on the real
  Firebase.

### When you're done testing

Stop the emulator (`Ctrl+C`), **delete** the `FIREBASE_AUTH_EMULATOR_HOST` line from `.env.dev` and
the `.env.development.local` file, then run `npm run docker:restart:dev`. While those lines are set,
real Google sign-in does not work on your local stack. The emulator forgets its fake users when it
stops.

---

## 3. Next steps, in order

### Step 1: deploy the code (safe now)

- The Apple button stays hidden (`VITE_APPLE_SIGN_IN_ENABLED` defaults to `false`).
- Database: the 2 new columns on `googleuser` are added automatically when the backend starts,
  because `DATABASE_SYNC=true` is set in both `.env` and `.env.dev`. To check after deploying, run
  `npm run docker:psql`, then `\d googleuser`.
- **Delete Account goes live straight away for Google users.** Google Play also requires this.
  In Play Console go to **App content → Data safety → Data deletion** and give the web link:
  `https://qubur.mycesgroup.com/settings` (sign in → Edit Profile → Delete Account).
- Rebuild the Android app (`npm run bundle:release`) so the app also has Delete Account. The app
  bundles its own copy of the web code.

### Step 2: Apple Developer account (you)

- Join the **Apple Developer Program**: https://developer.apple.com/programs/ (USD 99 a year).
  Enrolling as an *organization* shows the company name in the App Store, but needs a D-U-N-S number.
- You need a **Mac with Xcode** to build the iOS app, or a cloud Mac build service. iOS can't be
  built on Windows.

### Step 3: Apple Developer website (Certificates, Identifiers & Profiles)

1. **Identifiers → App IDs → +**: Bundle ID `com.myces.qubur`, the same as the Android `appId` in
   `capacitor/capacitor.config.json`. Turn on **Sign in with Apple** and **Push Notifications**.
2. **Identifiers → Services IDs → +**: for example `com.myces.qubur.signin`. Turn on
   **Sign in with Apple** → Configure:
   - Primary App ID: `com.myces.qubur`
   - Domains: `myces-qr-kubur.firebaseapp.com`
   - Return URL: `https://myces-qr-kubur.firebaseapp.com/__/auth/handler`
3. **Keys → +**: turn on **Sign in with Apple** (and **Apple Push Notifications service** if you
   want one key for both). Download the `.p8` file. **You can only download it once, so keep it
   safe.** Note the **Key ID**. Your **Team ID** is shown under Membership.
4. Optional: if QubuR ever sends email to users, register the sending domain under **Services →
   Sign in with Apple for Email Communication**. Otherwise mail to `@privaterelay.appleid.com`
   addresses bounces.

### Step 4: Firebase console (project `myces-qr-kubur`)

1. **Authentication → Sign-in method → Add new provider → Apple** → Enable. Fill in the Services ID,
   Team ID, Key ID and the contents of the `.p8` file. Save.
2. **Authentication → Settings → User account linking**: keep **"Link accounts that use the same
   email"** (the default). It matches the one-account-per-email rule. The backend enforces the rule
   anyway.
3. **Authentication → Settings → Authorized domains**: `qubur.mycesgroup.com` and `localhost`
   should already be there, because Google sign-in uses them.
4. **Project settings → Add app → iOS**: bundle ID `com.myces.qubur`. Download
   `GoogleService-Info.plist` for step 6.
5. **Project settings → Cloud Messaging → Apple app configuration**: upload the APNs key (`.p8`,
   Key ID, Team ID). Without it, iPhones get no push notifications.

### Step 5: switch on the Apple button

Add this line to the root `.env`:

```
VITE_APPLE_SIGN_IN_ENABLED=true
```

- **Web**: the Docker build reads it (`docker-compose.yml` passes it in). Rebuild and redeploy the
  frontend.
- **Android**: `npm run bundle:release` reads the same `.env`. Apple sign-in on Android opens an
  Apple web page and needs nothing more than steps 3–4.
- First, test on the live site with a real Apple ID. Then run checklist **A–C** from section 2 for
  real.

### Step 6: iOS app (on the Mac)

```bash
cd capacitor
npm install @capacitor/ios@^8
npx cap add ios
npx cap sync ios
npx cap open ios
```

In Xcode:

- Add `GoogleService-Info.plist` to `App/App` (tick the App target).
- **Signing & Capabilities → +**: Sign in with Apple, Push Notifications, Background Modes (tick
  *Remote notifications*).
- Follow the plugin's iOS setup for Google and Apple. Google sign-in on iOS needs the
  `REVERSED_CLIENT_ID` URL scheme from the plist:
  - https://github.com/capawesome-team/capacitor-firebase/blob/main/packages/authentication/docs/setup-google.md
  - https://github.com/capawesome-team/capacitor-firebase/blob/main/packages/authentication/docs/setup-apple.md
- Add the permission texts to `Info.plist`, or App Store review rejects the app:
  `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`,
  `NSLocationWhenInUseUsageDescription`.
- Run on a real iPhone and test Google sign-in, Apple sign-in, Delete Account (Apple asks to confirm
  again), and push notifications.

### Step 7: before submitting to the App Store

- [ ] The Apple button shows on iOS. **Guideline 4.8**: an app with Google sign-in must also offer
  Apple's.
- [ ] Delete Account works inside the app (**Guideline 5.1.1(v)**). Done in code; test it on the
  iPhone.
- [ ] **Push notifications on iPhone**: `sendPushNotifications` in
  `backend/src/services/firebase.service.ts` was built for web and Android. Check that iPhones get
  them; iOS probably needs an `apns` section in the message.
- [ ] **Wording**: many texts still say "Sign in with Google" or "Please sign in with Google to
  continue.". Reword them to plain "Sign in" in all 3 language files. To find them, run
  `grep -n "Google" src/i18n/en.json`. One example is "Guest Google Sign-In" on the Settings
  sign-in card.
- [ ] **Privacy policy** (`src/pages/Settings/PrivacyPolicy.jsx`): mention Apple sign-in and the
  in-app Delete Account. This is legal text, so get it approved before changing it.
- [ ] App Store Connect → **App Privacy**: declare name, email, phone, address, IC number,
  location, photos and device ID (push token), linked to the user and not used for tracking.

---

## 4. Known limits

- **Hidden email = separate account.** An Apple user who chooses "Hide My Email" gets a different
  account from their Google one. This can't be detected, and Apple's rules don't allow blocking it.
- **Switching provider loses the in-app kariah link.** After deleting, the kariah registration still
  exists at the mosque, but the new account can't register the same IC again ("IC number is already
  registered."), and there's no tool yet for the mosque to link it. Possible future fixes:
  - an admin "link to account" action, or
  - "add Apple to my Google account" (Firebase account linking), which keeps everything without
    deleting.
- **The new account starts empty**: old transaction records and the saved family list aren't moved
  over.
- Not tested with a real Apple ID yet (no Apple Developer account). The Apple parts are written to
  the plugin's and Firebase's published APIs, but they need step 5/6 testing.
