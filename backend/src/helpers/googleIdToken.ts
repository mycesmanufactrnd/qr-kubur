import { AppDataSource } from "../datasource.js";
import { GoogleUser } from "../db/entities.js";
import { verifyFirebaseIdToken } from "../services/firebase.service.js";
import {
  isSignInProvider,
  matchAccount,
  type AccountMatch,
  type VerifiedSignIn,
} from "./accountMatch.js";

/**
 * The verified Google or Apple sign-in behind a Firebase ID token, or null
 * (expired, forged or for another Firebase project; no email; or a sign-in
 * method the app does not offer, e.g. anonymous or password).
 */
export const verifySignIn = async (
  idToken?: string | null,
): Promise<VerifiedSignIn | null> => {
  if (!idToken) return null;
  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(idToken);
  } catch {
    return null;
  }
  const provider = decoded?.firebase?.sign_in_provider;
  if (!decoded?.email || !isSignInProvider(provider)) return null;
  return {
    uid: decoded.uid,
    email: decoded.email,
    provider,
    name: decoded.name,
    picture: decoded.picture,
  };
};

// Only the columns sign-in needs — never the encrypted IC/phone/address.
const ACCOUNT_COLUMNS = [
  "u.id",
  "u.email",
  "u.name",
  "u.picture",
  "u.firebaseuid",
  "u.provider",
  "u.deathCharityMemberId",
  "u.createdat",
];

/** The googleuser row for a verified sign-in — rule in accountMatch.ts. */
export const findAccount = async (
  signIn: VerifiedSignIn,
): Promise<AccountMatch<GoogleUser>> => {
  const rows = await AppDataSource.getRepository(GoogleUser)
    .createQueryBuilder("u")
    .select(ACCOUNT_COLUMNS)
    .where("u.firebaseuid = :uid", { uid: signIn.uid })
    .orWhere("LOWER(u.email) = LOWER(:email)", { email: signIn.email })
    .getMany();
  return matchAccount(rows, signIn);
};

/**
 * The googleuser row behind a Firebase ID token. Google/Apple users have no
 * backend session, so the id must come from a verified token (same check as
 * auth.loginGoogle) — never from a client-sent googleUserId, which anyone can
 * point at someone else's account. Invalid token / unknown account / an email
 * registered with the other provider -> null.
 */
export const resolveGoogleUserFromIdToken = async (
  idToken?: string | null,
): Promise<{ id: number; deathCharityMemberId: number | null; uid: string } | null> => {
  const signIn = await verifySignIn(idToken);
  if (!signIn) return null;
  const match = await findAccount(signIn);
  if (match.kind !== "found") return null;
  return {
    id: match.account.id,
    deathCharityMemberId: match.account.deathCharityMemberId ?? null,
    uid: signIn.uid,
  };
};
