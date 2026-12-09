// @ts-nocheck
import z from "zod";
import { publicProcedure, router } from "../trpc.js";
import { GoogleUser, GoogleUserDevice, GoogleUserRecord } from "../db/entities.js";
import { AppDataSource } from "../datasource.js";
import { TRPCError } from "@trpc/server";
import { IsNull } from "typeorm";
import { rateLimited } from "../middleware/rateLimit.js";
import { hashForSearch } from "../helpers/cryptoHelper.js";
import { resolveGoogleUserFromIdToken } from "../helpers/googleIdToken.js";
import { deleteFirebaseUser } from "../services/firebase.service.js";

// FORBIDDEN, not UNAUTHORIZED: the frontend's global handler treats
// UNAUTHORIZED as an expired *admin* session (same as deathCharityMemberRouter).
const googleSignInRequired = () =>
    new TRPCError({ code: "FORBIDDEN", message: "Please sign in with Google to continue." });

const IC_LOCKED_MESSAGE = "Contact your mosque to change your IC number.";

const stripIcDashes = (value: string) => value.replace(/-/g, "").trim();

// Absent = leave unchanged; empty string or null = clear the field.
const optionalText = (max: number) =>
    z.string().trim().max(max).nullable().optional()
        .transform((value) => (value === undefined ? undefined : value || null));

const profileInputSchema = z.object({
    googleIdToken: z.string().min(1),
    name: z.string().trim().min(1).max(100),
    phone: optionalText(20).refine(
        (value) => value == null || /^[0-9+\-\s()]{7,20}$/.test(value),
        "Invalid phone number",
    ),
    address: optionalText(500),
    // Absent = leave unchanged. Dashes allowed; stored as 12 digits.
    icnumber: z.string().trim().max(14).nullable().optional()
        .transform((value) => (value == null ? value : stripIcDashes(value) || null))
        .refine(
            (value) => value == null || /^\d{12}$/.test(value),
            "IC number must be 12 digits",
        ),
});

const PROFILE_SELECT = {
    id: true,
    name: true,
    email: true,
    picture: true,
    phone: true,
    address: true,
    icnumber: true,
    deathCharityMemberId: true,
};

// The account's own profile. icLocked: the account is linked to a kariah
// registration, whose IC only the mosque may change.
const toProfile = (user) => ({
    name: user.name ?? null,
    email: user.email ?? null,
    picture: user.picture ?? null,
    phone: user.phone ?? null,
    address: user.address ?? null,
    icnumber: user.icnumber ?? null,
    icLocked: !!user.deathCharityMemberId,
});

