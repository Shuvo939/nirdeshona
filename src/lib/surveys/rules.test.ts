import { describe, expect, it } from "vitest";

import { acceptsResponses, buildResults, compatibleEdit, parseQuestions, surveySlug, validateAnswers, type SurveyQuestion } from "./rules";

const Q: SurveyQuestion[] = [
  { id: "a", kind: "single", bn: "কোন ক্লাস?", en: "", required: true, options: [{ id: "x", bn: "নবম", en: "" }, { id: "y", bn: "দশম", en: "" }] },
  { id: "b", kind: "multi", bn: "কোন বিষয়?", en: "", required: false, options: [{ id: "m", bn: "গণিত", en: "" }, { id: "p", bn: "পদার্থ", en: "" }] },
  { id: "c", kind: "rating", bn: "কেমন লাগছে?", en: "", required: true, options: [] },
  { id: "d", kind: "long", bn: "পরামর্শ", en: "", required: false, options: [] },
];

describe("parseQuestions", () => {
  it("accepts a valid list and drops options from non-choice questions", () => {
    const r = parseQuestions(JSON.stringify([{ ...Q[2], options: [{ id: "z", bn: "?" }] }, Q[0]]));
    expect("questions" in r && r.questions[0].options).toEqual([]);
  });
  it("names the problem and the question", () => {
    expect(parseQuestions("[]")).toEqual({ error: "Add at least one question" });
    expect(parseQuestions(JSON.stringify([{ ...Q[0], options: [Q[0].options[0]] }]))).toEqual({ error: "Question 1: A choice question needs at least two options" });
    expect(parseQuestions(JSON.stringify([Q[0], Q[0]]))).toEqual({ error: "Question ids repeat" });
    expect(parseQuestions("{oops")).toEqual({ error: "The questions could not be read" });
  });
});

describe("compatibleEdit", () => {
  it("allows rewording and additions", () => {
    const next = [{ ...Q[0], bn: "তুমি কোন ক্লাসে?", options: [...Q[0].options, { id: "z", bn: "একাদশ", en: "" }] }, ...Q.slice(1), { ...Q[3], id: "e" }];
    expect(compatibleEdit(Q, next)).toBeNull();
  });
  it("refuses removals and kind changes", () => {
    expect(compatibleEdit(Q, Q.slice(1))).toMatch(/can't be removed/);
    expect(compatibleEdit(Q, [{ ...Q[0], kind: "multi" }, ...Q.slice(1)])).toMatch(/type can't change/);
    expect(compatibleEdit(Q, [{ ...Q[0], options: [Q[0].options[0], { id: "q", bn: "?", en: "" }] }, ...Q.slice(1)])).toMatch(/option/);
  });
});

describe("validateAnswers", () => {
  it("cleans a good response", () => {
    expect(validateAnswers(Q, { a: "x", b: ["m", "m", "p"], c: "4", d: "  ভালো  ", zz: "dropped" })).toEqual({ answers: { a: "x", b: ["m", "p"], c: 4, d: "ভালো" } });
  });
  it("reports missing and wrong answers", () => {
    expect(validateAnswers(Q, { a: "nope", b: ["m", "q"], c: 6 })).toEqual({ errors: { a: "invalid", b: "invalid", c: "invalid" } });
    expect(validateAnswers(Q, { d: "   " })).toEqual({ errors: { a: "required", c: "required" } });
    expect(validateAnswers(Q, null)).toEqual({ errors: { a: "required", c: "required" } });
    expect(validateAnswers(Q, { a: "x", c: 3, d: "x".repeat(3001) })).toEqual({ errors: { d: "invalid" } });
  });
});

describe("helpers", () => {
  it("knows when a survey is open", () => {
    expect(acceptsResponses({ status: "open", closesOn: null }, "2026-12-13")).toBe(true);
    expect(acceptsResponses({ status: "open", closesOn: "2026-12-13" }, "2026-12-13")).toBe(true);
    expect(acceptsResponses({ status: "open", closesOn: "2026-12-12" }, "2026-12-13")).toBe(false);
    expect(acceptsResponses({ status: "draft", closesOn: null }, "2026-12-13")).toBe(false);
  });
  it("makes addresses", () => {
    expect(surveySlug("Exam habits 2027!")).toBe("exam-habits-2027");
    expect(surveySlug("জরিপ")).toBe("survey");
  });
  it("totals results", () => {
    const r = buildResults(Q, [{ qid: "a", v: "x", n: 3 }, { qid: "a", v: "y", n: 1 }, { qid: "c", v: "5", n: 2 }, { qid: "c", v: "2", n: 1 }], { a: 4, c: 3, d: 2 });
    expect(r[0]).toEqual({ id: "a", kind: "single", answered: 4, counts: { x: 3, y: 1 } });
    expect(r[1]).toEqual({ id: "b", kind: "multi", answered: 0, counts: {} });
    expect(r[2]).toMatchObject({ kind: "rating", average: 4 });
    expect(r[3]).toEqual({ id: "d", kind: "long", answered: 2 });
  });
});
