/*
 * Imports question packs straight into the database named by DATABASE_URL — no deploy needed:
 *   npx tsx scripts/content/import-packs.ts content/packs/hsc/ict/chapter-1-mcq.json [more.json …]
 *   npx tsx scripts/content/import-packs.ts            (every pack in content/packs/)
 * A pack whose slug is already imported is skipped, so running it twice is safe.
 * The same import runs on every deploy (db:seed) and from Admin → Questions → Import.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "../../src/lib/db/schema";
import { readPack } from "../../src/lib/packs/schema";
import { importPack } from "../../src/lib/packs/write";

function walk(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : f.endsWith(".json") ? [p] : [];
    });
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, { max: 1, prepare: false });
  const db = drizzle(client, { schema: s, casing: "snake_case" });
  try {
    const files = process.argv.slice(2).length ? process.argv.slice(2) : walk(join(process.cwd(), "content", "packs"));
    const [owner] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.role, "super_admin")).limit(1);
    let failed = 0;
    for (const file of files) {
      const read = readPack(JSON.parse(readFileSync(file, "utf8")));
      if ("errors" in read) {
        failed++;
        console.log(`✗ ${file}\n  ${read.errors.join("\n  ")}`);
        continue;
      }
      try {
        const res = await importPack(db, read.pack, read.rows, owner?.id ?? null);
        console.log(res.status === "imported" ? `✓ ${read.pack.slug}: ${res.questions} questions${res.examSlug ? `, exam /exams/${res.examSlug}` : ""}` : `· ${read.pack.slug}: already imported`);
      } catch (e) {
        failed++;
        console.log(`✗ ${read.pack.slug}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    process.exitCode = failed ? 1 : 0;
  } finally {
    await client.end();
  }
}

void main();
