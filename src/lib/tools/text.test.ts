import { describe, expect, it } from "vitest";

import { BOARD_BANDS, marksToNext, requiredGpa } from "./grades";
import { textStats, topWords, transform } from "./text";

describe("text tools", () => {
  it("counts mixed Bangla and English", () => {
    const s = textStats("আমি বাংলায় লিখি। I write English too.\nলাইন ২");
    expect(s.words).toBe(9);
    expect(s.bnLetters).toBeGreaterThan(10);
    expect(s.enLetters).toBe(16);
    expect(s.digits).toBe(1);
    expect(s.lines).toBe(2);
    expect(s.longestSentence).toBe(4);
  });
  it("finds repeated topic words and skips stop words", () => {
    const top = topWords("পরীক্ষা ভালো হয়েছে। পরীক্ষা কঠিন ছিল আর পরীক্ষা লম্বা। the exam the exam");
    expect(top[0]).toMatchObject({ word: "পরীক্ষা", count: 3 });
    expect(top.some((t) => t.word === "the")).toBe(false);
    expect(top.find((t) => t.word === "exam")?.count).toBe(2);
  });
  it("transforms case, spaces and digits", () => {
    expect(transform("hello world. new day", "sentence")).toBe("Hello world. New day");
    expect(transform("hello big world", "title")).toBe("Hello Big World");
    expect(transform("  a   b ,c \n\n\n\nd ", "spaces")).toBe("a b,c\n\nd");
    expect(transform("a\nb\n\nc", "lines")).toBe("a b c");
    expect(transform("2026", "bnDigits")).toBe("২০২৬");
    expect(transform("২০২৬", "enDigits")).toBe("2026");
  });
});

describe("grade planning", () => {
  it("marks to the next band", () => {
    expect(marksToNext(76)).toEqual({ letter: "A+", need: 4 });
    expect(marksToNext(85)).toBeNull();
    expect(marksToNext(32)).toEqual({ letter: BOARD_BANDS.find((b) => b.min === 33)!.letter, need: 1 });
  });
  it("required GPA for a target CGPA", () => {
    expect(requiredGpa({ cgpa: 3.2, credits: 60 }, 3.5, 60)).toEqual({ gpa: 3.8, possible: true });
    expect(requiredGpa({ cgpa: 2.5, credits: 120 }, 3.8, 20)?.possible).toBe(false);
    expect(requiredGpa({ cgpa: 3, credits: 10 }, 3, 0)).toBeNull();
  });
});
