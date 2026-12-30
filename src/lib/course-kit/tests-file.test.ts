import { beforeEach, describe, expect, it, vi } from "vitest";

/* What the question bank has for a course: database → file → pages. */
const w = vi.hoisted(() => ({ files: new Map<string, string>(), down: false, bankDown: false, asked: 0, n: 5 }));
vi.mock("server-only", () => ({}));
vi.mock("./files", () => ({
  readFile: async (f: string) => {
    if (w.down) throw new Error("down");
    return w.files.get(f) ?? null;
  },
  writeFile: async (f: string, t: string) => void w.files.set(f, t),
}));
vi.mock("./question-bank", () => ({
  bankOf: async () => {
    w.asked++;
    if (w.bankDown) throw new Error("database down");
    return { subjectId: "s", chapters: { 1: { id: "x", questions: w.n, board: 1 } } };
  },
  papersOf: async () => [],
}));
const fresh = async () => (vi.resetModules(), import("./tests-file"));
beforeEach(() => {
  w.files.clear();
  Object.assign(w, { down: false, bankDown: false, asked: 0, n: 5 });
});

describe("the tests file", () => {
  it("is made once, then read without the database, and has counts only", async () => {
    const f = await fresh();
    expect(await f.kitTests("ict")).toEqual({ v: 1, chapters: { 1: { questions: 5, board: 1 } }, papers: [] });
    w.asked = 0;
    await (await fresh()).kitTests("ict");
    expect(w.asked).toBe(0);
  });
  it("only a changed one is written, and only courses with a subject in the bank have one", async () => {
    const f = await fresh();
    expect(await f.testsUpkeep()).toEqual(["ict"]);
    expect(await f.testsUpkeep()).toEqual([]);
    w.n = 6;
    expect(await f.testsUpkeep()).toEqual(["ict"]);
    expect([...w.files.keys()]).toEqual(["ict/tests.v1.json"]);
    expect(await f.kitTests("eng2")).toMatchObject({ papers: [] });
  });
  it("nothing readable is an error, so the last good page stays", async () => {
    const f = await fresh();
    w.bankDown = true;
    await expect(f.kitTests("ict")).rejects.toThrow("database down");
    w.down = true;
    await expect((await fresh()).kitTests("ict")).rejects.toThrow("down");
    expect(w.files.size).toBe(0);
  });
});