export const googleRouter = router({
    // The signed-in Google user's own profile. A mutation so the ID token
    // travels in the POST body, not the URL (same as getMyKariah).
    getMyProfile: rateLimited(20, 60 * 1000, "Too many requests. Please try again shortly.")
        .input(z.object({ googleIdToken: z.string().min(1) }))
        .mutation(async ({ input }) => {
            const googleUser = await resolveGoogleUserFromIdToken(input.googleIdToken);
            if (!googleUser) throw googleSignInRequired();
            const user = await AppDataSource.getRepository(GoogleUser).findOne({
                where: { id: googleUser.id },
                select: PROFILE_SELECT,
            });
            if (!user) throw googleSignInRequired();
            return toProfile(user);
        }),

    updateMyProfile: rateLimited(10, 60 * 1000, "Too many requests. Please try again shortly.")
        .input(profileInputSchema)
        .mutation(async ({ input }) => {
            const googleUser = await resolveGoogleUserFromIdToken(input.googleIdToken);
            if (!googleUser) throw googleSignInRequired();
            const repo = AppDataSource.getRepository(GoogleUser);
            const current = await repo.findOne({
                where: { id: googleUser.id },
                select: PROFILE_SELECT,
            });
            if (!current) throw googleSignInRequired();

            const patch: Record<string, unknown> = { name: input.name };
            if (input.phone !== undefined) patch.phone = input.phone;
            if (input.address !== undefined) patch.address = input.address;

            const icChanged =
                input.icnumber !== undefined &&
                input.icnumber !== (current.icnumber ? stripIcDashes(current.icnumber) : null);
            if (icChanged) {
                if (current.deathCharityMemberId) {
                    throw new TRPCError({ code: "FORBIDDEN", message: IC_LOCKED_MESSAGE });
                }
                patch.icnumber = input.icnumber;
                patch.icnumberhash = input.icnumber ? hashForSearch(input.icnumber) : null;
            }

            // An IC change only applies while the account is still unlinked —
            // checked again in the WHERE, so a kariah link made after the read
            // above still blocks it.
            const result = await repo.update(
                icChanged ? { id: current.id, deathCharityMemberId: IsNull() } : { id: current.id },
                patch,
            );
            if (!result.affected) {
                throw new TRPCError({ code: "FORBIDDEN", message: IC_LOCKED_MESSAGE });
            }

            return toProfile({ ...current, ...patch });
        }),

    // Settings > Edit Profile > Delete Account — to leave, or to switch the
    // email to the other sign-in method (one account per email, see
    // helpers/accountMatch.ts). Deleted with the googleuser row through its
    // foreign keys: device tokens and saved late family members (CASCADE).
    // Kept but unlinked (SET NULL): transaction records and suggestions. Not
    // touched: what the mosque owns — the kariah registration
    // (deathcharitymember) and payments (onlinetransaction).
    deleteMyAccount: rateLimited(5, 60 * 1000, "Too many requests. Please try again shortly.")
        .input(z.object({ googleIdToken: z.string().min(1) }))
        .mutation(async ({ input }) => {
            const googleUser = await resolveGoogleUserFromIdToken(input.googleIdToken);
            if (!googleUser) throw googleSignInRequired();

            // The Firebase user first: while it exists, Firebase keeps the
            // email tied to the old provider and refuses the other one. If the
            // row delete below fails, signing in again finds the same row
            // (same email + provider), so the user can simply retry.
            await deleteFirebaseUser(googleUser.uid);
            await AppDataSource.getRepository(GoogleUser).delete({ id: googleUser.id });
            return { success: true };
        }),

    create: publicProcedure
        .input(z.object({
            entityname: z.string(),
            entityid: z.number(),
            referenceno: z.string().nullable().optional(),
            status: z.string().nullable().optional(),
            googleuser: z.object({ id: z.number() }),
        }))
        .mutation(async ({ input }) => {
          const userRecordRepo = AppDataSource.getRepository(GoogleUserRecord);
          const record = userRecordRepo.create(input);
          return await userRecordRepo.save(record);
        }),

    saveDeviceToken: publicProcedure
        .input(z.object({
            googleUserId: z.number(),
            fcmGoogleToken: z.string(),
        }))
        .mutation(async ({ input }) => {
            const deviceRepo = AppDataSource.getRepository(GoogleUserDevice);
            const googleUserRepo = AppDataSource.getRepository(GoogleUser);

            const googleUser = await googleUserRepo.findOneBy({ id: input.googleUserId });
            if (!googleUser) throw new Error("Google user not found");

            // If this exact token already exists, just ensure it's linked to this user
            const existingByToken = await deviceRepo.findOneBy({ fcmGoogleToken: input.fcmGoogleToken });
            if (existingByToken) {
                existingByToken.googleuser = googleUser;
                await deviceRepo.save(existingByToken);
                return { success: true };
            }

            // New token from a new device/browser — create a separate row so all devices get notified
            const device = deviceRepo.create({ fcmGoogleToken: input.fcmGoogleToken, googleuser: googleUser });
            await deviceRepo.save(device);

            return { success: true };
        }),

    getTransactionRecords: publicProcedure
        .input(z.object({
            email: z.string().email(),
        }))
        .query(async ({ input }) => {
            const googleUserRepo = AppDataSource.getRepository(GoogleUser);
            const userRecordRepo = AppDataSource.getRepository(GoogleUserRecord);

            const googleUser = await googleUserRepo
                .createQueryBuilder("googleuser")
                .where("LOWER(googleuser.email) = LOWER(:email)", { email: input.email.trim() })
                .getOne();

            if (!googleUser) {
                return [];
            }

            const records = await userRecordRepo.find({
                where: { googleuser: { id: googleUser.id } },
                order: { createdat: "DESC" },
            });

            return records.map((record) => ({
                id: record.id,
                referenceno: record.referenceno,
                entityname: record.entityname,
                createdat: record.createdat,
            }));
        }),
});
