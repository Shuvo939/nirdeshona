import { describe, expect, it } from "vitest";

import { unit } from "@/lib/blog/rank";

import { FIRST_PAGE, LATER_PAGE, pickPool, planCards, slotsOfPage, studyTopics, weakSpots, weave, type PoolRow, type Stock } from "./activity-rules";

const FULL: Stock = { ask: false, going: true, questions: 10, exams: 5, lives: 2, groups: 6, courses: 3, quotes: 2, week: true };

describe("activity cards in the feed", () => {
  it("starts with unfinished work, then a live exam", () => {
    expect(planCards(FULL).slice(0, 2).map((s) => s.kind)).toEqual(["continue", "live"]);
  });
  it("never puts the same kind twice in a row while others are left, and numbers each kind from 0", () => {
    const plan = planCards(FULL);
    for (let i = 1; i < plan.length; i++) expect(plan[i].kind).not.toBe(plan[i - 1].kind);
    expect(plan.filter((s) => s.kind === "question").map((s) => s.n)).toEqual([...Array(plan.filter((s) => s.kind === "question").length).keys()]);
    expect(plan.filter((s) => s.kind === "groups")).toHaveLength(1);
  });
  it("leaves out the kinds a reader turned off, but never their own unfinished work", () => {
    const kinds = planCards({ ...FULL, off: ["question", "course", "continue"] }).map((s) => s.kind);
    expect(kinds).not.toContain("question");
    expect(kinds).not.toContain("course");
    expect(kinds).toContain("continue");
  });
  it("ends when there is nothing, or only one kind, left", () => {
    expect(planCards({ ask: false, going: false, questions: 0, exams: 0, lives: 0, groups: 0, courses: 0, quotes: 0, week: false })).toEqual([]);
    expect(planCards({ ask: true, going: false, questions: 3, exams: 0, lives: 0, groups: 0, courses: 0, quotes: 0, week: false }).map((s) => s.kind)).toEqual(["class", "question"]);
  });
  it("pages the plan without gaps or repeats", () => {
    const plan = planCards(FULL);
    expect([0, 1, 2].flatMap((p) => slotsOfPage(plan, p))).toEqual(plan.slice(0, FIRST_PAGE + 2 * LATER_PAGE));
  });
  it("weaves cards between posts, opening with a post", () => {
    const out = weave([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ["a", "b", "c", "d", "e"]);
    expect(out[0]).toBe(1);
    expect(out).toHaveLength(15);
    for (let i = 1; i < out.length; i++) expect(typeof out[i] === "string" && typeof out[i - 1] === "string").toBe(false);
    expect(weave([], ["a"])).toEqual(["a"]);
  });
});

describe("which question the feed asks", () => {
  const pool: PoolRow[] = [
    ...Array.from({ length: 20 }, (_, i): PoolRow => [`p${i}`, "physics", "motion"]),
    ...Array.from({ length: 20 }, (_, i): PoolRow => [`c${i}`, "chemistry", "atoms"]),
    ...Array.from({ length: 20 }, (_, i): PoolRow => [`h${i}`, "history", "kings"]),
  ];
  const base = { takes: (s: string | null) => s !== "history", seen: new Set<string>(), unit: (id: string) => unit(`x:${id}`), limit: 10 };
  it("asks only what the reader studies, and subjects take turns", () => {
    const ids = pickPool(pool, { ...base, results: [] }).map((x) => x.id[0]);
    expect(ids).not.toContain("h");
    expect(ids.filter((x) => x === "p").length).toBeGreaterThan(2);
    expect(ids.filter((x) => x === "c").length).toBeGreaterThan(2);
  });
  it("leans to the weak chapter and says so", () => {
    const got = pickPool(pool, { ...base, results: [{ subject: "physics", chapter: "motion", n: 10, pct: 0.3 }, { subject: "chemistry", chapter: "atoms", n: 10, pct: 0.9 }] });
    expect(got[0].id[0]).toBe("p");
    expect(got[0].weak).toBe(true);
    expect(got.filter((x) => x.id[0] === "p").length).toBeGreaterThan(5);
  });
  it("brings an answered question back only when nothing else is left", () => {
    const seen = new Set(Array.from({ length: 19 }, (_, i) => `p${i}`));
    const only = pool.filter((r) => r[1] === "physics");
    expect(pickPool(only, { ...base, results: [], seen })[0].id).toBe("p19");
  });
  it("calls a spot weak only after enough answers", () => {
    expect(weakSpots([{ subject: "physics", chapter: "motion", n: 2, pct: 0 }]).chapters.size).toBe(0);
    expect(weakSpots([{ subject: "physics", chapter: null, n: 3, pct: 0.2 }, { subject: "physics", chapter: "motion", n: 3, pct: 0.4 }]).subjects.has("physics")).toBe(true);
  });
});

describe("study as feed topics", () => {
  it("counts answers and courses under the subject's plain name", () => {
    const t = studyTopics([{ subject: "gk8", chapter: null, n: 20, pct: 0.9 }], ["ict"]);
    expect(t["sub:gk"]).toBeGreaterThan(2);
    expect(t["sub:ict"]).toBe(2);
  });
});
