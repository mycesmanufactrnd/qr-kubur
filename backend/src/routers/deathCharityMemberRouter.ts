// @ts-nocheck
import z from "zod";
import { TRPCError } from "@trpc/server";
import {
  protectedProcedure,
  publicProcedure,
  router,
  staffProcedure,
} from "../trpc.js";
import { AppDataSource } from "../datasource.js";
import {
  DeathCharityClaim,
  DeathCharityDependent,
  DeathCharityMember,
  GoogleUser,
  JenazahCase,
  Mosque,
  Organisation,
  KariahDevice,
} from "../db/entities.js";
import { deathCharityMemberSchema } from "../schemas/deathCharityMemberSchema.js";
import { claimFromMemberSchema } from "../schemas/deathCharityClaimSchema.js";
import {
  sendNotificationFCMToOrganisation,
  sendNotificationToKariahDevices,
} from "../services/firebase.service.js";
import { rateLimited } from "../middleware/rateLimit.js";
import { hashForSearch } from "../helpers/cryptoHelper.js";
import { resolveScopeOrgIds } from "../helpers/orgScope.js";
import { resolveGoogleUserFromIdToken } from "../helpers/googleIdToken.js";

const stripIcDashes = (value) =>
  typeof value === "string" ? value.replace(/-/g, "").trim() : value;

// A member the staff user may act on: superadmin = any; otherwise the member's
// organisation (kariah) or its death charity's organisation is in their scope.
const findMemberInScope = async (ctx, id: number) => {
  const orgIds = await resolveScopeOrgIds(ctx);
  const query = AppDataSource.getRepository(DeathCharityMember)
    .createQueryBuilder("member")
    .leftJoinAndSelect("member.mosque", "mosque")
    .leftJoin("member.deathcharity", "deathcharity")
    .where("member.id = :id", { id });
  if (orgIds) {
    query.andWhere(
      "(member.organisationId IN (:...orgIds) OR deathcharity.organisationId IN (:...orgIds))",
      { orgIds },
    );
  }
  const member = await query.getOne();
  if (!member) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Member not found" });
  }
  return member;
};

// FORBIDDEN, not UNAUTHORIZED, for a missing/invalid Google token: the
// frontend's global handler treats UNAUTHORIZED as an expired *admin* session.
const googleSignInRequired = () =>
  new TRPCError({
    code: "FORBIDDEN",
    message: "Please sign in with Google to continue.",
  });

