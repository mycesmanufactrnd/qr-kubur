# Google (and Apple) Sign-In Flow

## Overview

Sign-in is Firebase-based end-to-end. The frontend gets a **Firebase ID token** (not a raw Google OAuth token) and the backend verifies it with Firebase Admin SDK.

**Since 2026-12-09 the same flow also does Apple sign-in**, and the frontend part lives in one
place: `src/utils/firebaseSignIn.ts` (`signInWithFirebase("google.com" | "apple.com")`), rendered
by `src/components/SignInButtons.jsx`. The Apple button is hidden unless
`VITE_APPLE_SIGN_IN_ENABLED=true`. **One account per email**: an email first used with Google is
refused for Apple (and the reverse) until the account is deleted
(Settings > Edit Profile > Delete Account). Setup steps, local testing and next steps:
`markdown_files/APPLE_SIGN_IN.md`. Steps 2–4 below describe the original Google-only code; the
logic is the same, now in those files.

Two entry paths share the same backend:
- **Web browser** — `signInWithPopup` via Firebase Web SDK
- **Native / Capacitor** — `FirebaseAuthentication` Capacitor plugin

---

## Entry Points (UI)

All of them render `SignInButtons` (Google, + Apple when enabled), which picks the web popup or
the native plugin itself:

| View | File |
|------|------|
| Mobile settings | `src/pages/Mobile/SettingsPage.jsx` |
| Desktop settings | `src/pages/SettingsPage.jsx` |
| "Sign in required" gate (kariah registration, save phone, …) | `src/components/GoogleSignInDialog.jsx` |
| Late family members | `src/pages/User/FamilyTree.jsx` |

The settings pages render it only when no Google/Apple user is stored.

---

## Step-by-Step Flow

### Step 1 — User clicks "Sign in with Google"

**File:** `src/pages/Mobile/SettingsPage.jsx` or `src/pages/SettingsPage.jsx`

**Function:** `handleGoogleSignIn()`

```js
const handleGoogleSignIn = async () => { ... }
```

Branches on `isWebView` (mobile only):
```js
const isWebView = /wv/i.test(navigator.userAgent) || !!window.Capacitor?.isNativePlatform?.();
```

---

### Step 2a — Web browser path

**Dynamic imports (lazy, not in initial bundle):**
```js
const { signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
const { auth } = await import("@/firebase/firebase");
```

**File:** `src/firebase/firebase.ts`

**Imports used in firebase.ts:**
```ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
```

**Exported:**
```ts
export const auth = getAuth(app);
```

**Config (from `VITE_FIREBASE_*` env vars in firebase.ts):**
```ts
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, // myces-qr-kubur.firebaseapp.com
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,   // myces-qr-kubur
  ...
};
```
With `VITE_FIREBASE_AUTH_EMULATOR_HOST` set, the dev server (never a build) connects `auth` to the
Firebase Auth emulator — local testing only, see `markdown_files/APPLE_SIGN_IN.md`.

**Firebase popup opens:**
```js
const result = await signInWithPopup(auth, new GoogleAuthProvider());
```

Firebase handles the Google OAuth popup internally. On success, result contains the signed-in Firebase user.

**Get Firebase ID token:**
```js
const firebaseIdToken = await result.user.getIdToken();
```

This is a short-lived JWT issued by Firebase (not Google directly). `aud` = Firebase project ID.

---

### Step 2b — Native / Capacitor path (mobile only)

```js
const FirebaseAuth = window.Capacitor?.Plugins?.FirebaseAuthentication;
const result = await FirebaseAuth.signInWithGoogle();
const firebaseIdToken = result?.credential?.idToken;
```

Uses the `@capacitor-firebase/authentication` native plugin. The token format is identical to 2a — a Firebase ID token.

---

### Step 3 — Call `login(firebaseIdToken)`

**File:** `src/utils/auth.ts`

**Hook:** `useLoginGoogle()`

**Imports:**
```ts
import { trpc } from "./trpc";
import { useNavigate } from "react-router-dom";
```

**Function:**
```ts
export function useLoginGoogle() {
  const loginGoogleMutation = trpc.auth.loginGoogle.useMutation({
    onSuccess: (data) => {
      setStoredGoogleAuth(data.user);
      navigate(createPageUrl("UserDashboard"));
    },
    onError: (err) => { setError(err.message); },
  });

  const login = (credential: any) => {
    loginGoogleMutation.mutate({ credential });
  };

  return { login, loading, error };
}
```

