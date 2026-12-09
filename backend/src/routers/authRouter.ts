// @ts-nocheck
import { router, publicProcedure, protectedProcedure } from "../trpc.js";
import { rateLimited } from "../middleware/rateLimit.js";
import { z } from "zod";
import { User } from "../db/entities/User.entity.js";
import {
  signAccessToken,
  signRefreshToken,
  rotateTokens,
  verifyToken,
} from "../auth.js";
import { assertRole } from "../helpers/authHelper.js";
import { verifyPassword, hashPassword, isBcryptHash } from "../helpers/passwordHelper.js";
import { AppDataSource } from "../datasource.js";
import {
  DeathCharity,
  GoogleUser,
  Grave,
  Mosque,
  UserDevice,
} from "../db/entities.js";
import { TRPCError } from "@trpc/server";
import { findAccount, verifySignIn } from "../helpers/googleIdToken.js";
import { emailRegisteredMessage } from "../helpers/accountMatch.js";

/**
 * Helper function to set secure httpOnly cookies
 * - accessToken: Short-lived (1d), sent in every request
 * - refreshToken: Long-lived (7d), only used to get new access token
 */
const setCookies = (reply: any, accessToken: string, refreshToken: string) => {
  const isProd = process.env.NODE_ENV === "production";
  const accessExp = Number(process.env.ACCESS_TOKEN_EXPIRY);
  const refreshExp = Number(process.env.REFRESH_TOKEN_EXPIRY);

  reply.setCookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProd, // HTTPS only in production
    sameSite: isProd ? "none" : "lax",
    maxAge: accessExp || 24 * 60 * 60, // 1 day
    // maxAge: 1 * 60, // 1 minute
  });

  reply.setCookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProd, // HTTPS only in production
    sameSite: isProd ? "none" : "lax",
    maxAge: refreshExp || 7 * 24 * 60 * 60, // 7 days
  });
};

