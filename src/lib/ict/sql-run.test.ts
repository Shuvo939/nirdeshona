import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

import { beforeAll, describe, expect, it } from "vitest";

import { CHALLENGES } from "./content/challenges";
import { CHAPTERS } from "./content";
import { cq6Setup } from "./content/bank/ch6";
import { cq6 } from "./content/bank/cq/ch6";
import { SQL_EXPERIMENTS, SQL_SAMPLES } from "./playground";
import { SQL_PRESETS } from "./sql-presets";

/*
 * Every SQL statement the course shows runs in the real worker file the browser loads: labs in
 * lessons, ```sql blocks and model answers. One meant to fail says so in its caption ("ইচ্ছা করে").
 */
type Out = { ok: boolean; error?: string; results?: { columns: string[]; rows: unknown[][]; changes?: number }[]; schema?: { name: string }[] };
const got: ((r: Out) => void)[] = [];
const self: { postMessage: (r: Out) => void; onmessage?: (e: { data: unknown }) => Promise<void> } = { postMessage: (r) => got.shift()?.(r) };
beforeAll(() => {
  const init = createRequire(import.meta.url)("sql.js") as (o: object) => Promise<unknown>;
  const ctx = vm.createContext({ self, performance, importScripts: () => undefined, initSqlJs: () => init({}) });
  vm.runInContext(readFileSync("scripts/ict/sql-worker.js", "utf8"), ctx);
});
const run = (sql: string, setup?: string) =>
  new Promise<Out>((done) => {
    got.push(done);
    void self.onmessage!({ data: { id: 1, sql, setup, reset: setup !== undefined } });
  });
const fences = (o: unknown): string[] => [...JSON.stringify(o).matchAll(/```sql\\n(.*?)```/g)].map((m) => JSON.parse(`"${m[1]}"`) as string);

describe("the SQL worker", () => {
  it("checks foreign keys and explains mistakes in Bangla", async () => {
    const fk = await run("INSERT INTO student VALUES (9,'ক',99,1);", SQL_PRESETS.school.sql);
    expect(fk.ok).toBe(false);
    expect(fk.error).toContain("ফরেন কী মেলেনি");
    expect((await run("SELECT * FROM studnt;")).error).toContain("“studnt” নামে কোনো টেবিল নেই");
    expect((await run("GRANT SELECT ON student TO x;")).error).toContain("অনেক ব্যবহারকারীর");
  });
  it("skips comments, even with quotes and semicolons in them", async () => {
    const r = await run("-- don't stop; here\nSELECT 1 AS a; -- end;\nSELECT 'x;--y' AS b;", "");
    expect(r.results?.map((x) => x.rows[0][0])).toEqual([1, "x;--y"]);
  });
  it("counts changed rows only for changes", async () => {
    const r = await run("UPDATE student SET marks = 1; CREATE TABLE t (a INTEGER);", SQL_PRESETS.students.sql);
    expect(r.results?.map((x) => x.changes)).toEqual([8, 0]);
  });
});

describe("SQL in the course", () => {
  const labs = CHAPTERS.flatMap((c) => c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.t === "lab" && b.lab === "sql" && typeof b.props?.sql === "string" ? [{ at: `${c.n}/${l.slug}: ${b.caption}`, sql: b.props.sql, preset: String(b.props.preset ?? "students"), fails: !!b.caption?.includes("ইচ্ছা করে") }] : []))));
  it("has labs to run", () => expect(labs.length).toBeGreaterThan(20));
  it.each(labs)("$at", async ({ sql, preset, fails }) => {
    const r = await run(sql, SQL_PRESETS[preset].sql);
    expect(r.ok, r.error).toBe(!fails);
    if (/\bselect\b/i.test(sql) && !fails) expect(r.results!.filter((x) => x.columns.length).every((x) => x.rows.length > 0)).toBe(true);
  });
  const ch6 = CHAPTERS.find((c) => c.n === 6)!;
  it("runs the sql blocks inside lesson text", async () => {
    for (const l of ch6.lessons) for (const f of fences(l.blocks)) if (!/GRANT/.test(f)) expect(await run(f, SQL_PRESETS.students.sql), `${l.slug}: ${f}`).toMatchObject({ ok: true });
  });
  it("runs every model answer", async () => {
    expect(cq6Setup).toHaveLength(cq6.length);
    for (const [i, q] of cq6.entries()) {
      await run("", cq6Setup[i]);
      for (const f of fences(q.answers)) expect(await run(f), `cq ${i + 1}: ${f}`).toMatchObject({ ok: true });
    }
  });
  it("runs every SQL challenge", async () => {
    for (const c of CHALLENGES.filter((x) => x.lang === "sql")) for (const t of c.tests) expect(await run(t.out, SQL_PRESETS[c.setup ?? "students"].sql), c.key).toMatchObject({ ok: true });
  });
});

describe("SQL in the playground", () => {
  const rows = async (sql: string, preset: string) => (await run(sql, SQL_PRESETS[preset].sql)).results?.filter((x) => x.columns.length).at(-1)?.rows ?? [];
  it("runs every sample from an empty database, twice", async () => {
    for (const x of SQL_SAMPLES.flatMap((g) => g.items)) {
      expect(await run(x.code, ""), x.title).toMatchObject({ ok: true });
      expect(await run(x.code), x.title).toMatchObject({ ok: true });
    }
  });
  it("shows in every experiment what its explanation says", async () => {
    for (const e of SQL_EXPERIMENTS) expect((await run(e.sql, SQL_PRESETS[e.preset].sql)).ok, e.title).toBe(!e.fails);
    const [edge, and, nul, upd, key, group] = SQL_EXPERIMENTS;
    expect((await rows(edge.sql, "students")).length - (await rows(edge.sql.replace(">=", ">"), "students")).length).toBe(1);
    expect((await rows(and.sql, "students")).length).toBe(1);
    expect((await rows(and.sql.replace("AND", "OR"), "students")).length).toBe(5);
    expect((await rows(nul.sql, "shop")).length).toBe(0);
    expect((await rows(nul.sql.replace("= NULL", "IS NULL"), "shop")).length).toBe(1);
    expect((await rows(upd.sql, "students")).filter((r) => r[3] === 100)).toHaveLength(8);
    expect((await run(key.sql.replace("101", "109"), SQL_PRESETS.students.sql)).ok).toBe(true);
    expect((await rows(group.sql, "students")).find((r) => r[0] === "B")?.[2]).toBe(81);
  });
});

it("the creative practice paper: its query returns the rows shown in the answer", async () => {
  const sql = readFileSync("content/ict/cq/model-01.txt", "utf8").match(/```sql\r?\n([\s\S]*?)```/)![1];
  const r = await run(sql, "CREATE TABLE Books (BookID INTEGER PRIMARY KEY, Title TEXT, Author TEXT, Price INTEGER); INSERT INTO Books VALUES (1,'প্রোগ্রামিং শিখি','রাশেদ',650),(2,'গল্পগুচ্ছ','রবীন্দ্রনাথ ঠাকুর',400),(3,'ডেটাবেজ পরিচিতি','নীলা',720);");
  expect(r.results![0].rows).toEqual([["প্রোগ্রামিং শিখি", "রাশেদ"], ["ডেটাবেজ পরিচিতি", "নীলা"]]);
});
