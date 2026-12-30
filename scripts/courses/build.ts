/*
 * Makes the files of every course (src/lib/course-kit/format.ts) from its texts in the repository into .course-files, where a build,
 * the tests, `next dev` and `next start` read them. Runs before each of those (package.json); the same files go to the private bucket
 * with scripts/courses/publish.ts.
 *
 *   npx tsx scripts/courses/build.ts
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { FORMAT, pointerName } from "../../src/lib/course-kit/format";
import { pack } from "./pack";
import { SOURCES } from "./sources";

export const DIR = ".course-files";

export async function build(dir = DIR) {
  const out: { kit: string; index: string; files: Map<string, string> }[] = [];
  for (const [kit, source] of Object.entries(SOURCES)) {
    const { files, index } = await pack(source());
    for (const [name, text] of files) {
      const to = join(dir, name);
      if (existsSync(to)) continue;
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, text);
    }
    writeFileSync(join(dir, pointerName(kit)), JSON.stringify({ v: FORMAT, index, prev: null }));
    // Of an older text: nothing names them any more in this folder.
    for (const f of readdirSync(join(dir, kit), { recursive: true, encoding: "utf8" })) {
      const name = `${kit}/${f.replaceAll("\\", "/")}`;
      if (/\.[A-Za-z0-9]{8,16}\.json$/.test(name) && !files.has(name)) rmSync(join(dir, name));
    }
    const size = [...files.values()].reduce((n, t) => n + Buffer.byteLength(t), 0);
    out.push({ kit, index, files });
    console.log(`✓ ${kit}: ${files.size} files, ${(size / 1e6).toFixed(2)} MB, index ${(Buffer.byteLength(readFileSync(join(dir, `${kit}/index/all.${index}.json`))) / 1000).toFixed(0)} KB (${index})`);
  }
  // Who may open what, and what the question bank has, comes from this machine's database again.
  if (existsSync(dir)) for (const kit of readdirSync(dir)) for (const f of ["facts.v1.json", "tests.v1.json"]) rmSync(join(dir, kit, f), { force: true });
  return out;
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("scripts/courses/build.ts")) void build();