export const authRouter = router({
  getClientIp: publicProcedure.query(({ ctx }) => {
    const req = ctx.req;

    const ip =
      req.headers["cf-connecting-ip"] || // Cloudflare
      req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
      req.socket.remoteAddress ||
      "unknown";

    return ip;
  }),

  login: rateLimited(
    8,
    5 * 60 * 1000,
    "Too many login attempts. Please try again in a few minutes.",
  )
    .input(z.object({ username: z.string(), password: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const userRepo = AppDataSource.getRepository(User);

      let clientIp = ctx.req.ip;

      let user = await userRepo.findOne({
        where: { username: input.username },
        relations: [
          "organisation",
          "tahfizcenter",
          "organisation.organisationtype",
        ],
      });

      if (!user) throw new Error("Invalid credentials");
      if (!user.password) throw new Error("No password given");
      if (!user.role) throw new Error("No role given");

      const isValidPassword = await verifyPassword(
        input.password,
        user.password,
      );
      if (!isValidPassword) throw new Error("Invalid credentials");

      if (!isBcryptHash(user.password)) {
        user.password = await hashPassword(input.password);
        await userRepo.save(user);
      }

      const role = user.role;
      assertRole(role);

      const accessToken = signAccessToken({
        id: user.id.toString(),
        role,
      });

      const refreshToken = signRefreshToken({
        id: user.id.toString(),
        role,
      });

      setCookies(ctx.reply, accessToken, refreshToken);

      const { password, organisation, tahfizcenter, ...userWithoutPassword } =
        user;

      return {
        // Clients can use either method: cookies or Bearer header
        accessToken,
        refreshToken,
        clientIp,
        organisation,
        tahfizcenter,
        ...userWithoutPassword,
      };
    }),

  /**
   * New endpoint for token refresh
   * - Takes refresh token
   * - Validates it
   * - Returns new access + refresh tokens (token rotation)
   * - Sets new cookies automatically
   */
  refresh: publicProcedure
    .input(z.object({ refreshToken: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      let refreshToken = input.refreshToken || ctx.req.cookies?.refreshToken;

      if (!refreshToken) {
        throw new Error("No refresh token provided");
      }

      const decoded = verifyToken(refreshToken);

      if (!decoded || decoded.type !== "refresh") {
        throw new Error("Invalid refresh token");
      }

      const userRepo = AppDataSource.getRepository(User);
      const user = await userRepo.findOne({
        where: { id: parseInt(decoded.id) },
        relations: [
          "organisation",
          "tahfizcenter",
          "organisation.organisationtype",
        ],
      });

      if (!user) {
        throw new Error("User not found");
      }

      /**
       * Token rotation - generate new token pair
       * Old refresh token is invalidated, new one must be used next time
       */
      const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
        rotateTokens({
          id: user.id.toString(),
          role: user.role,
        });

      setCookies(ctx.reply, newAccessToken, newRefreshToken);

      const { password, organisation, tahfizcenter, ...userWithoutPassword } =
        user;

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        organisation,
        tahfizcenter,
        ...userWithoutPassword,
      };
    }),

  /**
   * New logout endpoint to clear tokens
   * Clears both accessToken and refreshToken cookies
   */
  logout: publicProcedure.mutation(async ({ ctx }) => {
    ctx.reply.clearCookie("accessToken");
    ctx.reply.clearCookie("refreshToken");
    return { success: true };
  }),

  /**
   * Google or Apple login for public users - NO TOKENS required
   * Returns only user info, no authentication tokens
   * Used for public access/viewing without admin privileges
   *
   * One account per email (helpers/accountMatch.ts): an email first used with
   * Google is refused for Apple (and the reverse) with CONFLICT, until that
   * account is deleted (google.deleteMyAccount).
   */
  loginGoogle: publicProcedure
    .input(
      z.object({
        credential: z.string(),
        // Apple shares the user's name only on the very first sign-in, and it
        // is not always in the ID token — the app passes it along. Only used
        // to fill an empty name; the user can change it in Settings anyway.
        name: z.string().trim().max(100).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const googleUserRepo = AppDataSource.getRepository(GoogleUser);

      // FORBIDDEN, not UNAUTHORIZED: the frontend treats UNAUTHORIZED as an
      // expired *admin* session.
      const signIn = await verifySignIn(input.credential);
      if (!signIn) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Sign-in failed. Please try again." });
      }

      const match = await findAccount(signIn);
      if (match.kind === "other-provider") {
        throw new TRPCError({ code: "CONFLICT", message: emailRegisteredMessage(match.provider) });
      }

      const name = signIn.name || input.name || null;
      let user;
      if (match.kind === "new") {
        user = await googleUserRepo.save(
          googleUserRepo.create({
            email: signIn.email,
            name,
            picture: signIn.picture ?? null,
            firebaseuid: signIn.uid,
            provider: signIn.provider,
          }),
        );
      } else {
        const current = match.account;
        const patch = {
          // only fill an empty name: the user may have edited it in Settings
          // (google.updateMyProfile), and the provider would overwrite it every login
          name: current.name || name,
          picture: signIn.picture ?? current.picture,
          // fills both in on pre-Apple rows; a uid change keeps the account
          // (same email + same provider = same person)
          firebaseuid: signIn.uid,
          provider: current.provider ?? signIn.provider,
        };
        // update, not save: never re-writes the encrypted IC/phone/address
        await googleUserRepo.update({ id: current.id }, patch);
        user = { ...current, ...patch };
      }

      /**
       * No tokens returned for public Google/Apple users
       * Public access only - no auth needed for viewing content
       */
      // Only profile fields: the client keeps this object in localStorage,
      // and googleuser also holds the (decrypted-on-read) kariah IC and phone.
      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          picture: user.picture,
          provider: user.provider,
          createdat: user.createdat,
        },
        message: "Public login successful - no token required",
      };
    }),

  saveUserDeviceToken: protectedProcedure
    .input(
      z.object({
        fcmToken: z.string().min(1),
        platform: z.enum(["web", "android", "ios"]).optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user?.id) throw new Error("Unauthorized");

      const deviceRepo = AppDataSource.getRepository(UserDevice);

      // If this exact token already exists, just ensure it's linked to this user
      const existingByToken = await deviceRepo.findOne({
        where: { fcmToken: input.fcmToken },
      });

      if (existingByToken) {
        existingByToken.user = { id: ctx.user.id } as any;
        if (input.platform) existingByToken.platform = input.platform;
        await deviceRepo.save(existingByToken);
        return { success: true };
      }

      // New token from a new device/browser — create a separate row so all devices get notified
      const device = deviceRepo.create({
        fcmToken: input.fcmToken,
        user: { id: ctx.user.id } as any,
        platform: input.platform ?? null,
      });
      await deviceRepo.save(device);

      return { success: true };
    }),
});
