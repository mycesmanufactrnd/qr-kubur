import { randomUUID } from "crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import path from "path";
import { In } from "typeorm";
import z from "zod";
import { TRPCError } from "@trpc/server";
import type { TokenPayload } from "../auth.js";
import { AppDataSource } from "../datasource.js";
import { Mosque, Permission, User } from "../db/entities.js";
import { resolveScopeOrgIds } from "../helpers/orgScope.js";
import {
  bulkImportDeadPersons,
  bulkImportGraves,
  bulkImportKariahMembers,
  bulkImportMosques,
  bulkImportTahfiz,
  KariahImportRejectedError,
} from "../services/upload.service.js";
import { getStorage } from "../storage/storage.js";
import {
  createStoredFile,
  findStoredFile,
} from "../services/storageMetadata.service.js";
import type { StoredFileUploadedBy } from "../db/entities/StoredFile.entity.js";

// The global onRequest hook in server.ts sets request.user from EITHER the
// Authorization header OR the accessToken cookie. Prefer this over a manual
// header-only re-check so cookie-authenticated (browser) requests work too.
const getAuthenticatedUser = (request: FastifyRequest): TokenPayload | null => {
  if (!request.user || request.user.type === "refresh") return null;
  return request.user;
};

// Verifies a logged-in user isn't uploading a file tagged with someone
// else's organisation/tahfiz center — the `currentUser` multipart field is
// client-supplied, so it can't be trusted on its own for that.
const ensureUploadScopeAllowed = async (
  user: TokenPayload,
  uploadedBy: StoredFileUploadedBy | null,
): Promise<boolean> => {
  if (!uploadedBy) return true;
  if (user.role === "superadmin") return true;
  if (uploadedBy.organisationId == null && uploadedBy.tahfizcenterId == null) {
    return true;
  }

  const currentUser = await AppDataSource.getRepository(User).findOne({
    where: { id: Number(user.id) },
    relations: ["organisation", "tahfizcenter"],
  });

  if (
    uploadedBy.organisationId != null &&
    currentUser?.organisation?.id !== uploadedBy.organisationId
  ) {
    return false;
  }

  if (
    uploadedBy.tahfizcenterId != null &&
    currentUser?.tahfizcenter?.id !== uploadedBy.tahfizcenterId
  ) {
    return false;
  }

  return true;
};

const parseUploadedBy = (
  raw: string | undefined,
): StoredFileUploadedBy | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const id = Number(parsed?.id);
    if (!Number.isFinite(id) || id <= 0) return null;

    const fullname =
      typeof parsed?.fullname === "string"
        ? parsed.fullname
        : typeof parsed?.name === "string"
          ? parsed.name
          : null;

    const organisationIdRaw =
      parsed?.organisationId ?? parsed?.organisation?.id;
    const tahfizcenterIdRaw =
      parsed?.tahfizcenterId ?? parsed?.tahfizcenter?.id;

    const organisationId =
      organisationIdRaw != null ? Number(organisationIdRaw) : null;
    const tahfizcenterId =
      tahfizcenterIdRaw != null ? Number(tahfizcenterIdRaw) : null;

    return {
      id,
      fullname,
      organisationId: Number.isFinite(organisationId) ? organisationId : null,
      tahfizcenterId: Number.isFinite(tahfizcenterId) ? tahfizcenterId : null,
    };
  } catch {
    return null;
  }
};

// Same rule as the admin page's useCrudPermissions("kariah").canCreate, on top
// of staffProcedure's roles: superadmin, or a staff user holding an enabled
// kariah_create permission. Anyone else is refused.
const canImportKariahMembers = async (user: TokenPayload): Promise<boolean> => {
  if (user.role === "superadmin") return true;
  if (user.role !== "admin" && user.role !== "employee") return false;
  const granted = await AppDataSource.getRepository(Permission).count({
    where: { user: { id: Number(user.id) }, slug: "kariah_create", enabled: true },
  });
  return granted > 0;
};

const kariahImportQuerySchema = z.object({
  mosqueId: z.coerce.number().int().positive(),
});

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_UPLOAD_EXTENSION = /\.(jpe?g|png|webp|gif|pdf)$/i;

const PUBLIC_FILE_BUCKETS = new Set([
  "bucket-grave",
  "bucket-dead-person",
  "bucket-mosque",
  "bucket-organisation",
  "bucket-heritage-site",
  "bucket-waqf-project",
  "bucket-tahfiz-center",
  "bucket-activity-storage",
  "bucket-tahlil-request",
  "bucket-organisation-services-proof",
]);

const PUBLIC_UPLOAD_BUCKETS = new Set([
  "bucket-death-confirmation",
  "bucket-police-report",
  "supporting-doc-jenazah-case",
  "bucket-organisation-config",
  "bucket-grave-service-quotation",
]);

