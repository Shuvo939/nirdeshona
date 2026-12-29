/*
 * Which parts of the starter content the database already has. Each part names the files it is made from; their hash (with
 * everything they import) is kept in `content_seeds` when the part went in whole. The next deploy asks once and skips the
 * parts whose files are the same: before this, every deploy asked ~1,500 questions and wrote nothing new.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../src/lib/db/schema";

type DB = PostgresJsDatabase<typeof s>;
export type Part = {
  name: string;
  /** Files (with all they import from the repo) and folders (every file in them). */
  from: string[];
  /** Files taken by themselves, without what they import. */
  alone?: string[];
  /** false = something was left out (said in the log): try again next time. */
  run: () => Promise<boolean | void>;
};

const ROOT = process.cwd();
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)["']([^"']+)["']/g;
const slash = (p: string) => relative(ROOT, p).replaceAll("\\", "/");

function find(from: string, name: string): string | null {
  const base = name.startsWith("@/") ? join(ROOT, "src", name.slice(2)) : name.startsWith(".") ? resolve(dirname(from), name) : null;
  if (!base) return null; // a package
  for (const p of [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.json`, join(base, "index.ts"), join(base, "index.tsx")]) if (existsSync(p) && statSync(p).isFile()) return p;
  return null;
}

/** The files a part depends on, itself included. The database's own schema is left out: a new column elsewhere changes no content. */
export function filesOf(from: string[], alone: string[] = []): string[] {
  const seen = new Set<string>();
  const walk = (p: string) => {
    if (seen.has(p) || slash(p).startsWith("src/lib/db/")) return;
    seen.add(p);
    if (!/\.(?:ts|tsx|mjs)$/.test(p)) return;
    for (const m of readFileSync(p, "utf8").matchAll(IMPORT)) {
      const next = find(p, m[1]);
      if (next) walk(next);
    }
  };
  for (const f of from) {
    const p = resolve(ROOT, f);
    if (statSync(p).isDirectory()) {
      for (const x of readdirSync(p, { recursive: true, encoding: "utf8" })) if (statSync(join(p, x)).isFile()) seen.add(join(p, x));
    } else walk(p);
  }
  for (const f of alone) seen.add(resolve(ROOT, f));
  return [...seen].map(slash).sort();
}

export function hashOf(files: string[]): string {
  const h = createHash("sha256");
  for (const f of files) h.update(f).update("\0").update(readFileSync(join(ROOT, f), "utf8").replaceAll("\r\n", "\n")).update("\0");
  return h.digest("base64url").slice(0, 27);
}

/** Runs the parts whose files changed. `all` runs every part; `asked` counts the queries so far (for the log). Returns the names that ran. */
export async function runParts(db: DB, parts: Part[], all = false, asked = () => 0): Promise<string[]> {
  const had = new Map((await db.select().from(s.contentSeeds)).map((r) => [r.part, r.hash]));
  const ran: string[] = [];
  for (const p of parts) {
    const hash = hashOf(filesOf(p.from, p.alone));
    if (!all && had.get(p.name) === hash) continue;
    const [before, from] = [asked(), Date.now()];
    const whole = await p.run();
    console.log(`  ${p.name}: ${((Date.now() - from) / 1000).toFixed(1)} s, ${asked() - before} queries`);
    ran.push(p.name);
    if (whole !== false) await db.insert(s.contentSeeds).values({ part: p.name, hash }).onConflictDoUpdate({ target: s.contentSeeds.part, set: { hash, at: sql`now()` } });
  }
  console.log(`✓ content: ${ran.length ? `${ran.join(", ")} went in; ` : ""}${parts.length - ran.length} of ${parts.length} parts unchanged`);
  return ran;
}
