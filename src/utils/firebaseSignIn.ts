// Firebase sign-in for public users — Google, and Apple (added 2026-12-09).
// Gets the Firebase ID token that auth.loginGoogle verifies; the backend
// never sees a raw Google/Apple token. See flow/google-sign-in.md and
// markdown_files/APPLE_SIGN_IN.md.
import { Capacitor } from "@capacitor/core";
import { translate } from "@/utils/translations";

export type SignInProvider = "google.com" | "apple.com";

// Same English text as backend/src/helpers/accountMatch.ts — it is also the
// i18n key, so the backend's CONFLICT message and Firebase's own refusal
// (below) show the same translated sentence.
const EMAIL_REGISTERED_WITH_GOOGLE =
  "This email is already registered with Google sign-in. Sign in with Google, or delete that account first (Settings > Edit Profile > Delete Account) to use Apple.";
const EMAIL_REGISTERED_WITH_APPLE =
  "This email is already registered with Apple sign-in. Sign in with Apple, or delete that account first (Settings > Edit Profile > Delete Account) to use Google.";

// Hidden until the Apple developer account + Firebase Apple provider are set
// up (markdown_files/APPLE_SIGN_IN.md) — otherwise the button would fail.
export const isAppleSignInEnabled = () =>
  import.meta.env.VITE_APPLE_SIGN_IN_ENABLED === "true";

// Same native check as getGoogleIdToken (auth.ts).
export const isNativeApp = () =>
  Capacitor.isNativePlatform() || /wv/i.test(navigator.userAgent);

const nativeAuth = () => {
  const plugin = (window as any).Capacitor?.Plugins?.FirebaseAuthentication;
  if (!plugin) throw new Error("Plugin not available. Run: npx cap sync");
  return plugin;
};

const appleProvider = async () => {
  const { OAuthProvider } = await import("firebase/auth");
  const provider = new OAuthProvider("apple.com");
  // without "email" Apple sends no email, and the backend refuses the sign-in
  provider.addScope("email");
  provider.addScope("name");
  return provider;
};

const CANCEL_CODES = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
]);

/**
 * Signs in to Firebase and returns the ID token for auth.loginGoogle, plus
 * the display name — Apple shares the name only on the very first sign-in and
 * it is not always in the token. Null when the user closed the popup.
 */
export async function signInWithFirebase(
  provider: SignInProvider,
): Promise<{ idToken: string; displayName: string | null } | null> {
  try {
    if (isNativeApp()) {
      const plugin = nativeAuth();
      const result =
        provider === "apple.com"
          ? await plugin.signInWithApple({ scopes: ["email", "name"] })
          : await plugin.signInWithGoogle();
      const { token } = (await plugin.getIdToken()) ?? {};
      if (!token) throw new Error("No Firebase ID token from getIdToken()");
      return { idToken: token, displayName: result?.user?.displayName ?? null };
    }

    const { signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
    const { auth } = await import("@/firebase/firebase");
    const result = await signInWithPopup(
      auth,
      provider === "apple.com" ? await appleProvider() : new GoogleAuthProvider(),
    );
    return {
      idToken: await result.user.getIdToken(),
      displayName: result.user.displayName,
    };
  } catch (e: any) {
    if (CANCEL_CODES.has(e?.code)) return null;
    throw e;
  }
}

/** The message to show for a failed signInWithFirebase. */
export function signInErrorMessage(e: any, provider: SignInProvider): string {
  // Firebase itself refuses a second provider for an email that already has
  // a Firebase user ("one account per email address", the default setting).
  // Only two providers exist, so the existing account uses the other one.
  if (e?.code === "auth/account-exists-with-different-credential") {
    return translate(
      provider === "apple.com" ? EMAIL_REGISTERED_WITH_GOOGLE : EMAIL_REGISTERED_WITH_APPLE,
    );
  }
  return e?.message || String(e);
}

/**
 * Apple requires an app to revoke the user's Apple tokens when they delete
 * their account (App Store Review Guideline 5.1.1(v)). Apple hands out the
 * token only at sign-in, so this asks the user to confirm with Apple once
 * more. Called by useDeleteMyAccount before the account is deleted.
 */
export async function revokeAppleSignIn(): Promise<void> {
  if (isNativeApp()) {
    const plugin = nativeAuth();
    const before = (await plugin.getCurrentUser())?.user?.uid;
    const result = await plugin.signInWithApple({ scopes: ["email", "name"] });
    // never revoke a different Apple ID's token
    if (!before || result?.user?.uid !== before) {
      throw new Error("Signed in with a different Apple ID");
    }
    // iOS returns an authorization code (Auth.revokeToken(withAuthorizationCode:)),
    // Android an access token
    const token = result?.credential?.authorizationCode ?? result?.credential?.accessToken;
    if (!token) throw new Error("No Apple token to revoke");
    await plugin.revokeAccessToken({ token });
    return;
  }

  const { OAuthProvider, reauthenticateWithPopup, revokeAccessToken } =
    await import("firebase/auth");
  const { auth } = await import("@/firebase/firebase");
  if (!auth.currentUser) throw new Error("Not signed in");
  // reauthenticate (not signIn): fails with auth/user-mismatch for another Apple ID
  const result = await reauthenticateWithPopup(auth.currentUser, await appleProvider());
  const accessToken = OAuthProvider.credentialFromResult(result)?.accessToken;
  if (!accessToken) throw new Error("No Apple token to revoke");
  await revokeAccessToken(auth, accessToken);
}

/** Ends the Firebase session (web and native) — after the account is deleted. */
export async function signOutFirebase(): Promise<void> {
  try {
    if (isNativeApp()) {
      await nativeAuth().signOut();
      return;
    }
    const { auth } = await import("@/firebase/firebase");
    await auth.signOut();
  } catch (e) {
    console.error("[auth] Firebase sign-out failed:", e);
  }
}
