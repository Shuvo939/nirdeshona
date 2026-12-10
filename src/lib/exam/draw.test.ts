import { describe, expect, it } from "vitest";

import { dailyAllowance, dhakaDayStart, drawnMarks, drawQuestions } from "./draw";

const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length];
};

describe("drawQuestions", () => {
  const pool = ["a", "b", "c", "d", "e"];
  it("keeps the whole paper in order without a draw or shuffle", () => {
    expect(drawQuestions(pool, null, false)).toEqual(pool);
    expect(drawQuestions(pool, 9, false)).toEqual(pool);
  });
  it("draws a set of the given size with no repeats", () => {
    for (let k = 0; k < 50; k++) {
      const d = drawQuestions(pool, 3, true);
      expect(d).toHaveLength(3);
      expect(new Set(d).size).toBe(3);
      d.forEach((x) => expect(pool).toContain(x));
    }
  });
  it("keeps the paper's order for a drawn set when not shuffling", () => {
    const d = drawQuestions(pool, 3, false, seq(0.9, 0.1, 0.5, 0.3));
    expect(d).toEqual([...d].sort());
  });
  it("can reach every question", () => {
    const seen = new Set<string>();
    for (let k = 0; k < 200; k++) drawQuestions(pool, 1, false).forEach((x) => seen.add(x));
    expect(seen.size).toBe(5);
  });
});

describe("daily allowance", () => {
  it("starts the day at midnight in Dhaka", () => {
    expect(dhakaDayStart(new Date("2026-12-10T17:59:00Z")).toISOString()).toBe("2026-12-09T18:00:00.000Z");
    expect(dhakaDayStart(new Date("2026-12-10T18:00:00Z")).toISOString()).toBe("2026-12-10T18:00:00.000Z");
  });
  it("counts only today's attempts", () => {
    const now = new Date("2026-12-10T10:00:00Z");
    const starts = [new Date("2026-12-10T01:00:00Z"), new Date("2026-12-09T17:00:00Z"), new Date("2026-12-10T09:00:00Z")];
    expect(dailyAllowance(starts, 3, now)).toEqual({ today: 2, left: 1, allowed: true });
    expect(dailyAllowance(starts, 2, now)).toEqual({ today: 2, left: 0, allowed: false });
    expect(dailyAllowance(starts, null, now)).toEqual({ today: 2, left: null, allowed: true });
  });
});

describe("drawnMarks", () => {
  it("scales the pool's marks to the drawn count", () => {
    expect(drawnMarks(100, 100, 25)).toBe(25);
    expect(drawnMarks(50, 20, null)).toBe(50);
    expect(drawnMarks(10, 3, 2)).toBe(6.7);
  });
});