export const registerUploadRoutes = (app: FastifyInstance) => {
  app.post(
    "/api/upload/:bucket",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    async (request, reply) => {
      try {
        const { bucket } = request.params as { bucket: string };

        const authedUser = getAuthenticatedUser(request);
        if (!PUBLIC_UPLOAD_BUCKETS.has(bucket) && !authedUser) {
          return reply.status(401).send({ error: "Unauthorized" });
        }

        let currentUserRaw: string | undefined;
        let filename: string | undefined;
        let mimetype: string | undefined;
        let buffer: Buffer | undefined;

        if (request.isMultipart && request.isMultipart()) {
          for await (const part of request.parts()) {
            if (part.type === "field" && part.fieldname === "currentUser") {
              currentUserRaw = String(part.value);
              continue;
            }

            if (part.type === "file" && part.fieldname === "file") {
              filename = part.filename;
              mimetype = part.mimetype;
              buffer = await part.toBuffer();
              continue;
            }

            // Always consume any extra files to avoid stalling multipart parsing.
            if (part.type === "file") {
              await part.toBuffer();
            }
          }
        } else {
          const file = await request.file();
          if (file) {
            filename = file.filename;
            mimetype = file.mimetype;
            buffer = await file.toBuffer();
            const candidate = file.fields?.currentUser;
            if (
              candidate &&
              !Array.isArray(candidate) &&
              (candidate as any).type === "field"
            ) {
              currentUserRaw = String((candidate as any).value);
            }
          }
        }

        if (!filename || !mimetype || !buffer) {
          return reply.status(400).send({ error: "No file uploaded" });
        }

        if (
          !ALLOWED_UPLOAD_MIME_TYPES.has(mimetype) ||
          !ALLOWED_UPLOAD_EXTENSION.test(filename)
        ) {
          return reply.status(400).send({
            error:
              "File type not allowed. Only JPEG, PNG, WEBP, GIF, and PDF files are accepted.",
          });
        }

        const uploadedBy =
          parseUploadedBy(currentUserRaw) ??
          (authedUser?.id ? { id: Number(authedUser.id) } : null);

        if (
          authedUser &&
          !(await ensureUploadScopeAllowed(authedUser, uploadedBy))
        ) {
          return reply.status(403).send({
            error: "You can only upload to your own organisation or tahfiz center",
          });
        }

        console.log(
          "Uploading file:",
          filename,
          mimetype,
          "size:",
          buffer.length,
        );

        const originalBaseName = path
          .basename(filename)
          .replace(/[\\/:*?"<>|]+/g, "_");
        const safeName = `${randomUUID()}-${originalBaseName}`;

        console.log("New name:", safeName);

        const storage = getStorage();
        const result = await storage.putObject({
          bucket,
          key: safeName,
          body: buffer,
          contentType: mimetype,
        });

        const stored = await createStoredFile({
          bucket: result.bucket,
          key: result.key,
          originalName: filename,
          contentType: result.contentType ?? null,
          sizeBytes: result.sizeBytes,
          uploadedBy,
        });

        return reply.send({ file_url: safeName, file_id: stored.id });
      } catch (err: any) {
        console.error("Upload failed:");
        console.error(err);
        return reply
          .status(500)
          .send({ error: err.message || "Upload failed" });
      }
    },
  );

  app.post("/api/upload/graves/bulk", async (request, reply) => {
    try {
      const user = getAuthenticatedUser(request);
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const file = await request.file();
      if (!file) return reply.status(400).send({ error: "No file uploaded" });

      const allowed = [
        "text/csv",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];
      if (
        !allowed.includes(file.mimetype) &&
        !file.filename.match(/\.(csv|xlsx|xls)$/i)
      ) {
        return reply
          .status(400)
          .send({ error: "Only CSV and Excel files are accepted" });
      }

      const chunks: Buffer[] = [];
      for await (const chunk of file.file) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);
      const result = await bulkImportGraves(buffer, Number(user.id));
      return reply.send(result);
    } catch (err: any) {
      console.error("Bulk grave import failed:", err);
      return reply.status(500).send({ error: err.message || "Import failed" });
    }
  });

  app.post("/api/upload/mosques/bulk", async (request, reply) => {
    try {
      const user = getAuthenticatedUser(request);
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const file = await request.file();
      if (!file) return reply.status(400).send({ error: "No file uploaded" });

      const allowed = [
        "text/csv",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];
      if (
        !allowed.includes(file.mimetype) &&
        !file.filename.match(/\.(csv|xlsx|xls)$/i)
      ) {
        return reply
          .status(400)
          .send({ error: "Only CSV and Excel files are accepted" });
      }

      const chunks: Buffer[] = [];
      for await (const chunk of file.file) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);
      const result = await bulkImportMosques(buffer, Number(user.id));
      return reply.send(result);
    } catch (err: any) {
      console.error("Bulk mosque import failed:", err);
      return reply.status(500).send({ error: err.message || "Import failed" });
    }
  });

  app.post("/api/upload/tahfiz/bulk", async (request, reply) => {
    try {
      const user = getAuthenticatedUser(request);
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const file = await request.file();
      if (!file) return reply.status(400).send({ error: "No file uploaded" });

      const allowed = [
        "text/csv",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];
      if (
        !allowed.includes(file.mimetype) &&
        !file.filename.match(/\.(csv|xlsx|xls)$/i)
      ) {
        return reply
          .status(400)
          .send({ error: "Only CSV and Excel files are accepted" });
      }

      const chunks: Buffer[] = [];
      for await (const chunk of file.file) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);
      const result = await bulkImportTahfiz(buffer, Number(user.id));
      return reply.send(result);
    } catch (err: any) {
      console.error("Bulk tahfiz import failed:", err);
      return reply.status(500).send({ error: err.message || "Import failed" });
    }
  });

  app.post("/api/upload/deadpersons/bulk", async (request, reply) => {
    try {
      const user = getAuthenticatedUser(request);
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const file = await request.file();
      if (!file) return reply.status(400).send({ error: "No file uploaded" });

      const allowed = [
        "text/csv",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];
      if (
        !allowed.includes(file.mimetype) &&
        !file.filename.match(/\.(csv|xlsx|xls)$/i)
      ) {
        return reply
          .status(400)
          .send({ error: "Only CSV and Excel files are accepted" });
      }

      const chunks: Buffer[] = [];
      for await (const chunk of file.file) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);
      const result = await bulkImportDeadPersons(buffer, Number(user.id));
      return reply.send(result);
    } catch (err: any) {
      console.error("Bulk dead person import failed:", err);
      return reply.status(500).send({ error: err.message || "Import failed" });
    }
  });

  // Main kariah members for one mosque, imported as approved. The mosque must
  // belong to an organisation in the caller's scope (resolveScopeOrgIds, same
  // as getKariahPaginated); the member gets that organisation.
  app.post("/api/upload/kariah/bulk", async (request, reply) => {
    try {
      const user = getAuthenticatedUser(request);
      if (!user) return reply.status(401).send({ error: "Unauthorized" });
      if (!(await canImportKariahMembers(user))) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const query = kariahImportQuerySchema.safeParse(request.query);
      if (!query.success) {
        return reply.status(400).send({ error: "A valid mosqueId is required" });
      }

      const orgIds = await resolveScopeOrgIds({ user });
      const mosque = await AppDataSource.getRepository(Mosque).findOne({
        where: orgIds
          ? { id: query.data.mosqueId, organisation: { id: In(orgIds) } }
          : { id: query.data.mosqueId },
        relations: ["organisation"],
      });
      // a mosque without an organisation would hide its members from the admin list
      if (!mosque?.organisation) {
        return reply.status(404).send({ error: "Mosque not found" });
      }

      const file = await request.file();
      if (!file) return reply.status(400).send({ error: "No file uploaded" });

      const allowed = [
        "text/csv",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];
      if (
        !allowed.includes(file.mimetype) &&
        !file.filename.match(/\.(csv|xlsx|xls)$/i)
      ) {
        return reply
          .status(400)
          .send({ error: "Only CSV and Excel files are accepted" });
      }

      const chunks: Buffer[] = [];
      for await (const chunk of file.file) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);
      const result = await bulkImportKariahMembers(
        buffer,
        mosque,
        Number(user.id),
      );
      return reply.send(result);
    } catch (err: any) {
      if (err instanceof KariahImportRejectedError) {
        return reply.status(422).send({ error: err.message });
      }
      if (err instanceof TRPCError && err.code === "FORBIDDEN") {
        return reply.status(403).send({ error: "Forbidden" });
      }
      // no err.message to the client: a DB error could quote a row's data
      console.error("Bulk kariah import failed:", err?.message);
      return reply.status(500).send({ error: "Import failed" });
    }
  });

  app.get("/api/file/:bucket/:filename", async (request, reply) => {
    const { filename, bucket } = request.params as {
      filename: string;
      bucket: string;
    };

    if (!PUBLIC_FILE_BUCKETS.has(bucket) && !getAuthenticatedUser(request)) {
      return reply.status(401).send({ error: "Unauthorized" });
    }

    try {
      const storage = getStorage();
      const stored = await findStoredFile(bucket, filename);

      const obj = await storage.getObject(bucket, filename);
      if (!obj)
        return reply.status(404).send({ error: "File not found in bucket" });

      reply.header(
        "Content-Type",
        stored?.contentType ?? obj.contentType ?? "application/octet-stream",
      );
      // Explicit `inline` so browsers render PDFs/images in place (e.g. an <iframe>
      // or <img>) instead of guessing — without this header some browsers default
      // to downloading rather than previewing. The frontend's own download button
      // uses <a download> instead, which forces a save regardless of this header.
      const downloadName = (stored?.originalName ?? filename).replace(/"/g, "");
      reply.header("Content-Disposition", `inline; filename="${downloadName}"`);
      return reply.send(obj.stream);
    } catch (err) {
      console.error("Failed to fetch file:", err);
      return reply.status(500).send({ error: "Cannot get file from storage" });
    }
  });
};
