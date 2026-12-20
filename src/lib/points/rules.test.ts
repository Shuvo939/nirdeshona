import { describe, expect, it } from "vitest";

import { GROUP_OF, groupTotals, levelOf, POINT_SOURCES, POINTS, totalPoints } from "./rules";

describe("points", () => {
  it("adds sources with their weights", () => {
    expect(totalPoints({})).toBe(0);
    expect(totalPoints({ exam: 2, lesson: 2, course: 1 })).toBe(2 * 5 + 2 * 1 + 20);
  });
  it("gives every source a group and splits totals by it", () => {
    for (const s of POINT_SOURCES) expect(GROUP_OF[s]).toBeTruthy();
    expect(groupTotals({ exam: 1, accepted: 1, article: 1 })).toEqual({ learning: 5, helping: 40, creating: 25 });
  });
  it("values helping others above one's own study", () => {
    // One answer that helped someone beats passing an exam with a top score.
    expect(POINTS.answer).toBeGreaterThan(POINTS.exam + POINTS.topscore);
    // A best answer beats finishing a whole course.
    expect(POINTS.accepted).toBeGreaterThan(POINTS.course);
    // Reviewing someone's work beats a lesson, an exercise or a mastered card.
    for (const own of ["lesson", "exercise", "mastered", "goal"] as const) expect(POINTS.approve).toBeGreaterThan(POINTS[own]);
    const best = (g: string) => Math.max(...POINT_SOURCES.filter((s) => GROUP_OF[s] === g).map((s) => POINTS[s]));
    expect(best("helping")).toBeGreaterThan(best("learning"));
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
