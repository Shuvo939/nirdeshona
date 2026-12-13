/*
 * Checks every question pack in content/packs/ (or the files given) without touching a database:
 *   npx tsx scripts/content/check-packs.ts [file.json …]
 * Prints each pack's question count and marks; exits 1 if any pack is invalid.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { packTotals, readPack } from "../../src/lib/packs/schema";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : f.endsWith(".json") ? [p] : [];
  });
}

const files = process.argv.slice(2).length ? process.argv.slice(2) : walk(join(process.cwd(), "content", "packs"));
const slugs = new Map<string, string>();
let bad = 0;
for (const file of files) {
  const res = readPack(JSON.parse(readFileSync(file, "utf8")));
  if ("errors" in res) {
    bad++;
    console.log(`✗ ${file}\n  ${res.errors.join("\n  ")}`);
    continue;
  }
  const seen = slugs.get(res.pack.slug);
  if (seen) {
    bad++;
    console.log(`✗ ${file}: slug "${res.pack.slug}" is also used by ${seen}`);
    continue;
  }
  slugs.set(res.pack.slug, file);
  const t = packTotals(res.rows);
  console.log(`✓ ${res.pack.slug}: ${JSON.stringify(t)}`);
}
console.log(`${files.length - bad}/${files.length} packs valid`);
process.exit(bad ? 1 : 0);
