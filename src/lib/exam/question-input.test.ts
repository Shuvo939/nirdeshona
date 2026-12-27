import { describe, expect, it } from "vitest";

import { QuestionInput } from "./question-input";

const base = { type: "written", evaluation: "ai", language: "bn", stem: "প্রশ্ন", marks: 3, difficulty: "medium" };
const rubric = (...marks: number[]) => ({ modelAnswer: "উত্তর", keyPoints: [], criteria: marks.map((maxScore, i) => ({ name: `c${i}`, maxScore })) });
const issues = (v: object) => QuestionInput.safeParse({ ...base, ...v }).error?.issues.map((i) => i.path.join(".")) ?? [];

describe("QuestionInput: criteria", () => {
  it("lets a question the AI marks go live only when its criteria add up", () => {
    expect(issues({ status: "active", rubric: rubric() })).toEqual(["rubric"]);
    expect(issues({ status: "active", rubric: rubric(1, 1) })).toEqual(["rubric"]);
    expect(issues({ status: "active", rubric: rubric(1.5, 1.5) })).toEqual([]);
    expect(issues({ status: "draft", rubric: rubric() })).toEqual([]);
  });
  it("asks the same of the parts, not of the stimulus", () => {
    const parts = [
      { partLabel: "ক", stem: "১", marks: 1, rubric: rubric(1) },
      { partLabel: "খ", stem: "২", marks: 2, rubric: rubric(1) },
      { partLabel: "গ", type: "mcq_single", evaluation: "rule", stem: "৩", marks: 1, options: [{ text: "a", isCorrect: true }, { text: "b" }] },
    ];
    expect(issues({ type: "creative", status: "active", parts })).toEqual(["parts.1.rubric"]);
  });
});
