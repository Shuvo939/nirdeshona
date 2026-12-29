/*
 * The proof that a course's texts are files and not part of the site's code (docs/COURSE_FILES.md): after the Cloudflare build,
 * no lesson, passage, question or answer of a course in scripts/courses/sources.ts is in the Worker or in a script for the browser.
 */
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";

import { found, needles } from "../../src/lib/build/find-texts";
import { getDict } from "../../src/lib/i18n/dict";
import { SOURCES } from "../courses/sources";

const SERVER = ".open-next/server-functions/default";
const DIR = ".course-files";
const texts = new Set<string>();
let files = 0;
for (const kit of Object.keys(SOURCES))
  for (const kind of readdirSync(`${DIR}/${kit}`, { withFileTypes: true }))
    // The index is names only (the menu shows them); search and sheet are made of the lessons.
    if (kind.isDirectory() && !["index", "search"].includes(kind.name))
      for (const f of readdirSync(`${DIR}/${kit}/${kind.name}`)) {
        files++;
        needles((JSON.parse(readFileSync(`${DIR}/${kit}/${kind.name}/${f}`, "utf8")) as { data: unknown }).data, texts);
      }

// The site's own words are in the code: if they aren't found, the search is broken and proves nothing.
const own = [...needles({ bn: getDict("bn"), en: getDict("en") })].slice(0, 400);
let bad = false;
// A lab has a few short rules of its own, written in its code, that a lesson says in the same words. Counted apart, and never many.
const written = globSync("src/**/*.{ts,tsx}").filter((f) => !/[\\/]content[\\/]|\.test\.tsx?$/.test(f));
const labs = new Set(found(written.map((f) => readFileSync(f, "utf8")).join("\n"), texts));
console.log(`[lessons] ${labs.size} sentences are also written in the site's own code (labs): ${[...labs].map((s) => s.slice(0, 60)).join(" | ")}`);
if (labs.size > 20) bad = true;
const look = (name: string, code: string) => {
  const all = found(code, texts);
  const hits = all.filter((t) => !labs.has(t));
  const control = found(code, own).length;
  console.log(`[lessons] ${name}: ${(code.length / 1e6).toFixed(1)} M characters, ${hits.length} of ${texts.size} course texts (${files} files; ${all.length - hits.length} more are the labs' own), ${control} of ${own.length} words of the site`);
  for (const h of hits.slice(0, 20)) console.log(`   ${h.slice(0, 140)}`);
  if (hits.length) bad = true;
  return control;
};
if (texts.size < 1000) throw new Error(`only ${texts.size} texts to look for: run npm run courses`);
const control = look("Worker", readFileSync(`${SERVER}/handler.mjs`, "utf8"));
look("browser", globSync(".open-next/assets/_next/static/**/*.js").map((f) => readFileSync(f, "utf8")).join("\n"));
if (control < 50) throw new Error("the site's own words were not found either: this check looks in the wrong place");
const copy = globSync(`.open-next/**/${DIR}`, { exclude: (f) => String(f).includes("node_modules") }).filter((f) => existsSync(f));
if (copy.length) console.log(`   the files themselves were copied to ${copy.join(", ")}`), (bad = true);
if (bad) {
  console.log("::error::A course's texts are in the site's code. They belong in files only (docs/COURSE_FILES.md).");
  process.exit(1);
}