export const deathCharityMemberRouter = router({
  getPaginated: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).default(10),
        filterFullName: z.string().optional(),
        filterIcNumber: z.string().optional(),
        filterDeathCharityId: z.number().optional().nullable(),
        sortField: z.string().optional(),
        sortOrder: z.enum(["ASC", "DESC"]).optional(),
      }),
    )
    .query(async ({ input }) => {
      const {
        page,
        pageSize,
        filterFullName,
        filterIcNumber,
        filterDeathCharityId,
        sortField,
        sortOrder,
      } = input;

      const deathCharityMemberRepo =
        AppDataSource.getRepository(DeathCharityMember);

      const query = deathCharityMemberRepo.createQueryBuilder("member");
      query.innerJoinAndSelect("member.deathcharity", "deathcharity");
      query.leftJoinAndSelect("member.claims", "memberclaims");
      query.leftJoinAndSelect("member.dependents", "dependents");
      query.leftJoinAndSelect("dependents.claims", "dependentsclaims");

      if (filterFullName) {
        query.andWhere("member.fullname ILIKE :fullname", {
          fullname: `%${filterFullName}%`,
        });
      }

      if (filterIcNumber) {
        // icnumber is encrypted at rest — only exact match via icnumberhash
        // is possible, no partial/ILIKE search.
        query.andWhere("member.icnumberhash = :icnumberhash", {
          icnumberhash: hashForSearch(stripIcDashes(filterIcNumber)),
        });
      }

      if (filterDeathCharityId) {
        query.andWhere("deathcharity.id = :deathcharityId", {
          deathcharityId: filterDeathCharityId,
        });
      }

      if (page && pageSize) {
        query.skip((page - 1) * pageSize).take(pageSize);
      }

      const allowedSortFields: Record<string, string> = {
        fullname: "member.fullname",
        createdat: "member.createdat",
      };
      const orderCol =
        (sortField && allowedSortFields[sortField]) || "member.createdat";
      const orderDir = sortOrder === "ASC" ? "ASC" : "DESC";

      const [items, total] = await query
        .orderBy(orderCol, orderDir)
        .getManyAndCount();

      return { items, total };
    }),

  create: protectedProcedure
    .input(deathCharityMemberSchema)
    .mutation(async ({ input }) => {
      const deathCharityMemberRepo =
        AppDataSource.getRepository(DeathCharityMember);

      const icnumber = stripIcDashes(input.icnumber);

      const existing = await deathCharityMemberRepo.findOne({
        where: { icnumberhash: hashForSearch(icnumber) },
      });

      if (existing && !input.allowDuplicateIc) {
        throw new Error("IC number is already registered.");
      }

      const { allowDuplicateIc, ...memberInput } = input;

      const deathCharity = deathCharityMemberRepo.create({
        ...memberInput,
        icnumber,
        isapproved: true,
      });

      return await deathCharityMemberRepo.save(deathCharity);
    }),

  update: protectedProcedure
    .input(z.object({ id: z.number(), data: deathCharityMemberSchema }))
    .mutation(async ({ input }) => {
      const deathCharityMemberRepo =
        AppDataSource.getRepository(DeathCharityMember);
      const deathCharity = await deathCharityMemberRepo.findOneByOrFail({
        id: input.id,
      });

      const cleanedInput = Object.fromEntries(
        Object.entries(input.data).filter(([_, v]) => v !== undefined),
      );

      if (cleanedInput.icnumber !== undefined) {
        cleanedInput.icnumber = stripIcDashes(cleanedInput.icnumber);
      }

      // Auto-derive organisation from mosque when mosque changes
      if (input.data.mosque !== undefined) {
        if (input.data.mosque?.id) {
          const mosqueRepo = AppDataSource.getRepository(Mosque);
          const mosque = await mosqueRepo.findOne({
            where: { id: input.data.mosque.id },
            relations: ["organisation"],
          });
          cleanedInput.organisation = mosque?.organisation ?? null;
        } else {
          cleanedInput.organisation = null;
        }
      }

      deathCharityMemberRepo.merge(deathCharity, cleanedInput);
      return await deathCharityMemberRepo.save(deathCharity);
    }),

  delete: staffProcedure.input(z.number()).mutation(async ({ ctx, input }) => {
    const deathCharityMemberRepo =
      AppDataSource.getRepository(DeathCharityMember);

    const member = await findMemberInScope(ctx, input);

    if (!member.isapproved) {
      // A still-pending registration is being deleted — this is a rejection.
      await sendNotificationToKariahDevices({
        icnumber: member.icnumber,
        notification: {
          title: "Pendaftaran Kariah Ditolak",
          body: `Pendaftaran anda sebagai ahli kariah ${member.mosque?.name ?? ""} tidak diluluskan.`,
        },
      });
      await AppDataSource.getRepository(KariahDevice).delete({
        icnumber: member.icnumber,
      });
    }

    return await deathCharityMemberRepo.delete(input);
  }),

  getMemberByDeathCharity: protectedProcedure
    .input(
      z.object({
        deathcharityId: z.number(),
        isSuperAdmin: z.boolean().default(false),
      }),
    )
    .query(async ({ input }) => {
      const { deathcharityId, isSuperAdmin } = input;

      const memberRepo = AppDataSource.getRepository(DeathCharityMember);

      if (isSuperAdmin) {
        return await memberRepo.find();
      }

      return await memberRepo.find({
        where: {
          deathcharity: {
            id: deathcharityId,
          },
        },
      });
    }),

  searchByDeathCharity: rateLimited(
    20,
    60 * 1000,
    "Too many requests. Please try again shortly.",
  )
    .input(
      z.object({
        deathcharityId: z.number(),
        keyword: z.string().trim().min(1),
        limit: z.number().min(1).max(25).default(10),
      }),
    )
    .query(async ({ input }) => {
      const { deathcharityId, keyword, limit } = input;
      const memberRepo = AppDataSource.getRepository(DeathCharityMember);

      // icnumber is encrypted (non-deterministic ciphertext), so a partial
      // ILIKE match against it is no longer possible — only an exact match
      // against icnumberhash. Full-name search stays a partial ILIKE.
      const icnumberhash = hashForSearch(stripIcDashes(keyword));

      return await memberRepo
        .createQueryBuilder("member")
        .select([
          "member.id",
          "member.fullname",
          "member.icnumber",
          "member.phone",
          "member.email",
        ])
        .leftJoin("member.deathcharity", "deathcharity")
        .where("deathcharity.id = :deathcharityId", { deathcharityId })
        .andWhere(
          "(member.fullname ILIKE :keyword OR member.icnumberhash = :icnumberhash)",
        )
        .setParameter("keyword", `%${keyword}%`)
        .setParameter("icnumberhash", icnumberhash)
        .orderBy("member.fullname", "ASC")
        .take(limit)
        .getMany();
    }),

  getKariahPaginated: staffProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).max(100).default(20),
        filterFullName: z.string().optional().nullable(),
        filterOrganisationId: z.number().optional().nullable(),
        filterMosqueId: z.number().optional().nullable(),
        filterIsDeceased: z.boolean().optional().nullable(),
        filterIsApproved: z.boolean().optional().nullable(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const {
        page,
        pageSize,
        filterFullName,
        filterOrganisationId,
        filterMosqueId,
        filterIsDeceased,
        filterIsApproved,
      } = input;
      const repo = AppDataSource.getRepository(DeathCharityMember);
      const query = repo
        .createQueryBuilder("member")
        .leftJoinAndSelect("member.organisation", "organisation")
        .leftJoinAndSelect("member.mosque", "mosque")
        .leftJoinAndSelect("member.deadperson", "deadperson")
        .leftJoinAndSelect("deadperson.grave", "deadpersongrave")
        .where("member.organisationId IS NOT NULL");

      const orgIds = await resolveScopeOrgIds(ctx);
      if (orgIds) {
        query.andWhere("member.organisationId IN (:...orgIds)", { orgIds });
      }

      if (filterFullName?.trim()) {
        query.andWhere("member.fullname ILIKE :name", {
          name: `%${filterFullName.trim()}%`,
        });
      }
      if (filterOrganisationId) {
        query.andWhere("member.organisationId = :organisationId", {
          organisationId: filterOrganisationId,
        });
      }
      if (filterMosqueId) {
        query.andWhere("member.mosqueId = :mosqueId", {
          mosqueId: filterMosqueId,
        });
      }
      if (filterIsDeceased !== undefined && filterIsDeceased !== null) {
        query.andWhere("member.isdeceased = :isdeceased", {
          isdeceased: filterIsDeceased,
        });
      }
      if (filterIsApproved !== undefined && filterIsApproved !== null) {
        query.andWhere("member.isapproved = :isapproved", {
          isapproved: filterIsApproved,
        });
      }

      query
        .orderBy("member.createdat", "DESC")
        .skip((page - 1) * pageSize)
        .take(pageSize);
      const [items, total] = await query.getManyAndCount();
      return { items, total };
    }),

  getMosquesByState: publicProcedure
    .input(
      z.object({
        state: z.string().optional().nullable(),
        organisationId: z.number().optional().nullable(),
        canArrangeFuneral: z.boolean().optional(),
        hasDeathCharity: z.boolean().optional(),
        hasKariahRegistration: z.boolean().optional(),
      }),
    )
    .query(async ({ input }) => {
      const repo = AppDataSource.getRepository(Mosque);
      const query = repo.createQueryBuilder("mosque");
      if (input.state) {
        query.where("mosque.state = :state", { state: input.state });
      }

      if (input.organisationId) {
        query.andWhere("mosque.organisationId = :orgId", {
          orgId: input.organisationId,
        });
      }

      if (input.canArrangeFuneral) {
        query.andWhere("mosque.canarrangefuneral = true");
      }

      if (input.hasDeathCharity) {
        query.andWhere("mosque.hasdeathcharity = true");
      }

      if (input.hasKariahRegistration) {
        query.andWhere("mosque.haskariahregistration = true");
      }

      return query
        .select(["mosque.id", "mosque.name", "mosque.state", "mosque.address"])
        .orderBy("mosque.name", "ASC")
        .getMany();
    }),

  getOrganisations: publicProcedure
    .input(
      z.object({
        state: z.string().optional().nullable(),
        organisationId: z.number().optional().nullable(),
      }),
    )
    .query(async ({ input }) => {
      const repo = AppDataSource.getRepository(Organisation);
      // Only organisations with mosque management enabled
      const query = repo
        .createQueryBuilder("organisation")
        .where("organisation.canmanagemosque = :can", { can: true });

      if (input.state) {
        query.andWhere(":state = ANY(organisation.states)", {
          state: input.state,
        });
      }

      if (input.organisationId) {
        // Load the relation to check parent vs child — FK column not directly selectable
        const callerOrg = await repo.findOne({
          where: { id: input.organisationId },
          relations: ["parentorganisation"],
        });
        if (!callerOrg?.parentorganisation) {
          // Top-level org: show itself + all direct children
          query.andWhere(
            "(organisation.id = :orgId OR organisation.parentorganisationId = :orgId)",
            { orgId: input.organisationId },
          );
        } else {
          // Child org: show only itself
          query.andWhere("organisation.id = :orgId", {
            orgId: input.organisationId,
          });
        }
      }

      return query
        .select([
          "organisation.id",
          "organisation.name",
          "organisation.states",
          "organisation.address",
          "organisation.deathnotificationtemplate",
        ])
        .orderBy("organisation.name", "ASC")
        .getMany();
    }),

  registerKariah: rateLimited(5, 60 * 1000, "Too many registration attempts. Please try again later.")
    .input(
      z.object({
        fullname: z.string().min(1),
        icnumber: z.string().min(1),
        phone: z.string().optional().nullable(),
        email: z.string().optional().nullable(),
        address: z.string().optional().nullable(),
        mosque: z.object({ id: z.number() }).optional().nullable(),
        // Registering requires a Google sign-in: the member is linked to the
        // account behind this verified Firebase ID token.
        googleIdToken: z.string().min(1),
      }),
    )
    .mutation(async ({ input }) => {
      const googleUser = await resolveGoogleUserFromIdToken(input.googleIdToken);
      if (!googleUser) throw googleSignInRequired();

      const memberRepo = AppDataSource.getRepository(DeathCharityMember);

      const icnumber = stripIcDashes(input.icnumber);

      const existing = await memberRepo.findOne({
        where: { icnumberhash: hashForSearch(icnumber) },
        select: { id: true },
      });

      if (existing) {
        throw new Error("IC number is already registered.");
      }

      // One account = one member (the account holder). A link to a member that
      // was since deleted is already NULL (FK ON DELETE SET NULL).
      if (googleUser.deathCharityMemberId) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This Google account is already registered as a Kariah member.",
        });
      }

      // Auto-derive organisation from mosque
      let organisation = null;
      if (input.mosque?.id) {
        const mosqueRepo = AppDataSource.getRepository(Mosque);
        const mosque = await mosqueRepo.findOne({
          where: { id: input.mosque.id },
          relations: ["organisation"],
        });
        organisation = mosque?.organisation ?? null;
      }

      // member + account link together, so a failure never leaves a
      // registration the account can't see
      await AppDataSource.transaction(async (manager) => {
        const txMemberRepo = manager.getRepository(DeathCharityMember);
        const savedMember = await txMemberRepo.save(
          txMemberRepo.create({
            fullname: input.fullname,
            icnumber,
            phone: input.phone ?? null,
            email: input.email ?? null,
            address: input.address ?? null,
            mosque: input.mosque ?? null,
            organisation,
            isapproved: false,
          }),
        );
        await manager.getRepository(GoogleUser).update(
          { id: googleUser.id },
          {
            icnumber,
            icnumberhash: hashForSearch(icnumber),
            phone: input.phone || null,
            deathCharityMemberId: savedMember.id,
          },
        );
      });

      if (organisation?.id) {
        await sendNotificationFCMToOrganisation({
          organisationId: organisation.id,
          event: "kariah_registered",
          inputData: { fullname: input.fullname },
          roles: ["admin"],
        });
      }

      // nothing about the saved record goes back from this public endpoint
      return { success: true };
    }),

  // Public status check (registration page): ONLY approval status + mosque,
  // never name, IC or contact details. Not searchByIcNumber, which returns
  // full decrypted records.
  checkKariahStatus: rateLimited(20, 60 * 1000, "Too many requests. Please try again shortly.")
    .input(
      z.object({
        icnumber: z.string().trim().min(1),
        mosqueId: z.number(),
      }),
    )
    .query(async ({ input }) => {
      const member = await AppDataSource.getRepository(DeathCharityMember).findOne({
        where: {
          icnumberhash: hashForSearch(stripIcDashes(input.icnumber)),
          mosqueId: input.mosqueId,
        },
        // createdat must be selected for the ORDER BY to work with the join
        select: {
          id: true,
          isapproved: true,
          createdat: true,
          mosque: { id: true, name: true },
        },
        relations: { mosque: true },
        order: { createdat: "DESC" },
      });
      if (!member) return null;

      return {
        isapproved: member.isapproved,
        mosque: member.mosque
          ? { id: member.mosque.id, name: member.mosque.name }
          : null,
      };
    }),

  // The signed-in Google user's own kariah membership (dashboard card,
  // MyKariahMosques, MosqueDetails), via googleuser.deathCharityMemberId.
  // A mutation only so the Firebase token travels in the POST body, not in a
  // GET query string that proxies and access logs keep.
  getMyKariah: rateLimited(20, 60 * 1000, "Too many requests. Please try again shortly.")
    .input(z.object({ googleIdToken: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const googleUser = await resolveGoogleUserFromIdToken(input.googleIdToken);
      if (!googleUser) throw googleSignInRequired();
      if (!googleUser.deathCharityMemberId) return null;

      const member = await AppDataSource.getRepository(DeathCharityMember).findOne({
        where: { id: googleUser.deathCharityMemberId },
        select: {
          id: true,
          fullname: true,
          isapproved: true,
          createdat: true,
          mosque: { id: true, name: true, state: true, photourl: true },
        },
        relations: { mosque: true },
      });
      if (!member) return null;

      return {
        id: member.id,
        fullname: member.fullname,
        isapproved: member.isapproved,
        createdat: member.createdat,
        mosque: member.mosque
          ? {
              id: member.mosque.id,
              name: member.mosque.name,
              state: member.mosque.state,
              photourl: member.mosque.photourl,
            }
          : null,
      };
    }),

  createPublic: publicProcedure
    .input(deathCharityMemberSchema)
    .mutation(async ({ input }) => {
      const memberRepo = AppDataSource.getRepository(DeathCharityMember);
      const deathCharityId = input.deathcharity?.id;

      if (!deathCharityId) {
        throw new Error("Death charity is required.");
      }

      const icnumber = stripIcDashes(input.icnumber || "");

      const existingMember = await memberRepo
        .createQueryBuilder("member")
        .leftJoin("member.deathcharity", "deathcharity")
        .where("deathcharity.id = :deathcharityId", { deathcharityId })
        .andWhere("member.icnumberhash = :icnumberhash", {
          icnumberhash: hashForSearch(icnumber),
        })
        .getOne();

      if (existingMember) {
        return existingMember;
      }

      const payload = {
        ...input,
        fullname: (input.fullname || "").trim(),
        icnumber,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        address: input.address?.trim() || null,
      };

      const member = memberRepo.create(payload);
      return await memberRepo.save(member);
    }),

  getDependentsByMember: protectedProcedure
    .input(
      z.object({
        memberId: z.number(),
        isSuperAdmin: z.boolean().default(false),
      }),
    )
    .query(async ({ input }) => {
      const { memberId, isSuperAdmin } = input;

      const dependentRepo = AppDataSource.getRepository(DeathCharityDependent);

      if (isSuperAdmin) {
        return await dependentRepo.find();
      }

      return await dependentRepo.find({
        where: {
          member: {
            id: memberId,
          },
        },
      });
    }),

  upsertDependents: protectedProcedure
    .input(
      z.object({
        member: z.object({ id: z.number() }).nullable().optional(),
        dependents: z.array(
          z.object({
            id: z.number().optional(),
            fullname: z.string().min(1),
            icnumber: z.string().min(1),
            relationship: z.enum(["spouse", "child"]),
          }),
        ),
      }),
    )
    .mutation(async ({ input }) => {
      const { member, dependents } = input;

      const memberRepo = AppDataSource.getRepository(DeathCharityMember);
      const dependentRepo = AppDataSource.getRepository(DeathCharityDependent);

      const deathCharityMember = await memberRepo.findOne({
        where: { id: member.id },
      });
      if (!deathCharityMember)
        throw new Error("Death charity member not found");

      const existingDependents = await dependentRepo.find({
        where: { member: { id: member.id } },
      });

      for (const dependent of dependents) {
        if (dependent.id) {
          const existing = await dependentRepo.findOneByOrFail({
            id: dependent.id,
          });

          dependentRepo.merge(existing, {
            fullname: dependent.fullname,
            icnumber: stripIcDashes(dependent.icnumber),
            relationship: dependent.relationship,
          });

          await dependentRepo.save(existing);
        } else {
          const entity = dependentRepo.create({
            fullname: dependent.fullname,
            icnumber: stripIcDashes(dependent.icnumber),
            relationship: dependent.relationship,
            member: { id: member.id },
          });
          await dependentRepo.save(entity);
        }
      }

      const idsToKeep = dependents
        .filter((dependent) => dependent.id)
        .map((dependent) => dependent.id);
      const toDelete = existingDependents.filter(
        (existing) => !idsToKeep.includes(existing.id),
      );

      if (toDelete.length > 0) {
        try {
          await dependentRepo.delete(toDelete.map((d) => d.id));
        } catch (error: any) {
          if (error.code === "23503" || error.message.includes("foreign key")) {
            throw new Error(
              "Cannot delete dependent because there are associated claims. Delete claims first.",
            );
          }
          throw error;
        }
      }

      return dependents;
    }),

  approveMember: staffProcedure
    .input(z.number())
    .mutation(async ({ ctx, input }) => {
      const repo = AppDataSource.getRepository(DeathCharityMember);
      const member = await findMemberInScope(ctx, input);

      member.isapproved = true;
      const savedMember = await repo.save(member);

      await AppDataSource.getRepository(KariahDevice).update(
        { icnumber: member.icnumber },
        { isapproved: true },
      );
      await sendNotificationToKariahDevices({
        icnumber: member.icnumber,
        notification: {
          title: "Pendaftaran Kariah Diluluskan",
          body: `Pendaftaran anda sebagai ahli kariah ${member.mosque?.name ?? ""} telah diluluskan.`,
        },
      });

      return savedMember;
    }),

  // Public — IC number is a fixed, guessable format, and this endpoint still
  // returns full member/deadperson/jenazahcase records (shared with several
  // admin pages, so it can't be field-restricted the same way the other
  // lookups above were without a larger public/admin split). Rate-limiting
  // is the interim mitigation until that split happens.
  searchByIcNumber: rateLimited(
    20,
    60 * 1000,
    "Too many requests. Please try again shortly.",
  )
    .input(
      z.object({
        icnumber: z.string(),
        mosqueId: z.number().optional().nullable(),
        searchCase: z.boolean().default(false),
        searchMany: z.boolean().default(false),
      }),
    )
    .query(async ({ input }) => {
      if (!input.icnumber?.trim()) return input.searchMany ? [] : null;

      const icnumber = stripIcDashes(input.icnumber);
      const icnumberhash = hashForSearch(icnumber);

      if (input.searchMany) {
        return await AppDataSource.getRepository(DeathCharityMember).find({
          where: { icnumberhash },
          relations: [
            "mosque",
            "organisation",
            "deadperson",
            "deathcharity",
            "deathcharity.organisation",
          ],
        });
      }

      const member = await AppDataSource.getRepository(DeathCharityMember).findOne({
        where: {
          icnumberhash,
          ...(input.mosqueId ? { mosqueId: input.mosqueId } : {}),
        },
        relations: ["mosque", "organisation", "deadperson"],
      });

      if (!input.searchCase) return member;

      const existingCase = await AppDataSource.getRepository(JenazahCase)
        .createQueryBuilder("caserequest")
        .leftJoinAndSelect("caserequest.mosque", "mosque")
        .where("caserequest.details->>'deceasedIcnumber' = :icnumber", { icnumber })
        .orderBy("caserequest.createdat", "DESC")
        .getOne();

      return { member, existingCase };
    }),

  createClaims: protectedProcedure
    .input(claimFromMemberSchema)
    .mutation(async ({ input }) => {
      const { claims } = input;

      const claimRepo = AppDataSource.getRepository(DeathCharityClaim);
      const claimEntities = claims.map((c) =>
        claimRepo.create({
          deceasedname: c.deceasedname,
          relationship: c.relationship,
          payoutamount: c.payoutamount,
          member: c.member?.id ?? null,
          dependent: c.dependent?.id ?? null,
          deathcharity: c.deathcharity?.id ?? null,
        }),
      );

      return await claimRepo.save(claimEntities);
    }),
});
