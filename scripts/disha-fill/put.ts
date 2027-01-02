/*
 * A batch that passed goes into sathi_answers, all of it or nothing (one transaction):
 *   npx tsx --conditions=react-server --env-file=.env.local scripts/disha-fill/put.ts b001          a local database
 *   … put.ts b001 --live   the real one: only GitHub runs this (.github/workflows/disha-fill.yml, ./live.ts), the address of the live database is nowhere else
 * The rows are made with the store's own rules (learned.ts `fit`, same.ts keys). Never changes or deletes a row that is there:
 * a question that has an answer already is left out and named. The database notes the new rows; the site publishes them to the
 * phones' files with its next run (every 3 hours, or "Match again" in the admin).
 */
import { writeFileSync } from "node:fs";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { sathiAnswers } from "@/lib/db/schema";

import { faults, rowOf } from "./item";
import { dirOf, json, pathsKnown, verdicts, written } from "./store";

type State = { passed: boolean; model: string };
async function main() {
  const batch = process.argv[2] ?? "";
  if (!/^b\d{3}$/.test(batch)) throw new Error("Which batch? (b001)");
  // Neon's copied address carries a setting this driver would send on to the server.
  process.env.DATABASE_URL = (process.env.DATABASE_URL ?? "").replace(/([?&])channel_binding=[^&]*&?/, "$1").replace(/[?&]$/, "");
  const local = /@?(127\.0\.0\.1|localhost)[:/]/.test(process.env.DATABASE_URL ?? "");
  if (local === process.argv.includes("--live")) throw new Error(local ? "--live, but DATABASE_URL is this computer" : "DATABASE_URL isn't this computer: add --live when that is meant");
  const state = json<State>(`${dirOf(batch)}/state.json`);
  if (!state.passed) throw new Error(`${batch} hasn't passed its checks`);
  const v = verdicts(batch);
  const paths = pathsKnown();
  const items = written(batch).filter((i) => v[i.id] && v[i.id]!.verdict !== "drop");
  for (const i of items) if (faults(i, paths).length) throw new Error(`${i.id}: ${faults(i, paths)[0]}`);
  const rows = items.map((i) => rowOf(i, batch, v[i.id]!, state.model));
  const made = await db.transaction(async (tx) => {
    // Two runs at once: the second waits here, then finds the batch there.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('disha-fill'))`);
    const [{ n }] = (await tx.execute<{ n: number }>(sql`select count(*)::int n from ${sathiAnswers} where ${sathiAnswers.fill} like ${`claude/${batch}/%`}`)) as unknown as [{ n: number }];
    if (n) throw new Error(`${batch} is there already (${n} rows)`);
    const got: { q: string; status: string }[] = [];
    for (let i = 0; i < rows.length; i += 50) got.push(...(await tx.insert(sathiAnswers).values(rows.slice(i, i + 50)).onConflictDoNothing().returning({ q: sathiAnswers.question, status: sathiAnswers.status })));
    return got;
  });
  const there = rows.filter((r) => !made.some((m) => m.q === r.question));
  console.log(`✓ ${batch}: ${made.filter((m) => m.status === "live").length} live, ${made.filter((m) => m.status === "pending").length} pending, ${there.length} left out (answered already)`);
  // The log of GitHub is public: numbers and ids there, the words in a file.
  const ids = new Map(items.map((i) => [i.q.trim(), i.id]));
  if (there.length) console.log("  left out:", there.map((r) => ids.get(r.question)).join(", "));
  writeFileSync(`${dirOf(batch)}/put.json`, JSON.stringify({ batch, live: made.filter((m) => m.status === "live").length, pending: made.filter((m) => m.status === "pending").length, left: there.map((r) => ({ id: ids.get(r.question), q: r.question })) }, null, 1));
}
main().then(() => process.exit(0), (e: unknown) => {
  console.error("Nothing was put in:", (e instanceof Error ? ((e.cause as Error | undefined)?.message ?? (e.message.startsWith("Failed query") ? "the query failed" : e.message)) : String(e)).slice(0, 300));
  process.exit(1);
});
