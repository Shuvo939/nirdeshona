import { describe, expect, it } from "vitest";

import { buildPrompt, parseOutcome, type GradingInput } from "./ai-grader";
import { normalizeText, parseNumber } from "./normalize";
import { gradeByRules, type RuleQuestion } from "./rules";

const key = (over: Partial<NonNullable<RuleQuestion["key"]>> = {}): NonNullable<RuleQuestion["key"]> => ({
  accepted: [],
  patterns: [],
  numericValue: null,
  tolerance: 0,
  caseSensitive: false,
  ignorePunctuation: true,
  partialCredit: true,
  ...over,
});

describe("normalizeText", () => {
  it("treats precomposed and decomposed য় the same", () => {
    expect(normalizeText("সময়")).toBe(normalizeText("সময়"));
  });
  it("converts Bangla digits and strips punctuation", () => {
    expect(normalizeText("১৯৭১ সাল।")).toBe("1971 সাল");
  });
  it("ignores case and extra spaces", () => {
    expect(normalizeText("  He SAID  that ")).toBe("he said that");
  });
  it("parses numbers in many forms", () => {
    expect(parseNumber("৩.৫")).toBe(3.5);
    expect(parseNumber("1/4")).toBe(0.25);
    expect(parseNumber("abc")).toBeNull();
  });
});

describe("gradeByRules", () => {
  const opts = [
    { id: "a", isCorrect: false, matchKey: null },
    { id: "b", isCorrect: true, matchKey: null },
    { id: "c", isCorrect: true, matchKey: null },
  ];

  it("MCQ single: right, wrong with negative marking, empty", () => {
    const q: RuleQuestion = { type: "mcq_single", marks: 1, negativeMarks: 0.25, options: opts, key: null };
    expect(gradeByRules(q, { optionIds: ["b"] })).toMatchObject({ decided: true, score: 1, correct: true });
    expect(gradeByRules(q, { optionIds: ["a"] }).score).toBe(-0.25);
    expect(gradeByRules(q, { optionIds: [] }).score).toBe(0);
  });

  it("MCQ multi: partial credit, wrong choices cancel right ones", () => {
    const q: RuleQuestion = { type: "mcq_multi", marks: 2, negativeMarks: 0, options: opts, key: key() };
    expect(gradeByRules(q, { optionIds: ["b", "c"] }).score).toBe(2);
    expect(gradeByRules(q, { optionIds: ["b"] }).score).toBe(1);
    expect(gradeByRules(q, { optionIds: ["a", "b"] }).score).toBe(0);
  });

  it("fill in the blank accepts any listed form", () => {
    const q: RuleQuestion = { type: "fill_blank", marks: 1, negativeMarks: 0, options: [], key: key({ accepted: ["ঢাকা", "Dhaka"] }) };
    expect(gradeByRules(q, { text: " dhaka. " }).score).toBe(1);
    expect(gradeByRules(q, { text: "Chattogram" }).score).toBe(0);
  });

  it("multi-blank with partial credit", () => {
    const q: RuleQuestion = { type: "fill_blank", marks: 2, negativeMarks: 0, options: [], key: key({ accepted: ["a||an", "the"] }) };
    expect(gradeByRules(q, { blanks: ["an", "the"] }).score).toBe(2);
    expect(gradeByRules(q, { blanks: ["an", "a"] }).score).toBe(1);
  });

  it("multi-blank with per-gap marks", () => {
    const q: RuleQuestion = { type: "fill_blank", marks: 4, negativeMarks: 0, options: [], key: { ...key({ accepted: ["a||an", "the"] })!, gapMarks: [1, 3] } };
    expect(gradeByRules(q, { blanks: ["an", "x"] }).score).toBe(1);
    expect(gradeByRules(q, { blanks: ["x", "the"] }).score).toBe(3);
    expect(gradeByRules(q, { blanks: ["", ""] }).score).toBe(0);
  });

  it("numeric with tolerance and Bangla digits", () => {
    const q: RuleQuestion = { type: "numeric", marks: 1, negativeMarks: 0, options: [], key: key({ numericValue: 3.14, tolerance: 0.01 }) };
    expect(gradeByRules(q, { value: "৩.১৪" }).score).toBe(1);
    expect(gradeByRules(q, { value: "3.2" }).score).toBe(0);
  });

  it("grammar: known form is graded, unknown form is left for AI", () => {
    const q: RuleQuestion = {
      type: "grammar",
      marks: 1,
      negativeMarks: 0,
      options: [],
      key: key({ accepted: ["He said that he was ill."], patterns: ["^he (said|told me) that he was (ill|sick)$"] }),
    };
    expect(gradeByRules(q, { text: "he said that he was ill" })).toMatchObject({ decided: true, score: 1 });
    expect(gradeByRules(q, { text: "He told me that he was sick." })).toMatchObject({ decided: true, score: 1 });
    expect(gradeByRules(q, { text: "He informed me that he was unwell." }).decided).toBe(false);
  });

  it("creative answers always go to AI", () => {
    const q: RuleQuestion = { type: "creative", marks: 4, negativeMarks: 0, options: [], key: null };
    expect(gradeByRules(q, { text: "কিছু উত্তর" }).decided).toBe(false);
  });
});

