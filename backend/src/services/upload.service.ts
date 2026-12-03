//@ts-nocheck
import * as XLSX from "xlsx";
import { In } from "typeorm";
import { AppDataSource } from "../datasource.js";
import {
  DeadPerson,
  DeathCharityMember,
  Grave,
  Mosque,
  Organisation,
  TahfizCenter,
  User,
} from "../db/entities.js";
import { GraveStatus } from "../db/enums.js";
import { hashForSearch } from "../helpers/cryptoHelper.js";

/**
 * Parses a CSV or XLSX buffer into an array of row objects.
 * Uses the first row as header keys.
 * `createdAt` is intentionally omitted — TypeORM's @CreateDateColumn sets it automatically.
 */
export function parseSpreadsheet(buffer: Buffer): Record<string, any>[] {
  const workbook = XLSX.read(buffer, { type: "buffer", raw: false });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });
}

function safeFloat(val: any): number | null {
  if (val == null || val === "") return null;
  const n = parseFloat(String(val).replace(/[^\d.\-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function safeInt(val: any, fallback = 0): number {
  if (val == null || val === "") return fallback;
  const n = parseInt(String(val), 10);
  return Number.isFinite(n) ? n : fallback;
}

function mapRowToGrave(
  row: Record<string, any>,
  createdbyId?: number | null,
  organisation?: Organisation | null,
) {
  const statusRaw = String(row.status || "")
    .trim()
    .toLowerCase();
  const validStatuses = Object.values(GraveStatus) as string[];

  return {
    name: String(row.name || "").trim() || null,
    state: String(row.state || "").trim() || null,
    block: row.block ? String(row.block).trim() : null,
    lot: row.lot ? String(row.lot).trim() : null,
    address: row.address ? String(row.address).trim() : null,
    latitude: safeFloat(row.latitude),
    longitude: safeFloat(row.longitude),
    picname: row.picname ? String(row.picname).trim() : null,
    picphoneno: row.picphoneno ? String(row.picphoneno).trim() : null,
    totalgraves: safeInt(row.totalgraves, 0),
    photourl: row.photourl ? String(row.photourl).trim() : null,
    status: validStatuses.includes(statusRaw)
      ? (statusRaw as GraveStatus)
      : GraveStatus.ACTIVE,
    createdbyId: createdbyId ?? null,
    organisation: organisation ?? null,
  };
}

export interface BulkImportResult {
  count: number;
  errors: string[];
}

/**
 * Parses a CSV or XLSX buffer and bulk-inserts graves into the database.
 * `createdAt` is auto-set by TypeORM's @CreateDateColumn — no need to pass it.
 *
 * @param buffer   Raw file buffer (CSV or XLSX)
 * @param createdbyId  Optional ID of the user performing the upload
 */
export async function bulkImportGraves(
  buffer: Buffer,
  createdbyId?: number | null,
): Promise<BulkImportResult> {
  const rows = parseSpreadsheet(buffer);

  const graveRepo = AppDataSource.getRepository(Grave);

  const user = await AppDataSource.getRepository(User)
    .createQueryBuilder("user")
    .leftJoin("user.organisation", "organisation")
    .addSelect(["organisation.id"])
    .where("user.id = :id", { id: Number(createdbyId) })
    .getOne();

  const errors: string[] = [];
  const graves: Partial<Grave>[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // +2 because row 1 is header

    if (!row.name || String(row.name).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "name"`);
      continue;
    }
    if (!row.state || String(row.state).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "state"`);
      continue;
    }

    graves.push(mapRowToGrave(row, createdbyId, user?.organisation));
  }

  if (graves.length > 0) {
    await graveRepo.save(graves as Grave[]);
  }

  return { count: graves.length, errors };
}

function mapRowToMosque(
  row: Record<string, any>,
  createdbyId?: number | null,
  organisation?: Organisation | null,
) {
  const parseBool = (val: any) => {
    if (typeof val === "boolean") return val;
    const s = String(val).trim().toLowerCase();
    return s === "true" || s === "1" || s === "yes";
  };

  return {
    name: String(row.name || "").trim() || null,
    state: String(row.state || "").trim() || null,
    address: row.address ? String(row.address).trim() : null,
    email: row.email ? String(row.email).trim() : null,
    url: row.url ? String(row.url).trim() : null,
    latitude: safeFloat(row.latitude),
    longitude: safeFloat(row.longitude),
    photourl: row.photourl ? String(row.photourl).trim() : null,
    canarrangefuneral: parseBool(row.canarrangefuneral),
    hasdeathcharity: parseBool(row.hasdeathcharity),
    createdbyId: createdbyId ?? null,
    organisation: organisation ?? null,
  };
}

export async function bulkImportMosques(
  buffer: Buffer,
  createdbyId?: number | null,
): Promise<BulkImportResult> {
  const rows = parseSpreadsheet(buffer);
  const mosqueRepo = AppDataSource.getRepository(Mosque);

  const user = await AppDataSource.getRepository(User)
    .createQueryBuilder("user")
    .leftJoin("user.organisation", "organisation")
    .addSelect(["organisation.id"])
    .where("user.id = :id", { id: Number(createdbyId) })
    .getOne();

  const errors: string[] = [];
  const mosques: Partial<Mosque>[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;

    if (!row.name || String(row.name).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "name"`);
      continue;
    }
    if (!row.state || String(row.state).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "state"`);
      continue;
    }

    mosques.push(mapRowToMosque(row, createdbyId, user?.organisation));
  }

  if (mosques.length > 0) {
    await mosqueRepo.save(mosques as Mosque[]);
  }

  return { count: mosques.length, errors };
}

function mapRowToTahfiz(
  row: Record<string, any>,
  createdbyId?: number | null,
  parentorganisation?: Organisation | null,
) {
  return {
    name: String(row.name || "").trim() || null,
    state: String(row.state || "").trim() || null,
    address: row.address ? String(row.address).trim() : null,
    phone: row.phone ? String(row.phone).trim() : null,
    email: row.email ? String(row.email).trim() : null,
    url: row.url ? String(row.url).trim() : null,
    latitude: safeFloat(row.latitude),
    longitude: safeFloat(row.longitude),
    photourl: row.photourl ? String(row.photourl).trim() : null,
    createdbyId: createdbyId ?? null,
    parentorganisation: parentorganisation ?? null,
  };
}

export async function bulkImportTahfiz(
  buffer: Buffer,
  createdbyId?: number | null,
): Promise<BulkImportResult> {
  const rows = parseSpreadsheet(buffer);
  const tahfizRepo = AppDataSource.getRepository(TahfizCenter);

  const user = await AppDataSource.getRepository(User)
    .createQueryBuilder("user")
    .leftJoin("user.tahfizcenter", "tahfizcenter")
    .addSelect(["tahfizcenter.id"])
    .where("user.id = :id", { id: Number(createdbyId) })
    .getOne();

  const errors: string[] = [];
  const centers: Partial<TahfizCenter>[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;

    if (!row.name || String(row.name).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "name"`);
      continue;
    }
    if (!row.state || String(row.state).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "state"`);
      continue;
    }

    centers.push(mapRowToTahfiz(row, createdbyId, null));
  }

  if (centers.length > 0) {
    await tahfizRepo.save(centers as TahfizCenter[]);
  }

  return { count: centers.length, errors };
}

function mapRowToDeadPerson(
  row: Record<string, any>,
  createdbyId: number | null | undefined,
  grave: Grave | null,
) {
  let latitude = safeFloat(row.latitude);
  let longitude = safeFloat(row.longitude);

  // No coordinates supplied — fall back to the grave/cemetery's own coordinates.
  if (latitude == null && grave?.latitude != null) latitude = grave.latitude;
  if (longitude == null && grave?.longitude != null) longitude = grave.longitude;

  return {
    name: String(row.name || "").trim() || null,
    icnumber: row.icnumber ? String(row.icnumber).replace(/-/g, "").trim() : null,
    dateofbirth: String(row.dateofbirth).trim(),
    dateofdeath: String(row.dateofdeath).trim(),
    causeofdeath: row.causeofdeath ? String(row.causeofdeath).trim() : null,
    grave: grave ?? null,
    gravelot: row.gravelot ? String(row.gravelot).trim() : null,
    biography: row.biography ? String(row.biography).trim() : null,
    latitude,
    longitude,
    createdbyId: createdbyId ?? null,
  };
}

export async function bulkImportDeadPersons(
  buffer: Buffer,
  createdbyId?: number | null,
): Promise<BulkImportResult> {
  const rows = parseSpreadsheet(buffer);
  const deadPersonRepo = AppDataSource.getRepository(DeadPerson);
  const graveRepo = AppDataSource.getRepository(Grave);

  const graveIds = [...new Set(rows.map((row) => safeInt(row.grave_id, 0)).filter((id) => id > 0))];
  const graves = graveIds.length > 0 ? await graveRepo.findBy({ id: In(graveIds) }) : [];
  const gravesById = new Map(graves.map((g) => [g.id, g]));

  const errors: string[] = [];
  const people: Partial<DeadPerson>[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;

    if (!row.name || String(row.name).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "name"`);
      continue;
    }
    if (!row.dateofbirth || String(row.dateofbirth).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "dateofbirth"`);
      continue;
    }
    if (!row.dateofdeath || String(row.dateofdeath).trim() === "") {
      errors.push(`Row ${rowNum}: missing required field "dateofdeath"`);
      continue;
    }

    const graveId = safeInt(row.grave_id, 0);
    if (graveId > 0 && !gravesById.has(graveId)) {
      errors.push(`Row ${rowNum}: grave_id ${graveId} not found`);
      continue;
    }

    people.push(mapRowToDeadPerson(row, createdbyId, graveId > 0 ? gravesById.get(graveId) : null));
  }

  if (people.length > 0) {
    await deadPersonRepo.save(people as DeadPerson[]);
  }

  return { count: people.length, errors };
}

