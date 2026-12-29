import { beforeEach, describe, expect, it, vi } from "vitest";

/* What happens when the course's facts, or the learner's, can't be read: nothing Pro opens, nothing free closes. */
const db = vi.hoisted(() => ({ down: false, course: null as null | Record<string, unknown>, lessons: [] as Record<string, unknown>[], tier: "free" as "free" | "pro" | "down", tierAsked: 0 }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/courses", () => ({}));
vi.mock("@/lib/courses/news", () => ({ newestNews: async () => null }));
vi.mock("@/lib/settings", () => ({ setting: async () => 1 }));
vi.mock("@/lib/db", () => {
  let n = 0;
  return {
    db: {
      select: () => ({
        from: () => ({
          where: async () => {
            if (db.down) throw new Error("database down");
            return n++ % 2 === 0 ? (db.course ? [db.course] : (n--, [])) : db.lessons;
          },
        }),
      }),
    },
  };
});
vi.mock("@/lib/courses/access", async () => ({
  ...(await import("@/lib/courses/access-rules")),
  courseTier: async () => {
    db.tierAsked++;
    if (db.tier === "down") throw new Error("database down");
    return db.tier;
  },
}));

const KIT = { kit: { id: "t", unit: "ch" }, units: [{ n: 1, lessons: [{ slug: "a" }, { slug: "b" }, { slug: "c" }] }, { n: 2, lessons: [{ slug: "d" }] }] } as never;
const course = (access: string, proTools: string[] = []) => ({ id: "c", slug: "t", status: "published", access, proTools, freeSets: 2, priceBdt: null, compareBdt: null, certificate: true });
const FREE = { id: "1", key: "ch1/a", pro: false, preview: false };
const PRO = { id: "2", key: "ch1/b", pro: true, preview: false };
const PREVIEW = { id: "3", key: "ch1/c", pro: true, preview: true };

async function fresh() {
  vi.resetModules();
  return import("./access");
}
beforeEach(() => Object.assign(db, { down: false, course: course("mixed", ["labs"]), lessons: [FREE, PRO, PREVIEW], tier: "free", tierAsked: 0 }));

describe("facts can't be read", () => {
  it("nothing opens and nobody is told to buy", async () => {
    db.down = true;
    const a = await fresh();
    for (const user of [null, "u"]) {
      expect(await a.kitMay(KIT, user, { lesson: "ch1/b" })).toBe("unknown");
      expect(await a.kitMay(KIT, user, { tool: "labs" })).toBe("unknown");
    }
    await expect(a.kitCourse(KIT)).rejects.toThrow();
  });
  it("no course row is not a free course, and isn't remembered", async () => {
    db.course = null;
    const a = await fresh();
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/a" })).toBe("unknown");
    db.course = course("free");
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/a" })).toBe("open");
  });
  it("a lesson without its row stays shut in a mixed or Pro course", async () => {
    for (const access of ["mixed", "pro"]) {
      db.course = course(access);
      const a = await fresh();
      expect(await a.kitMay(KIT, "u", { lesson: "ch1/new" })).toBe("unknown");
      expect(a.kitVerdict(KIT, await a.kitCourse(KIT), { lesson: "ch1/new" }, "pro")).toBe("open");
    }
  });
  it("the learner's plan can't be read: Pro is shut without the word buy, free stays open", async () => {
    db.tier = "down";
    const a = await fresh();
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/b" })).toBe("unknown");
    expect(await a.kitMay(KIT, "u", { tool: "labs" })).toBe("unknown");
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/a" })).toBe("open");
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/c" })).toBe("open");
    expect(await a.kitMay(KIT, "u", { tool: "tests" })).toBe("open");
  });
});

describe("a free course is never shut by mistake", () => {
  it("opens everything, also a lesson without a row, and never asks for the plan", async () => {
    Object.assign(db, { course: course("free", ["labs", "tests"]), tier: "down" });
    const a = await fresh();
    for (const user of [null, "u"]) {
      for (const key of ["ch1/a", "ch1/b", "ch1/new"]) expect(await a.kitMay(KIT, user, { lesson: key })).toBe("open");
      for (const tool of ["labs", "challenges", "playground", "tests", "tutor"] as const) expect(await a.kitMay(KIT, user, { tool: tool })).toBe("open");
    }
    expect(db.tierAsked).toBe(0);
  });
});

describe("facts are there", () => {
  it("free, Pro and signed out", async () => {
    let a = await fresh();
    expect(await a.kitMay(KIT, null, { lesson: "ch1/b" })).toBe("pro");
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/b" })).toBe("pro");
    expect(await a.kitMay(KIT, "u", { tool: "labs" })).toBe("pro");
    db.tier = "pro";
    a = await fresh();
    expect(await a.kitMay(KIT, "u", { lesson: "ch1/b" })).toBe("open");
    expect(await a.kitMay(KIT, "u", { tool: "labs" })).toBe("open");
    expect(await a.kitMay(KIT, null, { lesson: "ch1/b" })).toBe("pro");
  });
  it("answers: 402 for Pro, 503 when not known, none when open", async () => {
    const { closedBy } = await import("./api");
    expect(closedBy("open")).toBeNull();
    expect(closedBy("pro")!.status).toBe(402);
    expect(closedBy("unknown")!.status).toBe(503);
    expect(await closedBy("unknown")!.json()).toEqual({ error: "unavailable" });
  });
});

describe("practice sets and a unit's check", () => {
  it("the first few sets are free, the rest go with the tests", async () => {
    for (const [access, tools, third] of [["pro", [], "pro"], ["mixed", ["tests"], "pro"], ["mixed", ["labs"], "open"], ["free", ["tests"], "open"]] as const) {
      db.course = course(access, [...tools]);
      const a = await fresh();
      expect(await a.kitMay(KIT, null, { set: 1 })).toBe("open");
      expect(await a.kitMay(KIT, null, { set: 2 })).toBe("open");
      expect(await a.kitMay(KIT, "u", { set: 3 }), `${access} ${tools}`).toBe(third);
    }
    db.course = { ...course("pro"), freeSets: 0 };
    let a = await fresh();
    expect(await a.kitMay(KIT, null, { set: 1 })).toBe("pro");
    for (const odd of [0, -1, NaN]) expect(await a.kitMay(KIT, null, { set: odd })).toBe("pro");
    db.tier = "pro";
    a = await fresh();
    expect(await a.kitMay(KIT, "u", { set: 9 })).toBe("open");
  });
  it("a check goes as far as the learner's lessons do", async () => {
    let a = await fresh();
    const slugs = (n: number, tier: "free" | "pro", c: Awaited<ReturnType<typeof a.kitCourse>>) => a.openChecks(KIT, c, n, tier).map((l) => l.slug);
    const c = await a.kitCourse(KIT);
    expect(slugs(1, "free", c)).toEqual(["a", "c"]);
    expect(slugs(1, "pro", c)).toEqual(["a", "b", "c"]);
    expect(slugs(1, "pro", null)).toEqual([]);
    expect(await a.kitMay(KIT, null, a.askOf("ch1/test"))).toBe("open");
    // Its lesson has no row: not known, so not opened.
    expect(await a.kitMay(KIT, null, a.askOf("ch2/test"))).toBe("unknown");
    db.course = course("pro");
    db.lessons = [FREE, PRO];
    db.lessons.push({ id: "4", key: "ch1/c", pro: false, preview: false });
    a = await fresh();
    expect(await a.kitMay(KIT, "u", a.askOf("ch1/test"))).toBe("pro");
    expect(a.askOf("ch1/a")).toEqual({ lesson: "ch1/a" });
  });
  it("an API that forgets to ask the gate gives an error, not the answer", async () => {
    const { courseApi } = await import("./api");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const call = (door: "sets POST" | "me GET") => courseApi(door, async () => Response.json({ secret: 1 }))(new Request("https://x"), {});
    expect((await call("sets POST")).status).toBe(500);
    expect((await call("me GET")).status).toBe(200);
  });
});
