/*
 * The live database, from GitHub only (.github/workflows/disha-fill.yml). Nothing but these:
 *   live.ts put b001   takes disha-fill/b001.json from the private bucket, puts the batch in (./put.ts: all or nothing, never twice,
 *                      never a row that is there changed), leaves disha-fill/done-b001.json and takes the file away
 *   live.ts read       reads only: public addresses, questions nobody could answer, how many answers there are → disha-fill/read.json
 * The log is public: numbers and ids, never an answer, a question or a key.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { get, noBucket, put, remove } from "../courses/bucket";

const DATA = join(__dirname, "data");
/** What a file of a batch may be called: a name from the bucket never leads out of the folder. */
export const fileOk = (batch: string, name: string) => name === "paths.json" || (/^b\d{3}$/.test(batch) && new RegExp(`^${batch}/(?:write/[a-z0-9-]+|verdicts|state)\\.json$`).test(name));

async function putBatch(batch: string) {
  if (!/^b\d{3}$/.test(batch)) throw new Error("A batch is called b001");
  const text = await get(`${batch}.json`);
  if (!text) throw new Error(`${batch}.json is not in the bucket`);
  const { files } = JSON.parse(text) as { files: Record<string, string> };
  for (const [name, body] of Object.entries(files)) {
    if (!fileOk(batch, name)) throw new Error("A file with a name that doesn't belong there");
    mkdirSync(dirname(join(DATA, name)), { recursive: true });
    writeFileSync(join(DATA, name), body);
  }
  const run = spawnSync("npx", ["tsx", "--conditions=react-server", join(__dirname, "put.ts"), batch, "--live"], { stdio: "inherit", env: process.env });
  if (run.status !== 0) throw new Error(`${batch} was not put in`);
  await put(`done-${batch}.json`, readFileSync(join(DATA, batch, "put.json"), "utf8"));
  await remove(`${batch}.json`);
}

async function read() {
  const { db } = await import("@/lib/db");
  const { sql } = await import("drizzle-orm");
  const { stripPersonal } = await import("@/lib/help/agent-core");
  const { offeredQuestions } = await import("@/lib/help/disha-admin");
  const { unansweredQuestions } = await import("@/lib/help/learned");
  const rows = async <T extends Record<string, unknown>>(q: ReturnType<typeof sql>) => [...(await db.execute<T>(q))] as T[];
  const paths = (await rows<{ path: string }>(sql`select distinct path from content_index where access = 'all' and path like '/%' order by 1`)).map((r) => r.path);
  const counts = await rows(sql`select coalesce(split_part(fill, '/', 2), source) as batch, status, level, count(*)::int as n from sathi_answers where trashed_at is null group by 1, 2, 3 order by 1, 2, 3`);
  const clean = (l: { query: string; locale: string; n: number }[]) => l.map((q) => ({ q: stripPersonal(q.query), locale: q.locale, n: q.n }));
  const asked = { unanswered: clean(await unansweredQuestions(400)), stopped: clean(await offeredQuestions(200)) };
  await put("read.json", JSON.stringify({ at: new Date().toISOString(), paths, counts, ...asked }));
  console.log(`✓ read: ${paths.length} addresses, ${asked.unanswered.length} questions without an answer, ${asked.stopped.length} that stopped at the offer, ${counts.reduce((a, c) => a + Number(c.n), 0)} answers in the store`);
}

async function main() {
  const why = noBucket();
  if (why) throw new Error(why);
  const [what, batch = ""] = process.argv.slice(2);
  if (what === "put") return putBatch(batch);
  if (what === "read") return read();
  throw new Error("put <batch> or read");
}
if (!process.env.VITEST)
  main().then(
    () => process.exit(0),
    // A failed query would print its values: only what kind of error it was.
    (e: unknown) => (console.error("✗", (e instanceof Error && !e.message.startsWith("Failed query") ? e.message : "a query failed").slice(0, 200)), process.exit(1)),
  );