// One upload may not add more than this many kariah members.
export const MAX_KARIAH_IMPORT_ROWS = 1000;

/** A whole kariah file rejected before any row is saved (the route answers 422). */
export class KariahImportRejectedError extends Error {}

// IC numbers and phone numbers start with 0, so CSV cells must stay text:
// `raw: true` stops XLSX turning "010203101234" into the number 10203101234.
// Excel files can still hold them as numbers — see the cell helpers below.
function parseSpreadsheetAsText(buffer: Buffer): Record<string, any>[] {
  const workbook = XLSX.read(buffer, { type: "buffer", raw: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });
}

function textCell(val: any): string {
  return val == null ? "" : String(val).trim();
}

// A numeric Excel cell has lost the IC's leading zeros; an IC is always 12 digits.
function icCell(val: any): string {
  if (typeof val === "number") return String(val).padStart(12, "0");
  return textCell(val).replace(/[-\s]/g, "");
}

// A numeric Excel cell has lost a local number's leading 0 ("0123456789").
function phoneCell(val: any): string {
  if (typeof val === "number") {
    const digits = String(val);
    return digits.startsWith("60") ? digits : `0${digits}`;
  }
  return textCell(val);
}

const IC_PATTERN = /^\d{12}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Imports main kariah members for one mosque, already approved (decision
 * 2026-12-02). The caller has checked the mosque is in the uploader's scope.
 * Saved through repo.create/save so the entity encrypts IC/phone/email/address
 * and sets icnumberhash — a query-builder insert would skip both.
 * Skips rows whose IC is already a member of this mosque or repeats in the file.
 */
