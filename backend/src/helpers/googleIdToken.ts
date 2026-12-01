import { AppDataSource } from "../datasource.js";
import { GoogleUser } from "../db/entities.js";
import { verifyFirebaseIdToken } from "../services/firebase.service.js";

/**
 * The googleuser row behind a Firebase ID token. Google users have no backend
 * session, so the id must come from a verified token (same check as
 * auth.loginGoogle) — never from a client-sent googleUserId, which anyone can
 * point at someone else's account. Invalid token / unknown account -> null.
 */
export const resolveGoogleUserFromIdToken = async (
  idToken?: string | null,
): Promise<{ id: number; deathCharityMemberId: number | null } | null> => {
  if (!idToken) return null;
  let email: string | undefined;
  try {
    email = (await verifyFirebaseIdToken(idToken))?.email;
  } catch {
    return null; // expired, forged or for another Firebase project
  }
  if (!email) return null;

  const googleUser = await AppDataSource.getRepository(GoogleUser).findOne({
    where: { email },
    select: { id: true, deathCharityMemberId: true },
  });
  return googleUser
    ? { id: googleUser.id, deathCharityMemberId: googleUser.deathCharityMemberId ?? null }
    : null;
};
