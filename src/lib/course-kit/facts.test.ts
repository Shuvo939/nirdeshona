import { beforeEach, describe, expect, it, vi } from "vitest";

/* Who may open what: database → file. The database is the master copy; the file never says more than it does. */
const w = vi.hoisted(() => ({ files: new Map<string, string>(), bucketDown: false, writes: 0, onWrite: null as null | (() => void), course: null as null | Record<string, unknown>, lessons: [] as Record<string, unknown>[], queries: 0 }));
vi.mock("server-only", () => ({}));
vi.mock("./files", () => ({
  readFile: async (n: string) => {
    if (w.bucketDown) throw new Error("down");
    return w.files.get(n) ?? null;
  },
  writeFile: async (n: string, t: string) => {
    if (w.bucketDown) throw new Error("down");
    w.writes++;
    w.files.set(n, t);
    w.onWrite?.();
  },
}));
vi.mock("@/lib/db", () => {
  const chain = (rows: () => unknown[]): unknown => new Proxy(() => {}, { get: (_t, k) => (k === "then" ? (ok: (v: unknown) => void) => ok(rows()) : () => chain(rows)) });
  return { db: { select: (f: object) => (w.queries++, chain(() => ("access" in f ? (w.course ? [{ ...w.course }] : []) : "preview" in f ? w.lessons.map((l) => ({ ...l })) : []))) } };
});
const NAME = "eng2/facts.v1.json";
const fresh = async () => (vi.resetModules(), import("./facts"));
beforeEach(() => {
  w.files.clear();
  Object.assign(w, { bucketDown: false, writes: 0, onWrite: null, queries: 0, course: { id: "c", slug: "hsc-english-2nd", status: "draft", access: "free", proTools: [], freeSets: 2, priceBdt: null, compareBdt: null, certificate: true }, lessons: [{ id: "1", key: "m1/a", pro: false, preview: false }, { id: "2", key: null, pro: true, preview: false }] });
});

describe("the facts file", () => {
  it("is written once from the database when there is none, then read without it", async () => {
    const f = await fresh();
    expect(await f.readFacts("eng2")).toMatchObject({ access: "free", lessons: { "m1/a": { id: "1", pro: false, preview: false } } });
    w.queries = 0;
    expect(await f.readFacts("eng2")).toMatchObject({ access: "free" });
    expect(w.queries).toBe(0);
  });
  it("follows a change, and is left alone without one", async () => {
    const f = await fresh();
    expect(await f.writeFacts("eng2")).toBe(true);
    expect(await f.writeFacts("eng2")).toBe(false);
    w.course!.access = "pro";
    expect(await f.writeFacts("eng2")).toBe(true);
    expect((await f.readFacts("eng2"))!.access).toBe("pro");
  });
  it("two saves at once: the later one stands", async () => {
    const f = await fresh();
    w.onWrite = () => {
      w.course!.access = "pro";
      w.onWrite = null;
    };
    await f.writeFacts("eng2");
    expect(JSON.parse(w.files.get(NAME)!).access).toBe("pro");
    expect(w.writes).toBe(2);
  });
  it("the bucket down: saving says so, reading is an error; never a guess", async () => {
    const f = await fresh();
    w.bucketDown = true;
    await expect(f.writeFacts("eng2")).rejects.toThrow();
    await expect(f.readFacts("eng2")).rejects.toThrow();
  });
  it("a file of another shape is an error; no row is null and leaves no file", async () => {
    const f = await fresh();
    for (const bad of ['{"v":2,"id":"c","access":"free","lessons":{}}', '{"v":1,"id":"c","access":"all","lessons":{}}', "null", "{"]) {
      w.files.set(NAME, bad);
      await expect(f.readFacts("eng2"), bad).rejects.toThrow();
    }
    w.files.clear();
    w.course = null;
    expect(await f.readFacts("eng2")).toBeNull();
    expect(w.files.size).toBe(0);
  });
  it("nobody's purchase or plan is in it", async () => {
    const f = await fresh();
    await f.writeFacts("eng2");
    expect(Object.keys(JSON.parse(w.files.get(NAME)!)).sort()).toEqual(["access", "certificate", "compareBdt", "freeSets", "id", "lessons", "newsAt", "popup", "priceBdt", "proTools", "slug", "status", "v"]);
  });
});