export async function bulkImportKariahMembers(
  buffer: Buffer,
  mosque: Mosque,
  createdbyId: number,
): Promise<BulkImportResult> {
  const rows = parseSpreadsheetAsText(buffer);
  if (rows.length === 0) {
    throw new KariahImportRejectedError("The file has no rows");
  }
  if (rows.length > MAX_KARIAH_IMPORT_ROWS) {
    throw new KariahImportRejectedError(
      `A file may hold at most ${MAX_KARIAH_IMPORT_ROWS} rows`,
    );
  }

  const memberRepo = AppDataSource.getRepository(DeathCharityMember);
  const errors: string[] = [];
  const valid: { rowNum: number; hash: string; data: Record<string, any> }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // row 1 is the header
    const fullname = textCell(row.fullname);
    const icnumber = icCell(row.icnumber);
    const phone = phoneCell(row.phone);
    const email = textCell(row.email);
    const address = textCell(row.address);

    if (!fullname) {
      errors.push(`Row ${rowNum}: missing required field "fullname"`);
      continue;
    }
    if (fullname.length > 255) {
      errors.push(`Row ${rowNum}: "fullname" is longer than 255 characters`);
      continue;
    }
    if (!IC_PATTERN.test(icnumber)) {
      errors.push(`Row ${rowNum}: "icnumber" must be 12 digits`);
      continue;
    }
    // phone/email are varchar(255) holding ciphertext, so the plaintext must stay short
    if (phone.length > 20) {
      errors.push(`Row ${rowNum}: "phone" is longer than 20 characters`);
      continue;
    }
    if (email && (email.length > 100 || !EMAIL_PATTERN.test(email))) {
      errors.push(`Row ${rowNum}: "email" is not a valid email address`);
      continue;
    }
    if (address.length > 500) {
      errors.push(`Row ${rowNum}: "address" is longer than 500 characters`);
      continue;
    }

    valid.push({
      rowNum,
      hash: hashForSearch(icnumber),
      data: {
        fullname,
        icnumber,
        phone: phone || null,
        email: email || null,
        address: address || null,
      },
    });
  }

  const existingHashes = new Set<string>();
  if (valid.length > 0) {
    const existing = await memberRepo
      .createQueryBuilder("member")
      .select("member.icnumberhash", "icnumberhash")
      .where("member.mosqueId = :mosqueId", { mosqueId: mosque.id })
      .andWhere("member.icnumberhash IN (:...hashes)", {
        hashes: [...new Set(valid.map((v) => v.hash))],
      })
      .getRawMany<{ icnumberhash: string }>();
    existing.forEach((e) => existingHashes.add(e.icnumberhash));
  }

  const seenInFile = new Set<string>();
  const members: DeathCharityMember[] = [];
  const approvedat = new Date();

  for (const { rowNum, hash, data } of valid) {
    if (existingHashes.has(hash)) {
      errors.push(`Row ${rowNum}: IC number is already a member of this mosque`);
      continue;
    }
    if (seenInFile.has(hash)) {
      errors.push(`Row ${rowNum}: IC number repeats an earlier row`);
      continue;
    }
    seenInFile.add(hash);
    members.push(
      memberRepo.create({
        ...data,
        mosque: { id: mosque.id },
        organisation: mosque.organisation,
        isapproved: true,
        approvedat,
        parentId: null,
        relationship: null,
        createdby: createdbyId,
        updatedby: createdbyId,
      }),
    );
  }

  if (members.length > 0) {
    // one transaction: a failure saves none of the file
    await AppDataSource.transaction((manager) =>
      manager.getRepository(DeathCharityMember).save(members, { chunk: 100 }),
    );
  }

  return { count: members.length, errors };
}
