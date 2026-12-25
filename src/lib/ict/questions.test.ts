import { describe, expect, it } from "vitest";

import { isRight, normNumber, normOutput, normText, questionProblems, seededOrder, type Question } from "./questions";

describe("normalising answers", () => {
  it("text: case, spaces, Bangla digits, end marks", () => {
    expect(normText("  ব্যান্ডউইথ।  ")).toBe("ব্যান্ডউইথ");
    expect(normText("Full  Duplex")).toBe("full duplex");
    expect(normText("২৫৬")).toBe("256");
  });
  it("numbers: every way of writing a base", () => {
    expect(normNumber("(1010)₂", 2)).toBe("1010");
    expect(normNumber("0b001010", 2)).toBe("1010");
    expect(normNumber("১০১০", 2)).toBe("1010");
    expect(normNumber("0x1f", 16)).toBe("1F");
    expect(normNumber("(2F)16", 16)).toBe("2F");
    expect(normNumber("12.500", 10)).toBe("12.5");
  });
  it("output: trailing spaces and the last newline", () => {
    expect(normOutput("a = 5  \nb\n\n")).toBe("a = 5\nb");
  });
});

describe("isRight", () => {
  const cases: [Question, Parameters<typeof isRight>[1], boolean][] = [
    [{ q: "?", options: ["a", "b"], a: 1, why: "." }, { kind: "mcq", pick: 1 }, true],
    [{ kind: "multi", q: "?", options: ["a", "b", "c"], a: [0, 2], why: "." }, { kind: "multi", picks: [2, 0] }, true],
    [{ kind: "multi", q: "?", options: ["a", "b", "c"], a: [0, 2], why: "." }, { kind: "multi", picks: [0] }, false],
    [{ kind: "tf", q: "?", a: false, why: "." }, { kind: "tf", value: false }, true],
    [{ kind: "fill", q: "a ___ b", accept: ["Router", "রাউটার"], why: "." }, { kind: "fill", text: " রাউটার " }, true],
    [{ kind: "number", q: "?", a: "1101", base: 2, why: "." }, { kind: "number", text: "(1101)2" }, true],
    [{ kind: "predict", q: "?", lang: "c", code: "x", a: "5\n6", why: "." }, { kind: "predict", text: "5 \n6\n" }, true],
    [{ kind: "order", q: "?", items: ["a", "b", "c"], why: "." }, { kind: "order", order: [0, 1, 2] }, true],
    [{ kind: "order", q: "?", items: ["a", "b", "c"], why: "." }, { kind: "order", order: [1, 0, 2] }, false],
    [{ kind: "match", q: "?", pairs: [["a", "1"], ["b", "2"], ["c", "3"]], why: "." }, { kind: "match", map: [0, 1, 2] }, true],
  ];
  it.each(cases)("%#", (q, a, want) => expect(isRight(q, a)).toBe(want));
});

describe("helpers", () => {
  it("seeded order is stable and never already solved", () => {
    expect(seededOrder(4, "x")).toEqual(seededOrder(4, "x"));
    expect(seededOrder(3, "y")).not.toEqual([0, 1, 2]);
    expect([...seededOrder(5, "z")].sort()).toEqual([0, 1, 2, 3, 4]);
  });
  it("finds problems", () => {
    expect(questionProblems({ kind: "fill", q: "no gap", accept: ["x"], why: "." })).toHaveLength(1);
    expect(questionProblems({ q: "?", options: ["a", "a"], a: 0, why: "." })).toContain("duplicate options");
  });
});
