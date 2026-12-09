import { describe, expect, it } from "vitest";

import { levelOf, totalPoints } from "./rules";

describe("points", () => {
  it("adds sources with their weights", () => {
    expect(totalPoints({})).toBe(0);
    expect(totalPoints({ comment: 3, lesson: 2, course: 1 })).toBe(3 * 2 + 2 * 5 + 50);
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
