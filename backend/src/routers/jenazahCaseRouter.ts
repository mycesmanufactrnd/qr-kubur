// @ts-nocheck
import { publicProcedure, protectedProcedure, router } from "../trpc.js";
import { AppDataSource } from "../datasource.js";
import {
  JenazahCase,
  DeathCharityMember,
  Mosque,
  RunningNo,
  GoogleUserRecord,
} from "../db/entities.js";
import { JenazahCaseStatus } from "../db/enums.js";
import { z } from "zod";
import { sendNotificationFCMToOrganisation } from "../services/firebase.service.js";
import { rateLimited } from "../middleware/rateLimit.js";
import { hashForSearch } from "../helpers/cryptoHelper.js";
import { maskPhone } from "../helpers/maskContact.js";

const sanitizeDetails = (details) => {
  if (!details || typeof details.deceasedIcnumber !== "string") return details;
  return {
    ...details,
    deceasedIcnumber: details.deceasedIcnumber.replace(/-/g, "").trim(),
  };
};

const generateJenazahReferenceNo = async () => {
  const nextRunningNo = await AppDataSource.transaction(async (manager) => {
    let running = await manager.findOne(RunningNo, { where: { id: 1 } });

    if (!running) {
      running = manager.create(RunningNo, {
        donation: 0,
        tahlil: 0,
        quotation: 0,
        deathcharity: 0,
        jenazahcase: 0,
      });
      await manager.save(running);
    }

    running.jenazahcase = (running.jenazahcase || 0) + 1;
    await manager.save(running);

    return running.jenazahcase;
  });

  const year = new Date().getFullYear();
  return `JNZ-${year}-${String(nextRunningNo).padStart(4, "0")}`;
};

const resolveOrganisationIdFromMosque = async (mosqueId) => {
  if (!mosqueId) return null;
  const mosque = await AppDataSource.getRepository(Mosque).findOne({
    where: { id: mosqueId },
    relations: ["organisation"],
  });
  return mosque?.organisation?.id ?? null;
};

