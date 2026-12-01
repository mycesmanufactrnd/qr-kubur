import "reflect-metadata";
import { AppDataSource } from "../../datasource.js";
import { decryptField, hashForSearch } from "../../helpers/cryptoHelper.js";

/**
 * One-off backfill (2026-11-30): sets deathcharitymember.icnumberhash where it
 * is NULL but icnumber is set. Without the hash, the kariah status check and
 * the duplicate-IC check in registerKariah can't find those members.
 * Prints counts only — never an IC. Safe to re-run (only touches NULL hashes).
 *
 * Run: docker exec backend npx tsx src/db/scripts/backfillDeathCharityMemberIcHash.ts
 */
async function run() {
  await AppDataSource.initialize();

  try {
    const rows: { id: number; icnumber: string }[] = await AppDataSource.query(
      `SELECT id, icnumber FROM deathcharitymember
       WHERE icnumber IS NOT NULL AND icnumberhash IS NULL`,
    );
    console.log(`Found ${rows.length} member row(s) with no icnumberhash`);

    let filled = 0;
    for (const row of rows) {
      // decryptField returns legacy plaintext unchanged; dashes stripped to
      // match stripIcDashes() at every lookup
      const plain = decryptField(row.icnumber).replace(/-/g, "").trim();
      if (!plain) continue;
      await AppDataSource.query(
        `UPDATE deathcharitymember SET icnumberhash = $1 WHERE id = $2 AND icnumberhash IS NULL`,
        [hashForSearch(plain), row.id],
      );
      filled++;
    }

    console.log(`Filled ${filled} icnumberhash value(s)`);
  } finally {
    await AppDataSource.destroy();
  }
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    // message only: a driver error can echo query parameters
    console.error("Backfill failed:", err?.message ?? err);
    process.exit(1);
  });
