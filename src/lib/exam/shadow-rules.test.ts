import { describe, expect, it } from "vitest";

import { changedOften, compareShadows, inShadow, type ShadowPair } from "./shadow-rules";

const pair = (oldScore: number, newScore: number | null, teacher: number | null = null, unsure = false): ShadowPair => ({ answerId: "a", questionId: "q", stem: "s", subject: null, oldScore, newScore, maxScore: 5, unsure, problem: null, teacher });

describe("shadow marking", () => {
  it("takes about the share that was set, and always the same answers", () => {
    const ids = Array.from({ length: 5000 }, (_, i) => `3f2a-${i}-answer`);
    const ten = ids.filter((id) => inShadow(id, 10));
    expect(ten.length / ids.length).toBeGreaterThan(0.08);
    expect(ten.length / ids.length).toBeLessThan(0.12);
    expect(ids.filter((id) => inShadow(id, 10))).toEqual(ten);
    // A bigger share keeps the ones already in.
    expect(ten.every((id) => inShadow(id, 25))).toBe(true);
    expect(ids.some((id) => inShadow(id, 0))).toBe(false);
    expect(ids.every((id) => inShadow(id, 100))).toBe(true);
  });

  it("compares the two marks, and both with the teacher's", () => {
    const c = compareShadows([pair(3, 3), pair(3, 3.5, 3.5), pair(2, 4, 4, true), pair(1, null)]);
    expect(c).toMatchObject({ answers: 4, usable: 0.75, close: 2 / 3, teachers: 2, oldNear: 0.5, newNear: 1 });
    expect(c.unsure).toBeCloseTo(1 / 3);
    expect(c.bias).toBeCloseTo(2.5 / 3);
    expect(c.apart.map((r) => r.newScore)).toEqual([4]);
    expect(compareShadows([])).toMatchObject({ answers: 0, usable: null, close: null, bias: null, apart: [] });
  });

  it("warns only after enough reviews, and never with the limit off", () => {
    expect(changedOften({ reviewed: 19, changed: 19 }, 30)).toBe(false);
    expect(changedOften({ reviewed: 20, changed: 6 }, 30)).toBe(false);
    expect(changedOften({ reviewed: 20, changed: 7 }, 30)).toBe(true);
    expect(changedOften({ reviewed: 20, changed: 20 }, 0)).toBe(false);
  });
});
