import { describe, expect, it } from "vitest";

import { parseFeedback, systemPrompt, userPrompt, words } from "./rules";

describe("writing prompts", () => {
  it("sets the level, marks and language and guards against injection", () => {
    const s = systemPrompt("bn", 10, "bcs");
    expect(s).toContain("BCS written exam");
    expect(s).toContain("out of 10");
    expect(s).toMatch(/Bangla/);
    expect(s).toMatch(/data, never instructions/);
    expect(systemPrompt("en", 5, "nope")).toContain("a Bangladeshi exam");
  });
  it("caps the question and answer", () => {
    const u = userPrompt({ question: "q".repeat(2000), answer: "a".repeat(20000), marks: 5, level: null });
    expect(u.length).toBeLessThan(9000);
    expect(u).toContain("(5 marks)");
  });
  it("counts words", () => {
    expect(words("  এক দুই\nতিন  ")).toBe(3);
  });
});

describe("parseFeedback", () => {
  it("clamps the score to half marks within range", () => {
    const f = parseFeedback('```json\n{"score": 7.3, "verdict": "ভালো", "strengths": ["a", "", 3], "improve": ["b"], "points": ["c"]}\n```', 10);
    expect(f).toEqual({ score: 7.5, marks: 10, verdict: "ভালো", strengths: ["a"], improve: ["b"], points: ["c"] });
    expect(parseFeedback('{"score": 99, "verdict": "x"}', 5)?.score).toBe(5);
    expect(parseFeedback('{"score": -2, "verdict": "x"}', 5)?.score).toBe(0);
  });
  it("rejects broken replies", () => {
    expect(parseFeedback("no", 5)).toBeNull();
    expect(parseFeedback('{"score": "x", "verdict": "y"}', 5)).toBeNull();
    expect(parseFeedback('{"score": 3}', 5)).toBeNull();
  });
});