Sends the Firebase ID token to the backend via tRPC.

---

### Step 4 — Backend: verify Firebase ID token

**File:** `backend/src/routers/authRouter.ts`

**Imports:**
```ts
import { verifyFirebaseIdToken } from "../services/firebase.service.js";
```

**Mutation:**
```ts
loginGoogle: publicProcedure
  .input(z.object({ credential: z.string() }))
  .mutation(async ({ input }) => {
    const decoded = await verifyFirebaseIdToken(input.credential);
    if (!decoded?.email) throw new Error("Invalid Google token");
    const { email, name, picture } = decoded;
    // look up or create GoogleUser in DB
    return { user, message: "Public login successful - no token required" };
  })
```

---

### Step 5 — Firebase Admin verification

**File:** `backend/src/services/firebase.service.ts`

**Imports:**
```ts
import admin from "firebase-admin";
import type { DecodedIdToken } from "firebase-admin/auth";
```

**Initialisation (runs at module load):**
```ts
const initFirebase = () => {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
};
initFirebase();
```

**Function:**
```ts
export const verifyFirebaseIdToken = async (idToken: string): Promise<DecodedIdToken> => {
  return admin.auth().verifyIdToken(idToken);
};
```

Verifies signature, expiry, and that the token belongs to the Firebase project.
Returns `{ email, name, picture, uid, ... }`.

**Since 2026-12-09** `loginGoogle` goes through `verifySignIn` + `findAccount`
(`backend/src/helpers/googleIdToken.ts`): only `google.com`/`apple.com` sign-ins are accepted; the
row is found by `googleuser.firebaseuid` first, then by email (case-insensitive); an email whose
account has the other `provider` gets `CONFLICT` (the rule: `helpers/accountMatch.ts`). New
rows store `firebaseuid` and `provider`; old rows get them filled on their next sign-in.
`resolveGoogleUserFromIdToken` (every token-protected Google-user procedure) uses the same lookup.

---

### Step 6 — Store user, navigate

Back in `useLoginGoogle.onSuccess`:

**File:** `src/utils/auth.ts`

**Function:**
```ts
export function setStoredGoogleAuth(user: any, token?: string | null) {
  localStorage.setItem("googleAuth", JSON.stringify(user));
  sessionStorage.setItem("googleAuth", JSON.stringify(user));
  localStorage.removeItem("googleSignedOut");
}
```

User is stored in `localStorage` and `sessionStorage` under key `googleAuth`.

Navigate → `UserDashboard`.

---

## Environment Variables Used

| Variable | Where | Purpose |
|----------|-------|---------|
| `FIREBASE_SERVICE_ACCOUNT` | `backend/src/services/firebase.service.ts` | Firebase Admin SDK init — used to verify ID tokens AND send FCM push notifications |
| `VITE_FIREBASE_VAPID_KEY` | `src/firebase/firebase.ts` → `initFCM()` | FCM push notification registration (unrelated to sign-in) |
| `VITE_APPLE_SIGN_IN_ENABLED` | `src/utils/firebaseSignIn.ts` | `"true"` shows the Apple button (default hidden) |
| `VITE_FIREBASE_AUTH_EMULATOR_HOST` | `src/firebase/firebase.ts` | Local testing only — dev server talks to the Auth emulator |
| `FIREBASE_AUTH_EMULATOR_HOST` | Firebase Admin SDK (backend) | Local testing only — backend verifies/deletes emulator users |

---

## Files Involved

```
src/
  pages/
    SettingsPage.jsx               ← desktop sign-in UI + handleGoogleSignIn
    Mobile/SettingsPage.jsx        ← mobile sign-in UI + handleGoogleSignIn (+ native branch)
  firebase/
    firebase.ts                    ← Firebase app init, exports auth + messaging
  utils/
    auth.ts                        ← useLoginGoogle hook, setStoredGoogleAuth, getStoredGoogleUser

backend/src/
  routers/authRouter.ts            ← loginGoogle tRPC mutation
  services/firebase.service.ts     ← verifyFirebaseIdToken, Firebase Admin init + FCM
```

---

## Auth State Storage

| Key | Storage | Value |
|-----|---------|-------|
| `googleAuth` | `localStorage` + `sessionStorage` | `{ email, name, picture, id, provider }` (`provider` since 2026-12-09; missing on older sessions = Google) |
| `googleSignedOut` | `localStorage` | `"1"` when explicitly signed out |

Read via `getStoredGoogleUser()` in `src/utils/auth.ts`.
