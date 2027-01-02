import { describe, expect, it } from "vitest";

import { basisOf, explainable, explainAsk, readExplanation, readSolved, solveAsk, type Explained } from "./explain-rules";

const mcq: Explained = {
  id: "1", type: "mcq_single", language: "bn", stem: "HTML এর উদ্ভাবক কে?", accepted: [], number: null, tolerance: 0,
  options: [{ text: "বিল গেটস", right: false }, { text: "টিম বার্নার্স-লি", right: true }, { text: "স্টিভ জবস", right: false }],
};
const numeric: Explained = { id: "2", type: "numeric", language: "bn", stem: "১ কিলোবাইট = কত বাইট?", options: [], accepted: [], number: 1024, tolerance: 0 };
const blank: Explained = { id: "3", type: "fill_blank", language: "en", stem: "The past form of go is ___.", options: [], accepted: ["went||had gone", "WENT"], number: null, tolerance: 0 };
const reply = (o: object) => JSON.stringify({ items: [{ n: 1, ...o }] });

describe("solving the question blind", () => {
  it("never tells the model our answer", () => {
    const { user } = solveAsk([mcq, numeric, blank]);
    expect(user).toContain("2) টিম বার্নার্স-লি");
    expect(user).not.toMatch(/1024|went|RIGHT|right/);
  });
  it("compares options by number, in Bangla digits too", () => {
    expect(readSolved(reply({ answer: "2", sure: 0.9, problem: "" }), 1, mcq)).toMatchObject({ agrees: true, said: "টিম বার্নার্স-লি", sure: 0.9 });
    expect(readSolved(reply({ answer: "২) টিম", sure: 1 }), 1, mcq)?.agrees).toBe(true);
    expect(readSolved(reply({ answer: "1", sure: 2 }), 1, mcq)).toMatchObject({ agrees: false, said: "বিল গেটস", sure: 1 });
    // Two where one is right isn't right.
    expect(readSolved(reply({ answer: "1,2" }), 1, mcq)?.agrees).toBe(false);
  });
  it("compares numbers and accepted forms", () => {
    expect(readSolved(reply({ answer: "১,০২৪ বাইট" }), 1, numeric)?.agrees).toBe(true);
    expect(readSolved(reply({ answer: "1000" }), 1, numeric)?.agrees).toBe(false);
    expect(readSolved(reply({ answer: "Had gone." }), 1, blank)?.agrees).toBe(true);
    expect(readSolved(reply({ answer: "goed" }), 1, blank)?.agrees).toBe(false);
  });
  it("takes an unreadable reply for none", () => {
    for (const bad of [null, "sorry", "{}", reply({ answer: "" }), reply({ answer: "9" }), JSON.stringify({ items: [{ n: 1, answer: "1" }, { n: 1, answer: "2" }] })]) expect(readSolved(bad, 1, mcq)).toBeNull();
    expect(readSolved(reply({ answer: "2" }), 2, mcq)).toBeNull();
  });
  it("a question without a right option never agrees", () => {
    expect(readSolved(reply({ answer: "2" }), 1, { ...mcq, options: mcq.options.map((o) => ({ ...o, right: false })) })?.agrees).toBe(false);
  });
});

describe("the explanation", () => {
  const good = "টিম বার্নার্স-লি ১৯৯০ সালে সার্নে কাজ করার সময় HTML তৈরি করেন। বিল গেটস মাইক্রোসফটের আর স্টিভ জবস অ্যাপলের সহপ্রতিষ্ঠাতা।";
  it("is asked with the answer and the wrong options", () => {
    expect(explainAsk([mcq]).user).toContain("RIGHT ANSWER: টিম বার্নার্স-লি\nOTHER OPTIONS: বিল গেটস; স্টিভ জবস");
  });
  it("is refused when students couldn't use it", () => {
    expect(readExplanation(reply({ explanation: good }), 1, mcq)).toEqual({ text: good });
    for (const t of ["", "ঠিক।", "Tim Berners-Lee made HTML at CERN in 1990, the others founded companies.", `${good} তাই অপশন খ সঠিক।`, `২ নম্বর অপশনটি সঠিক, কারণ ${good}`, good.repeat(20)])
      expect(readExplanation(reply({ explanation: t }), 1, mcq), t.slice(0, 30)).toHaveProperty("bad");
  });
  it("may say অপশন as a plain word", () => {
    expect(readExplanation(reply({ explanation: `${good} বাকি অপশনগুলো তাই ভুল।` }), 1, mcq)).toHaveProperty("text");
  });
});

it("leaves pictures, gaps and keyless questions to people", () => {
  expect(explainable(mcq)).toBe(true);
  expect(explainable({ ...mcq, stem: "![বর্তনী](/a.svg) আউটপুট কত?" })).toBe(false);
  expect(explainable({ ...blank, stem: "He [[1]] home" })).toBe(false);
  expect(explainable({ ...mcq, options: mcq.options.map((o) => ({ ...o, right: false })) })).toBe(false);
});

it("another right option makes another question of it", () => {
  expect(basisOf(mcq)).not.toBe(basisOf({ ...mcq, options: mcq.options.map((o, i) => ({ ...o, right: i === 0 })) }));
});
