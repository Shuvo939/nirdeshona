import { describe, expect, it } from "vitest";

import { checkDraft, difficultyPlan, evalArithmetic, judge, needsVerify, optionNumber, parseDrafts, parseVerdicts, type Draft } from "./checks";
import { estimateCost, generationPrompt, verificationPrompt } from "./prompt";

const mcq = (over: Partial<Draft> = {}): Draft => ({
  type: "mcq_single",
  stem: "বাংলাদেশের জাতীয় ফুলের নাম কী?",
  options: ["শাপলা", "গোলাপ", "জবা", "রজনীগন্ধা"],
  correct: 0,
  explanation: "শাপলা বাংলাদেশের জাতীয় ফুল।",
  difficulty: "easy",
  calc: null,
  topic: null,
  ...over,
});

describe("parseDrafts", () => {
  it("reads {questions: [...]} and turns true/false answers into fixed options", () => {
    const out = parseDrafts({ questions: [mcq(), { type: "true_false", stem: "পানি ১০০° সেলসিয়াসে ফোটে।", answer: true, explanation: "সমুদ্রপৃষ্ঠে এটি সত্য।" }, { nonsense: 1 }] });
    expect(out).toHaveLength(2);
    expect(out[1].options).toEqual(["true", "false"]);
    expect(out[1].correct).toBe(0);
  });
  it("returns nothing for a reply that is not a list", () => {
    expect(parseDrafts(null)).toEqual([]);
    expect(parseDrafts("text")).toEqual([]);
  });
});

describe("checkDraft", () => {
  it("passes a good Bangla MCQ", () => {
    const r = checkDraft(mcq(), "bn");
    expect(r.problems).toEqual([]);
    expect(r.passed).toContain("four_distinct_options");
  });
  it("drops repeated options, traps, a missing answer and the wrong language", () => {
    expect(checkDraft(mcq({ options: ["শাপলা", "শাপলা ", "জবা", "গোলাপ"] }), "bn").problems).toContain("options_not_distinct");
    expect(checkDraft(mcq({ options: ["শাপলা", "গোলাপ", "জবা", "উপরের সবগুলো"] }), "bn").problems).toContain("all_none_of_the_above");
    expect(checkDraft(mcq({ options: ["a", "b", "c", "None of the above"] }), "bn").problems).toContain("all_none_of_the_above");
    expect(checkDraft(mcq({ correct: 4 }), "bn").problems).toContain("no_single_correct");
    expect(checkDraft(mcq({ options: ["a", "b", "c"] }), "bn").problems).toContain("not_4_options");
    expect(checkDraft(mcq({ stem: "What is the national flower of Bangladesh?" }), "bn").problems).toContain("wrong_language");
    expect(checkDraft(mcq({ explanation: "" }), "bn").problems).toContain("no_explanation");
  });
  it("recomputes arithmetic answers", () => {
    const ok = mcq({ stem: "একটি গাড়ি ঘণ্টায় ৬০ কিমি বেগে ২.৫ ঘণ্টায় কত কিমি যায়?", options: ["১৫০ কিমি", "১২০ কিমি", "১৮০ কিমি", "৯০ কিমি"], correct: 0, calc: "60 * 2.5" });
    expect(checkDraft(ok, "bn").passed).toContain("answer_recomputed");
    expect(checkDraft({ ...ok, correct: 1 }, "bn").problems).toContain("answer_mismatch");
    expect(checkDraft({ ...ok, calc: "speed * time" }, "bn").flags).toContain("calc_unreadable");
  });
});

