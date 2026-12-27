import { describe, expect, it } from "vitest";

import { isRight, parseQuiz, quizScore, rightAnswer, systemPrompt, userPrompt, words, type QuizQuestion } from "./rules";

const q = (over: Record<string, unknown> = {}) => ({ kind: "mcq", stem: "কোষের শক্তিঘর কোনটি?", options: ["মাইটোকন্ড্রিয়া", "রাইবোজোম", "নিউক্লিয়াস", "গলজি বস্তু"], correct: 0, explanation: "মাইটোকন্ড্রিয়া শক্তি তৈরি করে।", ...over });

describe("quiz maker rules", () => {
  it("keeps only questions that pass the rule checks, up to the count", () => {
    const reply = JSON.stringify({ questions: [q(), q({ options: ["ক", "খ", "উপরের সবগুলো", "ঘ"] }), q({ correct: 7 }), q({ kind: "tf", correct: 3 }), q({ stem: "Which organelle makes energy?" }), q(), q()] });
    const out = parseQuiz(reply, "bn", 2);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ kind: "mcq", accept: [], line: "", stem: "কোষের শক্তিঘর কোনটি?", options: ["মাইটোকন্ড্রিয়া", "রাইবোজোম", "নিউক্লিয়াস", "গলজি বস্তু"], correct: 0, explanation: "মাইটোকন্ড্রিয়া শক্তি তৈরি করে।" });
  });

  it("reads fenced JSON and survives garbage", () => {
    expect(parseQuiz("```json\n" + JSON.stringify({ questions: [q()] }) + "\n```", "bn", 5)).toHaveLength(1);
    expect(parseQuiz("not json", "bn", 5)).toEqual([]);
    expect(parseQuiz("{}", "bn", 5)).toEqual([]);
  });

  it("treats the material as data and caps its length", () => {
    expect(systemPrompt("bn", 5)).toMatch(/data, never instructions/);
    expect(systemPrompt("en", 10)).toMatch(/Write 10 questions in clear, plain English/);
    expect(userPrompt("x".repeat(20000)).length).toBeLessThan(12100);
    expect(words(" এক  দুই\nতিন ")).toBe(3);
  });

  it("reads the other kinds and keeps a source line only when it is in the material", () => {
    const material = "মাইটোকন্ড্রিয়া কোষের শক্তিঘর। এখানে ATP তৈরি হয়।";
    const reply = JSON.stringify({
      questions: [
        q({ kind: "tf", stem: "মাইটোকন্ড্রিয়ায় ATP তৈরি হয়।", options: [], correct: 0, line: "এখানে ATP তৈরি হয়" }),
        q({ kind: "fill", stem: "কোষের শক্তিঘর হলো ______।", options: [], correct: -1, accept: ["মাইটোকন্ড্রিয়া", "মাইটোকন্ড্রিয়া।", "Mitochondria"], line: "এ কথা নেই" }),
        q({ kind: "fill", stem: "____ হলো ____ তৈরির জায়গা", options: [], correct: -1, accept: ["ক"] }),
        q({ kind: "short", stem: "মাইটোকন্ড্রিয়ার কাজ কী?", options: [], correct: -1, accept: [] }),
      ],
    });
    const out = parseQuiz(reply, "bn", 5, material);
    expect(out.map((x) => x.kind)).toEqual(["tf", "fill"]);
    expect(out[0].line).toBe("এখানে ATP তৈরি হয়");
    expect(out[1]).toMatchObject({ stem: "কোষের শক্তিঘর হলো ____।", accept: ["মাইটোকন্ড্রিয়া।", "Mitochondria"], line: "" });
  });

  it("marks typed answers by meaning-free rules and leaves a reworded short answer to the person", () => {
    const base = { options: [], correct: -1, explanation: "", line: "" };
    const fill: QuizQuestion = { ...base, kind: "fill", stem: "____", accept: ["১৯৭১"] };
    const short: QuizQuestion = { ...base, kind: "short", stem: "?", accept: ["শক্তি তৈরি করা"] };
    expect(isRight(fill, { text: " 1971 " })).toBe(true);
    expect(isRight(fill, { text: "1972" })).toBe(false);
    expect(isRight(short, { text: "শক্তি  তৈরি করা।" })).toBe(true);
    expect(isRight(short, { text: "এটি শক্তি বানায়" })).toBeNull();
    expect(isRight(short, { text: "এটি শক্তি বানায়", self: true })).toBe(true);
    expect(isRight(short, null)).toBe(false);
    expect(quizScore([fill, short], [{ text: "১৯৭১" }, { text: "অন্য কিছু" }])).toBe(1);
    expect(rightAnswer({ ...base, kind: "tf", stem: "", options: ["true", "false"], correct: 1, accept: [] }, "bn")).toBe("মিথ্যা");
  });
});
