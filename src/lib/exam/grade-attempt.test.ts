import { describe, expect, it } from "vitest";

import { gradeAttempt, isEmpty, type GradeItem } from "./grade-attempt";

const mcq = (id: string, response: GradeItem["response"], over: Partial<GradeItem["question"]> = {}): GradeItem => ({
  questionId: id,
  response,
  maxScore: 2,
  question: { type: "mcq_single", evaluation: "rule", negativeMarks: 0.5, ...over },
  options: [
    { id: "a", isCorrect: true, matchKey: null },
    { id: "b", isCorrect: false, matchKey: null },
  ],
  key: null,
});

const written = (id: string, text: string, evaluation = "ai"): GradeItem => ({
  questionId: id,
  response: { text },
  maxScore: 5,
  question: { type: "written", evaluation, negativeMarks: 0 },
  options: [],
  key: null,
});

describe("gradeAttempt", () => {
  it("never queues a stimulus for AI grading", () => {
    const it0 = written("s", "text");
    for (const type of ["creative", "comprehension"]) {
      const r = gradeAttempt([{ ...it0, question: { ...it0.question, type } }], true);
      expect(r.pending).toEqual([]);
      expect(r.rows[0]?.status).toBe("needs_review");
    }
  });
  it("leaves an answer nobody could mark without a score, and the result unfinished", () => {
    const manual = gradeAttempt([mcq("q1", { optionIds: ["a"] }), written("w", "an answer", "manual")], true);
    expect(manual.rows[1]).toMatchObject({ status: "needs_review", score: null });
    expect(manual).toMatchObject({ unmarked: true, total: 2, pending: [] });
    expect(gradeAttempt([written("w", "an answer")], true)).toMatchObject({ unmarked: true, pending: ["w"] });
    expect(gradeAttempt([mcq("q1", null), written("w", " ")], true).unmarked).toBe(false);
  });
  it("marks objective answers by rules and totals them", () => {
    const r = gradeAttempt([mcq("q1", { optionIds: ["a"] }), mcq("q2", { optionIds: ["b"] }), mcq("q3", null)], false);
    expect(r.rows.map((x) => [x.status, x.score])).toEqual([
      ["graded", 2],
      ["graded", -0.5],
      ["unanswered", 0],
    ]);
    expect(r.objective).toBe(1.5);
    expect(r.total).toBe(1.5);
    expect(r.pending).toEqual([]);
  });

  it("never lets the total go below zero", () => {
    const r = gradeAttempt([mcq("q1", { optionIds: ["b"] })], false);
    expect(r.objective).toBe(-0.5);
    expect(r.total).toBe(0);
  });

  it("treats a cleared answer as unanswered (no negative marks)", () => {
    const r = gradeAttempt([mcq("q1", { optionIds: [] })], false);
    expect(r.rows[0]).toMatchObject({ status: "unanswered", score: 0 });
  });

  it("sends written answers to AI only when AI is allowed and configured", () => {
    expect(gradeAttempt([written("w", "an answer")], true).pending).toEqual(["w"]);
    expect(gradeAttempt([written("w", "an answer")], false).rows[0]).toMatchObject({ status: "needs_review", score: null });
    expect(gradeAttempt([written("w", "an answer", "manual")], true).rows[0].status).toBe("needs_review");
    expect(gradeAttempt([written("w", "   ")], true).rows[0].status).toBe("unanswered");
  });
});

describe("isEmpty", () => {
  it("recognises empty responses of every kind", () => {
    expect(isEmpty(null)).toBe(true);
    expect(isEmpty({ blanks: ["", " "] })).toBe(true);
    expect(isEmpty({ blanks: ["", "x"] })).toBe(false);
    expect(isEmpty({ value: "0" })).toBe(false);
    expect(isEmpty({ pairs: {} })).toBe(true);
  });
});
