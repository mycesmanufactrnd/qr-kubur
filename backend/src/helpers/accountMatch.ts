/**
 * Which googleuser row a verified sign-in belongs to. Pure (no DB, no
 * Firebase) so the rule can be tested on its own — the DB lookup lives in
 * googleIdToken.ts.
 *
 * The rule (user decision 2026-12-09): one account per email. The account
 * belongs to the sign-in method that created it; the other method is refused
 * for that email until the account is deleted (google.deleteMyAccount).
 */

// Sign-in methods a public account can use, as Firebase names them
// (DecodedIdToken.firebase.sign_in_provider).
export const SIGN_IN_PROVIDERS = ["google.com", "apple.com"] as const;
export type SignInProvider = (typeof SIGN_IN_PROVIDERS)[number];

export const isSignInProvider = (value: unknown): value is SignInProvider =>
  (SIGN_IN_PROVIDERS as readonly unknown[]).includes(value);

// Rows from before 2026-12-09 have no provider: Google was the only sign-in.
export const LEGACY_PROVIDER: SignInProvider = "google.com";

export type VerifiedSignIn = {
  uid: string;
  email: string;
  provider: SignInProvider;
  name?: string;
  picture?: string;
};

export type AccountRow = {
  id: number;
  email?: string | null;
  firebaseuid?: string | null;
  provider?: string | null;
};

export type AccountMatch<T> =
  | { kind: "found"; account: T }
  | { kind: "new" }
  // the email already has an account created with this other provider
  | { kind: "other-provider"; provider: string };

export const matchAccount = <T extends AccountRow>(
  rows: T[],
  signIn: VerifiedSignIn,
): AccountMatch<T> => {
  // The same Firebase user is always the same account, whatever its email or
  // provider now (Firebase decided they are one person).
  const byUid = rows.find((row) => row.firebaseuid === signIn.uid);
  if (byUid) return { kind: "found", account: byUid };

  // Otherwise the email decides. Case-insensitive, an exact match first, then
  // the oldest row, so the choice is stable.
  const email = signIn.email.toLowerCase();
  const byEmail = rows
    .filter((row) => row.email?.toLowerCase() === email)
    .sort(
      (a, b) =>
        Number(b.email === signIn.email) - Number(a.email === signIn.email) ||
        a.id - b.id,
    )[0];
  if (!byEmail) return { kind: "new" };

  const provider = byEmail.provider ?? LEGACY_PROVIDER;
  return provider === signIn.provider
    ? { kind: "found", account: byEmail }
    : { kind: "other-provider", provider };
};

// The CONFLICT message for a refused sign-in. The English text is also the
// i18n key the frontend translates (src/i18n/*.json) — change both together.
export const EMAIL_REGISTERED_WITH_GOOGLE =
  "This email is already registered with Google sign-in. Sign in with Google, or delete that account first (Settings > Edit Profile > Delete Account) to use Apple.";
export const EMAIL_REGISTERED_WITH_APPLE =
  "This email is already registered with Apple sign-in. Sign in with Apple, or delete that account first (Settings > Edit Profile > Delete Account) to use Google.";

export const emailRegisteredMessage = (provider: string) =>
  provider === "apple.com" ? EMAIL_REGISTERED_WITH_APPLE : EMAIL_REGISTERED_WITH_GOOGLE;