export const jenazahCaseRouter = router({
  create: publicProcedure
    .input(
      z.object({
        mosqueId: z.number().optional().nullable(),
        kariahmemberid: z.number().optional().nullable(),
        details: z.record(z.string(), z.any()),
        userremarks: z.string().optional().nullable(),
        adminremarks: z.string().optional().nullable(),
        deathconfirmationphotourl: z.string().optional().nullable(),
        policereportphotourl: z.string().optional().nullable(),
        supportingphotourl: z.string().optional().nullable(),
        autoApprove: z.boolean().optional(),
        googleuserId: z.number().optional().nullable(),
      }),
    )
    .mutation(async ({ input }) => {
      const repo = AppDataSource.getRepository(JenazahCase);
      const approved = input.autoApprove === true;
      const c = repo.create({
        mosqueId: input.mosqueId ?? null,
        kariahmemberid: input.kariahmemberid ?? null,
        details: sanitizeDetails(input.details),
        status: approved ? JenazahCaseStatus.ONGOING : JenazahCaseStatus.PENDING,
        isapproved: approved,
        referenceno: await generateJenazahReferenceNo(),
        userremarks: input.userremarks ?? null,
        adminremarks: input.adminremarks ?? null,
        deathconfirmationphotourl: input.deathconfirmationphotourl ?? null,
        policereportphotourl: input.policereportphotourl ?? null,
        supportingdocphotourl: input.supportingphotourl ?? null,
      });
      const savedCase = await repo.save(c);

      if (input.googleuserId) {
        const recordRepo = AppDataSource.getRepository(GoogleUserRecord);
        const record = recordRepo.create({
          entityname: "jenazahcase",
          entityid: savedCase.id,
          referenceno: savedCase.referenceno,
          status: savedCase.status,
          googleuser: { id: input.googleuserId },
        });
        await recordRepo.save(record);
      }

      const organisationId = await resolveOrganisationIdFromMosque(
        input.mosqueId,
      );
      
      if (organisationId) {
        if (approved) {
          await sendNotificationFCMToOrganisation({
            organisationId,
            event: "jenazahcase_approved",
            inputData: { deceasedFullname: savedCase.details?.deceasedFullname },
            roles: ["admin", "employee"],
          });
        } else {
          await sendNotificationFCMToOrganisation({
            organisationId,
            event: "jenazahcase_created",
            inputData: {},
            roles: ["admin"],
          });
        }
      }

      return savedCase;
    }),

  getPaginated: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).default(10),
        status: z.string().optional(),
        mosqueId: z.number().optional(),
        search: z.string().optional(),
        referenceno: z.string().optional(),
        currentUserOrganisation: z.number().optional().nullable(),
        isSuperAdmin: z.boolean().optional().default(false),
      }),
    )
    .query(async ({ input }) => {
      const {
        page,
        pageSize,
        status,
        mosqueId,
        search,
        referenceno,
        currentUserOrganisation,
        isSuperAdmin,
      } = input;
      const repo = AppDataSource.getRepository(JenazahCase);
      const query = repo
        .createQueryBuilder("jenazahcase")
        .leftJoinAndSelect("jenazahcase.mosque", "mosque");

      if (!isSuperAdmin) {
        if (!currentUserOrganisation) return { items: [], total: 0 };
        query.andWhere("mosque.organisationId = :orgId", {
          orgId: currentUserOrganisation,
        });
      }

      if (status) {
        query.andWhere("jenazahcase.status = :status", { status });
      }

      if (mosqueId) {
        query.andWhere("jenazahcase.mosqueId = :mosqueId", { mosqueId });
      }

      if (search) {
        query.andWhere(
          "(jenazahcase.details->>'deceasedFullname' ILIKE :search OR jenazahcase.details->>'deceasedIcnumber' ILIKE :search)",
          { search: `%${search}%` },
        );
      }
      
      if (referenceno) {
        query.andWhere("jenazahcase.referenceno ILIKE :referenceno", {
          referenceno: `%${referenceno}%`,
        });
      }

      const [items, total] = await query
        .orderBy("jenazahcase.createdat", "DESC")
        .skip((page - 1) * pageSize)
        .take(pageSize)
        .getManyAndCount();

      return { items, total };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        mosqueId: z.number().optional().nullable(),
        details: z.record(z.string(), z.any()),
        adminremarks: z.string().optional().nullable(),
        deathconfirmationphotourl: z.string().optional().nullable(),
        policereportphotourl: z.string().optional().nullable(),
        supportingphotourl: z.string().optional().nullable(),
      }),
    )
    .mutation(async ({ input }) => {
      const repo = AppDataSource.getRepository(JenazahCase);
      const c = await repo.findOneByOrFail({ id: input.id });
      if (input.mosqueId !== undefined) c.mosqueId = input.mosqueId ?? null;
      c.details = sanitizeDetails(input.details);
      if (input.adminremarks !== undefined) c.adminremarks = input.adminremarks ?? null;
      if (input.deathconfirmationphotourl !== undefined)
        c.deathconfirmationphotourl = input.deathconfirmationphotourl ?? null;
      if (input.policereportphotourl !== undefined)
        c.policereportphotourl = input.policereportphotourl ?? null;
      if (input.supportingphotourl !== undefined)
        c.supportingdocphotourl = input.supportingphotourl ?? null;
      return await repo.save(c);
    }),

  addToKariah: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        icnumberOverride: z.string().optional(),
        resolution: z.enum(["replace"]).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const caseRepo = AppDataSource.getRepository(JenazahCase);
      const memberRepo = AppDataSource.getRepository(DeathCharityMember);

      const c = await caseRepo.findOneByOrFail({ id: input.id });
      const d = c.details ?? {};
      const icRaw = (input.icnumberOverride ?? d.deceasedIcnumber ?? "")
        .replace(/-/g, "")
        .trim();
      const incomingFullname = (d.deceasedFullname ?? "").trim();

      // Resolve organisation through the mosque relation
      let organisation = null;
      if (c.mosqueId) {
        const mosque = await AppDataSource.getRepository(Mosque).findOne({
          where: { id: c.mosqueId },
          relations: ["organisation"],
        });
        organisation = mosque?.organisation ?? null;
      }

      const existingMember = icRaw
        ? await memberRepo.findOneBy({ icnumberhash: hashForSearch(icRaw) })
        : null;

      if (existingMember && input.resolution !== "replace") {
        const sameName =
          existingMember.fullname?.trim().toLowerCase() ===
          incomingFullname.toLowerCase();
        if (!sameName) {
          return {
            status: "conflict" as const,
            existingMember: {
              id: existingMember.id,
              fullname: existingMember.fullname,
              icnumber: existingMember.icnumber,
            },
            incomingFullname,
            icnumber: icRaw,
          };
        }
      }

      let member = existingMember;
      if (existingMember) {
        if (input.resolution === "replace") {
          memberRepo.merge(existingMember, {
            fullname: incomingFullname,
            icnumber: icRaw,
            phone: d.deceasedPhone || null,
            email: d.deceasedEmail || null,
            address: d.deceasedAddress || null,
            isdeceased: true,
            mosqueId: c.mosqueId ?? null,
            organisation: organisation ?? null,
            isapproved: true,
          });
          member = await memberRepo.save(existingMember);
        }
      } else {
        const newMember = memberRepo.create({
          fullname: incomingFullname,
          icnumber: icRaw,
          phone: d.deceasedPhone || null,
          email: d.deceasedEmail || null,
          address: d.deceasedAddress || null,
          isdeceased: true,
          mosqueId: c.mosqueId ?? null,
          organisation: organisation ?? undefined,
          isapproved: true,
        });
        member = await memberRepo.save(newMember);
      }

      if (input.icnumberOverride) {
        c.details = { ...d, deceasedIcnumber: icRaw };
      }
      c.kariahmemberid = member?.id ?? null;
      c.addedtokariah = true;
      const savedCase = await caseRepo.save(c);
      return { status: "success" as const, case: savedCase };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const repo = AppDataSource.getRepository(JenazahCase);
      await repo.delete(input.id);
      return { success: true };
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum([
          JenazahCaseStatus.PENDING,
          JenazahCaseStatus.ONGOING,
          JenazahCaseStatus.CLOSED,
          JenazahCaseStatus.REJECTED,
        ]),
        adminremarks: z.string().optional().nullable(),
      }),
    )
    .mutation(async ({ input }) => {
      const repo = AppDataSource.getRepository(JenazahCase);
      const c = await repo.findOneByOrFail({ id: input.id });
      const wasApproved =
        c.status === JenazahCaseStatus.ONGOING ||
        c.status === JenazahCaseStatus.CLOSED;
      c.status = input.status;
      c.isapproved =
        input.status === JenazahCaseStatus.ONGOING ||
        input.status === JenazahCaseStatus.CLOSED;
      if (input.adminremarks !== undefined) c.adminremarks = input.adminremarks ?? null;
      const savedCase = await repo.save(c);

      if (input.status === JenazahCaseStatus.ONGOING && !wasApproved) {
        const organisationId = await resolveOrganisationIdFromMosque(
          c.mosqueId,
        );
        if (organisationId) {
          await sendNotificationFCMToOrganisation({
            organisationId,
            event: "jenazahcase_approved",
            inputData: { deceasedFullname: c.details?.deceasedFullname },
            roles: ["admin", "employee"],
          });
        }
      }

      return savedCase;
    }),

  notifyPendingReminder: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const repo = AppDataSource.getRepository(JenazahCase);
      const caseRequest = await repo.findOneByOrFail({ id: input.id });

      const organisationId = await resolveOrganisationIdFromMosque(
        caseRequest.mosqueId,
      );

      if (organisationId) {
        await sendNotificationFCMToOrganisation({
          organisationId,
          event: "jenazahcase_pending_reminder",
          inputData: { deceasedFullname: caseRequest.details?.deceasedFullname },
          roles: ["admin"],
        });
      }

      return { success: true };
    }),

  getByReferenceNo: rateLimited(
    20,
    60 * 1000,
    "Too many requests. Please try again shortly.",
  )
    .input(
      z.object({
        referenceno: z.string().optional().nullable(),
      }),
    )
    .query(async ({ input }) => {
      if (!input.referenceno) return null;
      const repo = AppDataSource.getRepository(JenazahCase);
      const jenazahCase = await repo.findOne({
        where: { referenceno: input.referenceno },
        select: {
          id: true,
          referenceno: true,
          status: true,
          details: true,
          adminremarks: true,
          createdat: true,
          mosque: { id: true, name: true, address: true },
        },
        relations: { mosque: true },
      });

      if (!jenazahCase) return null;

      const { deceasedFullname, deceasedIcnumber, heirname, heirphoneno, burialDate } =
        jenazahCase.details ?? {};

      return {
        ...jenazahCase,
        // public lookup by reference no — only a partial phone leaves the server (PDPA)
        details: {
          deceasedFullname,
          deceasedIcnumber,
          heirname,
          heirphoneno: maskPhone(heirphoneno),
          burialDate,
        },
      };
    }),

  getByReferenceNoAdmin: protectedProcedure
    .input(
      z.object({
        referenceno: z.string().optional().nullable(),
      }),
    )
    .query(async ({ input }) => {
      if (!input.referenceno) return null;
      const repo = AppDataSource.getRepository(JenazahCase);
      return await repo.findOne({
        where: { referenceno: input.referenceno },
        relations: ["mosque"],
      });
    }),
});