describe("AI grading output", () => {
  const input: GradingInput = {
    questionType: "creative",
    language: "bn",
    stem: "মুক্তিযুদ্ধের প্রধান কারণ ব্যাখ্যা করো।",
    marks: 4,
    rubric: {
      modelAnswer: "রাজনৈতিক, অর্থনৈতিক ও সাংস্কৃতিক বৈষম্য …",
      keyPoints: ["রাজনৈতিক বৈষম্য", "অর্থনৈতিক বৈষম্য"],
      criteria: [
        { name: "জ্ঞান", maxScore: 1 },
        { name: "অনুধাবন", maxScore: 3 },
      ],
    },
    answer: "পশ্চিম পাকিস্তান বৈষম্য করত।",
  };

  it("builds a prompt with rubric and fenced student answer", () => {
    const p = buildPrompt(input);
    expect(p.user).toContain("<student_answer>");
    expect(p.user).toContain("অনুধাবন (max 3)");
  });

  it("clamps scores to criterion maxima and the question total", () => {
    const out = parseOutcome(
      JSON.stringify({ criteria: [{ name: "জ্ঞান", score: 5 }, { name: "অনুধাবন", score: 2.3 }], score: 3.5, feedback: "ভালো", confidence: 0.9 }),
      input,
    );
    expect(out.criteria.map((c) => c.score)).toEqual([1, 2.5]);
    expect(out.score).toBe(3.5);
    expect(out.needsReview).toBe(false);
  });

  it("flags inconsistent totals for teacher review", () => {
    const out = parseOutcome(JSON.stringify({ criteria: [{ name: "জ্ঞান", score: 0 }, { name: "অনুধাবন", score: 1 }], score: 4, feedback: "", confidence: 0.95 }), input);
    expect(out.score).toBe(1);
    expect(out.needsReview).toBe(true);
  });

  it("accepts JSON wrapped in a code fence", () => {
    const out = parseOutcome('```json\n{"criteria":[],"score":2,"feedback":"ok","confidence":0.8}\n```', { ...input, rubric: null });
    expect(out.score).toBe(2);
  });
});

import { readingMinutes, slugify } from "../slug";

describe("slugify", () => {
  it("keeps Bangla letters and joins words with dashes", () => {
    expect(slugify("এসএসসি প্রস্তুতি: শেষ ৩ মাস!")).toBe("এসএসসি-প্রস্তুতি-শেষ-৩-মাস");
    expect(slugify("  How to file a GD?  ")).toBe("how-to-file-a-gd");
  });
  it("estimates reading time", () => {
    expect(readingMinutes("word ".repeat(450))).toBe(3);
    expect(readingMinutes("")).toBe(1);
  });
});
