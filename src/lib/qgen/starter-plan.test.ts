import { describe, expect, it } from "vitest";

import { callsFor, gapOf, languageFor, planBatch, type StarterUnit } from "./starter-plan";

const u = (subjectId: string, rank: number, active: number, extra: Partial<StarterUnit> = {}): StarterUnit => ({ rank, subjectId, chapterId: null, target: 40, active, waiting: 0, pending: 0, ...extra });
const wide = { batch: 20, room: 1000, calls: Infinity, maxJobs: 10 };

describe("starter plan", () => {
  it("counts waiting and pending towards the target", () => {
    expect(gapOf({ target: 40, active: 10, waiting: 5, pending: 20 })).toBe(5);
    expect(gapOf({ target: 40, active: 50, waiting: 0, pending: 0 })).toBe(0);
  });

  it("fills priority levels first, the emptiest unit first, in batch-sized jobs", () => {
    const jobs = planBatch([u("hsc-a", 1, 0), u("ssc-full", 0, 40), u("ssc-half", 0, 20), u("ssc-empty", 0, 0)], { ...wide, maxJobs: 3 });
    expect(jobs).toEqual([
      { subjectId: "ssc-empty", chapterId: null, count: 20 },
      { subjectId: "ssc-half", chapterId: null, count: 20 },
      { subjectId: "hsc-a", chapterId: null, count: 20 },
    ]);
  });

  it("stops at review capacity and at today's AI calls", () => {
    expect(planBatch([u("a", 0, 0), u("b", 0, 0)], { ...wide, room: 25 }).map((j) => j.count)).toEqual([20, 5]);
    expect(planBatch([u("a", 0, 0), u("b", 0, 0)], { ...wide, room: 23 }).map((j) => j.count)).toEqual([20]);
    expect(planBatch([u("a", 0, 0)], { ...wide, room: 0 })).toEqual([]);
    // 6 calls left = 15 questions.
    expect(planBatch([u("a", 0, 0), u("b", 0, 0)], { ...wide, calls: 6 }).map((j) => j.count)).toEqual([15]);
    expect(callsFor(20)).toBe(8);
  });

  it("asks only for the gap, and skips full units", () => {
    expect(planBatch([u("a", 0, 37), u("b", 0, 40)], wide)).toEqual([{ subjectId: "a", chapterId: null, count: 3 }]);
  });

  it("generates English subjects in English", () => {
    expect(languageFor("english-1st-paper")).toBe("en");
    expect(languageFor("bangla-1st-paper")).toBe("bn");
  });
});
