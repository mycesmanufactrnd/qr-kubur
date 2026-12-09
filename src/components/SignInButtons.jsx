// @ts-nocheck
import { useState } from "react";
import { translate } from "@/utils/translations";
import {
  isAppleSignInEnabled,
  signInErrorMessage,
  signInWithFirebase,
} from "@/utils/firebaseSignIn";

export function GoogleIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function AppleIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="currentColor">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

const BUTTON =
  "w-full h-10 flex items-center justify-center gap-2.5 rounded-xl active:scale-95 transition-all text-sm font-medium disabled:opacity-50";
const GOOGLE_STYLE =
  "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200";
// Apple's guidelines: a black button (white in dark mode) with the Apple logo
const APPLE_STYLE =
  "bg-black hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-black";

/**
 * The guest sign-in buttons: Google, plus Apple when VITE_APPLE_SIGN_IN_ENABLED
 * is "true". Gets a Firebase ID token (web popup or the native plugin) and
 * hands it to `login` from the caller's useLoginGoogle(), which decides what
 * happens after. Pass that hook's `loading` and `error` too. onBusyChange
 * (optional) reports while the Google/Apple sign-in itself is open.
 */
export default function SignInButtons({
  login,
  loggingIn,
  loginError,
  onBusyChange,
  className = "",
}) {
  const [busy, setBusy] = useState(null); // provider whose popup is open
  const [lastProvider, setLastProvider] = useState(null);
  const [signInError, setSignInError] = useState("");

  const handleSignIn = async (provider) => {
    setSignInError("");
    setBusy(provider);
    setLastProvider(provider);
    onBusyChange?.(true);
    try {
      const result = await signInWithFirebase(provider);
      if (result) login(result.idToken, result.displayName);
    } catch (e) {
      setSignInError(signInErrorMessage(e, provider));
    } finally {
      setBusy(null);
      onBusyChange?.(false);
    }
  };

  const disabled = loggingIn || !!busy;
  const label = (provider, text) =>
    busy === provider || (loggingIn && lastProvider === provider)
      ? translate("Logging in") + "..."
      : translate(text);
  const error = signInError || loginError;

  return (
    <div className={`space-y-2 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleSignIn("google.com")}
        className={`${BUTTON} ${GOOGLE_STYLE}`}
      >
        <GoogleIcon className="w-4 h-4" />
        {label("google.com", "Sign in with Google")}
      </button>
      {isAppleSignInEnabled() && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleSignIn("apple.com")}
          className={`${BUTTON} ${APPLE_STYLE}`}
        >
          <AppleIcon className="w-4 h-4" />
          {label("apple.com", "Sign in with Apple")}
        </button>
      )}
      {error && (
        <p className="text-xs text-red-500 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-xl p-2.5">
          {error}
        </p>
      )}
    </div>
  );
}
