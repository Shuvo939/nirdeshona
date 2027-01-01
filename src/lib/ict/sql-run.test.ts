import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

import { beforeAll, describe, expect, it } from "vitest";

import { CHALLENGES } from "./content/challenges";
import { CHAPTERS } from "./content";
import { cq6Setup } from "./content/bank/ch6";
import { cq6 } from "./content/bank/cq/ch6";
import { SQL_EXPERIMENTS } from "./playground";
import { codeOf, samplesOf } from "./samples-file";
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
    const last = (r: Out) => r.results?.filter((x) => x.columns.length).at(-1);
    for (const c of CHALLENGES.filter((x) => x.lang === "sql")) {
      const setup = SQL_PRESETS[c.setup ?? "students"].sql;
      expect(await run(c.solution, setup), c.key).toMatchObject({ ok: true });
      const see = c.tests[0].input;
      const after = last(await run(see || c.solution));
      expect(after?.rows.length, c.key).toBeGreaterThan(0);
      // A change must show: the table is not what it was before.
      if (see) expect(JSON.stringify(after), c.key).not.toBe(JSON.stringify(last(await run(see, setup))));
    }
  });
});

describe("SQL in the playground", () => {
  const rows = async (sql: string, preset: string) => (await run(sql, SQL_PRESETS[preset].sql)).results?.filter((x) => x.columns.length).at(-1)?.rows ?? [];
  it("runs every sample from an empty database", async () => {
    for (const x of samplesOf("sql")) {
      const r = await run(codeOf(x).map((f) => f.code).join("\n"), "");
      expect(r, x.title).toMatchObject({ ok: true });
      expect(r.results?.some((t) => t.rows.length), x.title).toBe(true);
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

describe("SQL of the model papers, the chapter checks and the practicals", () => {
  const SETUP: Record<string, string> = {
    "cq-models/m1.txt": "CREATE TABLE player (pid INTEGER PRIMARY KEY, name TEXT, house TEXT, points INTEGER); INSERT INTO player VALUES (1,'আবির','পদ্মা',12),(2,'নিশি','মেঘনা',20),(3,'রাফাত','পদ্মা',8),(4,'তুলি','যমুনা',15);",
    "cq-models/m2.txt": "CREATE TABLE bus (bus_no INTEGER PRIMARY KEY, route TEXT); CREATE TABLE trip (trip_id INTEGER PRIMARY KEY, bus_no INTEGER, trip_date TEXT, income INTEGER); INSERT INTO bus VALUES (11,'খুলনা'),(12,'সিলেট'); INSERT INTO trip VALUES (1,11,'2026-03-01',6200),(2,11,'2026-03-02',4800),(3,12,'2026-03-02',7000);",
    "cq-models/m4.txt": "CREATE TABLE donor (donor_id INTEGER PRIMARY KEY, name TEXT, blood_group TEXT, phone TEXT, last_date TEXT, weight INTEGER); INSERT INTO donor VALUES (1,'ক','O+','1','2026-08-15',105);",
    "cq-models/m5.txt": "CREATE TABLE orders (oid INTEGER PRIMARY KEY, customer TEXT, amount INTEGER, status TEXT); INSERT INTO orders VALUES (1,'রুবি',1200,'delivered'),(2,'সজল',450,'pending'),(3,'রুবি',300,'pending'),(4,'মিথিলা',2200,'cancelled');",
    "cq-models/check.txt": "CREATE TABLE book (bid INTEGER PRIMARY KEY, title TEXT, writer TEXT, price INTEGER, copies INTEGER); INSERT INTO book VALUES (1,'নদীর গল্প','সুমনা',180,4),(2,'সহজ বিজ্ঞান','ইমরান',250,0),(3,'গণিতের মজা','ইমরান',320,2),(4,'পাহাড়ে ভ্রমণ','লাবণ্য',150,5);",
    "practical.txt": "",
  };
  /** What the last query of each block shows, first column. */
  const SHOWS: Record<string, unknown[][]> = {
    "cq-models/m1.txt": [["নিশি", "তুলি", "আবির"], [], ["নিশি", "তুলি", "রাফাত", "আবির"]],
    "cq-models/m2.txt": [[1]],
    "cq-models/m4.txt": [["ক"]],
    "cq-models/m5.txt": [[2, 3], [], [], [2, 3]],
    "cq-models/check.txt": [["গণিতের মজা"], [1, 2, 3, 4], []],
    "practical.txt": [["ব্যাগ", "বোতল"]],
  };
  it.each(Object.keys(SETUP))("%s", async (file) => {
    await run("", SETUP[file]);
    const blocks = [...readFileSync(`content/ict/${file}`, "utf8").replace(/\r\n/g, "\n").matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1]);
    const got: unknown[][] = [];
    for (const sql of blocks) {
      const r = await run(sql);
      expect(r.ok, `${sql}\n${r.error}`).toBe(true);
      got.push(r.results!.filter((x) => x.columns.length).at(-1)?.rows.map((x) => x[0]) ?? []);
    }
    expect(got).toEqual(SHOWS[file]);
  });
});
