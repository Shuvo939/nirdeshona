import { describe, expect, it } from "vitest";

import { criteriaProblem, needsCriteria, splitMarks } from "./criteria";

const sum = (c: { maxScore: number }[]) => c.reduce((s, x) => s + x.maxScore, 0);

describe("splitMarks", () => {
  it("shares the marks in half steps that add up exactly", () => {
    for (const marks of [0.5, 1, 1.5, 2, 3, 4, 5, 10])
      for (let n = 1; n <= 12; n++) {
        const c = splitMarks(marks, Array.from({ length: n }, (_, i) => `p${i}`), "bn");
        expect(sum(c)).toBe(marks);
        expect(c.every((x) => x.maxScore >= 0.5 && Number.isInteger(x.maxScore * 2))).toBe(true);
      }
    expect(splitMarks(1, ["a", "b", "c"], "bn")).toEqual([{ name: "a", maxScore: 0.5 }, { name: "b; c", maxScore: 0.5 }]);
    expect(splitMarks(5, ["a", "b", "c"], "bn").map((c) => c.maxScore)).toEqual([2, 1.5, 1.5]);
  });
  it("judges a short answer without key points as one whole, and never a long one", () => {
    expect(splitMarks(1, [], "en")).toEqual([{ name: "Correct answer", maxScore: 1 }]);
    expect(splitMarks(10, [" "], "en")).toEqual([]);
    expect(splitMarks(0.25, ["a", "b"], "en")).toEqual([{ name: "a; b", maxScore: 0.25 }]);
  });
});

describe("criteriaProblem", () => {
  it("asks for criteria only where the AI may mark an answer", () => {
    expect(needsCriteria({ type: "creative", evaluation: "ai" })).toBe(false);
    expect(needsCriteria({ type: "comprehension", evaluation: "ai" })).toBe(false);
    expect(needsCriteria({ type: "mcq_single", evaluation: "rule" })).toBe(false);
    expect(needsCriteria({ type: "grammar", evaluation: "hybrid" })).toBe(true);
  });
  it("wants a sum equal to the marks", () => {
    const q = { type: "written", evaluation: "ai", marks: 1 };
    expect(criteriaProblem(q, null)).toBe("missing");
    expect(criteriaProblem(q, [])).toBe("missing");
    expect(criteriaProblem(q, [{ maxScore: 0.5 }])).toBe("sum");
    expect(criteriaProblem(q, [{ maxScore: 0.33 }, { maxScore: 0.33 }, { maxScore: 0.34 }])).toBeNull();
  });
});