describe("evalArithmetic and optionNumber", () => {
  it("evaluates safely", () => {
    expect(evalArithmetic("২ + ৩ × ৪")).toBe(14);
    expect(evalArithmetic("(1+2)^2 / 3")).toBe(3);
    expect(evalArithmetic("sqrt(16) - 1")).toBe(3);
    expect(evalArithmetic("50% * 80")).toBe(40);
    expect(evalArithmetic("-3 + 5")).toBe(2);
    expect(evalArithmetic("1/0")).toBeNull();
    expect(evalArithmetic("alert(1)")).toBeNull();
    expect(evalArithmetic("2 +")).toBeNull();
  });
  it("reads a number from an option", () => {
    expect(optionNumber("৪২ টাকা")).toBe(42);
    expect(optionNumber("3.5 cm")).toBe(3.5);
    expect(optionNumber("1/4")).toBe(0.25);
    expect(optionNumber("-2")).toBe(-2);
    expect(optionNumber("Dhaka")).toBeNull();
    expect(optionNumber("42 is the answer here")).toBeNull();
  });
});

describe("verification", () => {
  it("always verifies medium, hard and computed questions; samples easy ones", () => {
    expect(needsVerify(mcq({ difficulty: "hard" }), [], () => 0.99)).toBe(true);
    expect(needsVerify(mcq({ calc: "1+1" }), [], () => 0.99)).toBe(true);
    expect(needsVerify(mcq(), [], () => 0.99)).toBe(false);
    expect(needsVerify(mcq(), [], () => 0.1)).toBe(true);
    expect(needsVerify(mcq(), ["calc_unreadable"], () => 0.99)).toBe(true);
  });
  it("agrees only on the same answer, sure and without issues", () => {
    const d = mcq();
    expect(judge(d, { n: 1, answer: 0, confidence: 0.95, issues: [] }, true).verdict).toBe("agree");
    expect(judge(d, { n: 1, answer: 0, confidence: 0.5, issues: [] }, true).verdict).toBe("unsure");
    expect(judge(d, { n: 1, answer: 0, confidence: 0.9, issues: ["ambiguous"] }, true).verdict).toBe("unsure");
    const no = judge(d, { n: 1, answer: 2, confidence: 0.9, issues: [] }, true);
    expect(no.verdict).toBe("disagree");
    expect(no.notes).toContain("জবা");
    expect(judge(d, undefined, true).verdict).toBe("none");
    expect(judge(d, undefined, false).verdict).toBe("skipped");
  });
  it("parses verifier replies", () => {
    expect(parseVerdicts({ answers: [{ n: "1", answer: "2", confidence: 2, issues: "x" }] })).toEqual([{ n: 1, answer: 2, confidence: 0, issues: [] }]);
    expect(parseVerdicts([{ n: 1, answer: 0, confidence: 0.8, issues: [] }])).toHaveLength(1);
  });
  it("never shows the verifier the generator's answer", () => {
    const p = verificationPrompt([{ n: 1, d: mcq() }], "বাংলা", "bn");
    expect(p.user).not.toContain("correct");
    expect(p.user).not.toContain(mcq().explanation);
  });
});

describe("difficultyPlan", () => {
  it("follows the mix and interleaves", () => {
    const plan = difficultyPlan(10, { easy: 30, medium: 50, hard: 20 });
    expect(plan.filter((d) => d === "easy")).toHaveLength(3);
    expect(plan.filter((d) => d === "medium")).toHaveLength(5);
    expect(plan.filter((d) => d === "hard")).toHaveLength(2);
    expect(plan.slice(0, 3)).not.toEqual(["medium", "medium", "medium"]);
    expect(difficultyPlan(4, { easy: 0, medium: 0, hard: 100 })).toEqual(["hard", "hard", "hard", "hard"]);
  });
});

describe("prompt and cost", () => {
  it("lists every planned question and the questions to avoid", () => {
    const p = generationPrompt({ level: "SSC", subject: "পদার্থবিজ্ঞান", node: "গতি", language: "bn", types: ["mcq_single"], difficulties: ["easy", "hard"], instructions: null, avoid: ["বেগ কাকে বলে?"] });
    expect(p.user).toContain("1. easy, mcq_single");
    expect(p.user).toContain("2. hard, mcq_single");
    expect(p.user).toContain("বেগ কাকে বলে?");
  });
  it("estimates cost from tokens", () => {
    expect(estimateCost("gemini-flash-lite-latest", 1_000_000, 1_000_000)).toBeCloseTo(0.5);
    expect(estimateCost("unknown", 0, 0)).toBe(0);
  });
});
