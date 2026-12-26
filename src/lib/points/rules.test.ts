import { describe, expect, it } from "vitest";

import { GROUP_OF, groupTotals, levelOf, POINT_SOURCES, POINTS, totalPoints } from "./rules";

describe("points", () => {
  it("adds sources with their weights", () => {
    expect(totalPoints({})).toBe(0);
    expect(totalPoints({ useful: 2, reply: 2, article: 1 })).toBe(2 * 8 + 2 * 2 + 25);
  });
  it("gives every source a group and splits totals by it", () => {
    for (const s of POINT_SOURCES) expect(GROUP_OF[s]).toBeTruthy();
    expect(groupTotals({ useful: 1, article: 1 })).toEqual({ helping: 8, creating: 25 });
  });
  it("counts only what a member gives to others, never their own study", () => {
    for (const own of ["exam", "topscore", "lesson", "course", "exercise", "mastered", "goal"]) expect(POINT_SOURCES as readonly string[]).not.toContain(own);
    // A comment that helped someone beats just commenting or reacting.
    expect(POINTS.useful).toBeGreaterThan(POINTS.reply);
    expect(POINTS.reply).toBeGreaterThan(POINTS.cheer);
  });
  it("finds the level and progress", () => {
    expect(levelOf(0)).toMatchObject({ level: 1, next: 50, progress: 0 });
    expect(levelOf(49).level).toBe(1);
    expect(levelOf(50)).toMatchObject({ level: 2, min: 50, next: 150, progress: 0 });
    expect(levelOf(100).progress).toBeCloseTo(0.5);
    expect(levelOf(10000)).toMatchObject({ level: 8, next: null, progress: 1 });
    expect(levelOf(-5).level).toBe(1);
  });
});
