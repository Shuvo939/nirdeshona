/*
 * Puts the courses' files (./build.ts) into the private bucket, in an order that is safe to stop at any moment:
 *
 *   npx tsx --conditions=react-server scripts/courses/publish.ts files    before the new Worker: every file that isn't there yet (a file never
 *                                                 changes, so nothing live is touched), then who may open what, from the database
 *   npx tsx … scripts/courses/publish.ts live     after the new Worker: checks that every file is there, writes who may open what
 *                                                 once more, then switches the one small pointer to the new index and tells the site to make the changed pages again
 *   npx tsx … scripts/courses/publish.ts back <kit>   one step back: the index before this one is live again, and stays until the
 *                                                 texts change (.github/workflows/course-back.yml)
 *
 * Env: CLOUDFLARE_ACCOUNT_ID, COURSES_R2_KEY + COURSES_R2_SECRET or CLOUDFLARE_API_TOKEN (./bucket.ts), DATABASE_URL (files, live), SITE_URL, COURSE_ROOT (the staging copy: courses-staging).
 */
import { factsNow } from "@/lib/course-kit/facts";
import { FORMAT, pointerName, type Pointer } from "@/lib/course-kit/format";
import { isKitId, KIT_LIST } from "@/lib/course-kit/kit";
import { testsName, testsNow } from "@/lib/course-kit/tests-file";

import { get, noBucket, put, there } from "./bucket";
import { build } from "./build";

const site = process.env.SITE_URL ?? "https://nirdeshona.com";

const pointerOf = async (kit: string) => JSON.parse((await get(pointerName(kit))) ?? "null") as Pointer | null;
const write = (kit: string, p: Pointer) => put(pointerName(kit), JSON.stringify(p));

async function files() {
  for (const { kit, index, files } of await build()) {
    const have = await there(kit);
    const todo = [...files].filter(([name]) => !have.has(name));
    // The index last: whatever is named in it is there before it is.
    const last = todo.filter(([name]) => name.includes("/index/"));
    const rest = todo.filter(([name]) => !name.includes("/index/"));
    const next = async () => {
      for (let f = rest.pop(); f; f = rest.pop()) await put(...f);
    };
    await Promise.all(Array.from({ length: 12 }, next));
    for (const f of last) await put(...f);
    console.log(`✓ ${kit}: ${todo.length} new files up, ${files.size - todo.length} were there`);
    // The first time (or a new format) no Worker reads this pointer yet, and the new one must find it.
    if (!(await pointerOf(kit))) {
      await write(kit, { v: FORMAT, index, prev: null });
      console.log(`✓ ${kit}: first index of format ${FORMAT} is live`);
    }
  }
  await facts();
}

/** Who may open what, from the database. New lessons have new rows, and the pages must know them before their texts are live. */
async function facts() {
  for (const { id } of KIT_LIST) {
    const now = await factsNow(id);
    if (now) await put(`${id}/facts.v1.json`, JSON.stringify(now));
    console.log(now ? `✓ ${id}: who may open what (${Object.keys(now.lessons).length} lessons, ${now.access})` : `– ${id}: no course row`);
    const tests = await testsNow(id);
    if (tests) await put(testsName(id), JSON.stringify(tests));
  }
}

async function live() {
  // Again: what an admin changed while the old Worker was still answering is in the database only.
  await facts();
  let changed = false;
  for (const { kit, index, files } of await build()) {
    const now = await pointerOf(kit);
    if (now?.index === index) {
      console.log(`– ${kit}: index ${index} is live already`);
      continue;
    }
    if (now?.held === index) {
      console.log(`::warning::${kit}: someone stepped back from these texts, so they are not put live again. A changed text will be.`);
      continue;
    }
    const have = await there(kit);
    const missing = [...files.keys()].filter((f) => !have.has(f));
    if (missing.length) throw new Error(`${kit}: ${missing.length} files are not in the bucket (${missing[0]}); the old index stays live`);
    await write(kit, { v: FORMAT, index, prev: now?.index ?? null });
    changed = true;
    console.log(`✓ ${kit}: ${now?.index ?? "nothing"} → ${index}`);
  }
  await tell(changed);
}

async function back(kit = "") {
  if (!isKitId(kit)) throw new Error(`which course? ${KIT_LIST.map((k) => k.id).join(", ")}`);
  const now = await pointerOf(kit);
  if (!now?.prev) throw new Error(`${kit}: there is no earlier index to go back to`);
  if (!(await get(`${kit}/index/all.${now.prev}.json`))) throw new Error(`${kit}: the earlier index is not in the bucket`);
  await write(kit, { v: FORMAT, index: now.prev, prev: now.index, held: now.index });
  console.log(`✓ ${kit}: back from ${now.index} to ${now.prev}`);
  await tell(true);
}

/** The site looks by itself every ten minutes; this makes it now. */
async function tell(changed: boolean) {
  const res = await fetch(`${site}/api/course/refresh`, { method: "POST", headers: { origin: site, "user-agent": "Mozilla/5.0 (compatible; NirdeshonaDeploy/1.0)" } }).catch((e: Error) => e);
  const said = res instanceof Response ? `${res.status} ${(await res.text()).slice(0, 200)}` : res.message;
  console.log(res instanceof Response && res.ok ? `✓ pages: ${said}` : `::${changed ? "warning" : "notice"}::The site was not told (${said}); it looks by itself within ten minutes`);
}

const [, , cmd, arg] = process.argv;
async function main() {
  const closed = noBucket();
  if (closed) throw new Error(closed);
  if (cmd === "files") await files();
  else if (cmd === "live") await live();
  else if (cmd === "back") await back(arg);
  else throw new Error("files, live or back <kit>");
}
main().then(
  () => process.exit(0),
  (e: Error) => {
    console.log(`::error::${e.message}`);
    process.exit(1);
  },
);
