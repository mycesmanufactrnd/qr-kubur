// Web Google sign-in (Firebase popup) → Firebase ID token, or null when the user closed
// the popup without signing in.
//
// Firebase only notices a closed popup by polling it, and in Chrome that can hang for a
// long time or forever (the cross-origin popup can't be inspected), leaving the button on
// "Signing in…". So the page getting focus back with no result is also treated as a
// cancel: focus returns to this window when the popup closes. If the user only clicked
// back here and then finishes in the still-open popup, onLateToken gets the token.
const CANCEL_CODES = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/user-cancelled",
]);
const FOCUS_GRACE_MS = 2500; // a successful popup reports back well within this

export async function googlePopupSignIn({ onLateToken } = {}) {
  const { signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
  const { auth } = await import("@/firebase/firebase");

  const signIn = signInWithPopup(auth, new GoogleAuthProvider());
  let gaveUp = false;
  let timer;
  let onFocus;
  const cancelled = new Promise((resolve) => {
    onFocus = () => {
      clearTimeout(timer);
      timer = setTimeout(() => resolve(null), FOCUS_GRACE_MS);
    };
    // opening the popup blurs this window; listen only after that has happened
    setTimeout(() => window.addEventListener("focus", onFocus), 300);
  });

  try {
    const result = await Promise.race([signIn, cancelled]);
    if (!result) {
      gaveUp = true;
      signIn
        .then(async (late) => onLateToken?.(await late.user.getIdToken()))
        .catch(() => {});
      return null;
    }
    return await result.user.getIdToken();
  } catch (e) {
    if (CANCEL_CODES.has(e?.code)) return null;
    throw e;
  } finally {
    clearTimeout(timer);
    window.removeEventListener("focus", onFocus);
    if (!gaveUp) signIn.catch(() => {}); // no unhandled rejection after a cancel
  }
}
