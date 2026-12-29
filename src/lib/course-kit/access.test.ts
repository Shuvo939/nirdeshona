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

const KIT = { kit: { id: "t", unit: "ch" }, units: [] } as never;
const course = (access: string, proTools: string[] = []) => ({ id: "c", slug: "t", status: "published", access, proTools, priceBdt: null, compareBdt: null, certificate: true });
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
      expect(await a.kitLessonFor(KIT, user, "ch1/b")).toBe("unknown");
      expect(await a.kitToolFor(KIT, user, "labs")).toBe("unknown");
    }
    await expect(a.kitCourse(KIT)).rejects.toThrow();
  });
  it("no course row is not a free course, and isn't remembered", async () => {
    db.course = null;
    const a = await fresh();
    expect(await a.kitLessonFor(KIT, "u", "ch1/a")).toBe("unknown");
    db.course = course("free");
    expect(await a.kitLessonFor(KIT, "u", "ch1/a")).toBe("open");
  });
  it("a lesson without its row stays shut in a mixed or Pro course", async () => {
    for (const access of ["mixed", "pro"]) {
      db.course = course(access);
      const a = await fresh();
      expect(await a.kitLessonFor(KIT, "u", "ch1/new")).toBe("unknown");
      expect(a.kitLessonVerdict(await a.kitCourse(KIT), "ch1/new", "pro")).toBe("open");
    }
  });
  it("the learner's plan can't be read: Pro is shut without the word buy, free stays open", async () => {
    db.tier = "down";
    const a = await fresh();
    expect(await a.kitLessonFor(KIT, "u", "ch1/b")).toBe("unknown");
    expect(await a.kitToolFor(KIT, "u", "labs")).toBe("unknown");
    expect(await a.kitLessonFor(KIT, "u", "ch1/a")).toBe("open");
    expect(await a.kitLessonFor(KIT, "u", "ch1/c")).toBe("open");
    expect(await a.kitToolFor(KIT, "u", "tests")).toBe("open");
  });
});

describe("a free course is never shut by mistake", () => {
  it("opens everything, also a lesson without a row, and never asks for the plan", async () => {
    Object.assign(db, { course: course("free", ["labs", "tests"]), tier: "down" });
    const a = await fresh();
    for (const user of [null, "u"]) {
      for (const key of ["ch1/a", "ch1/b", "ch1/new"]) expect(await a.kitLessonFor(KIT, user, key)).toBe("open");
      for (const tool of ["labs", "challenges", "playground", "tests", "tutor"] as const) expect(await a.kitToolFor(KIT, user, tool)).toBe("open");
    }
    expect(db.tierAsked).toBe(0);
  });
});

describe("facts are there", () => {
  it("free, Pro and signed out", async () => {
    let a = await fresh();
    expect(await a.kitLessonFor(KIT, null, "ch1/b")).toBe("pro");
    expect(await a.kitLessonFor(KIT, "u", "ch1/b")).toBe("pro");
    expect(await a.kitToolFor(KIT, "u", "labs")).toBe("pro");
    db.tier = "pro";
    a = await fresh();
    expect(await a.kitLessonFor(KIT, "u", "ch1/b")).toBe("open");
    expect(await a.kitToolFor(KIT, "u", "labs")).toBe("open");
    expect(await a.kitLessonFor(KIT, null, "ch1/b")).toBe("pro");
  });
  it("answers: 402 for Pro, 503 when not known, none when open", async () => {
    const { closedBy } = await import("./api");
    expect(closedBy("open")).toBeNull();
    expect(closedBy("pro")!.status).toBe(402);
    expect(closedBy("unknown")!.status).toBe(503);
    expect(await closedBy("unknown")!.json()).toEqual({ error: "unavailable" });
  });
});
