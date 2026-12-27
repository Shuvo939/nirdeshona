import { describe, expect, it } from "vitest";

import { bandOf, BOARD_BANDS, boardGpa, cgpa, combineCgpa, countText, UGC_BANDS } from "./grades";

const p = (point: number) => ({ point });

describe("board GPA", () => {
  it("maps marks to grades", () => {
    expect(bandOf(80, BOARD_BANDS).letter).toBe("A+");
    expect(bandOf(79.5, BOARD_BANDS).letter).toBe("A");
    expect(bandOf(33, BOARD_BANDS).point).toBe(1);
    expect(bandOf(32, BOARD_BANDS).letter).toBe("F");
    expect(bandOf(150, BOARD_BANDS).letter).toBe("A+");
  });

  it("adds the 4th subject's points above 2 and caps at 5", () => {
    const r = boardGpa([p(5), p(4), p(4), p(3.5)], p(5))!;
    // (16.5 + 3) / 4 = 4.875 → 4.88
    expect(r.gpa).toBe(4.88);
    // As the boards print them: thirds and twelfths rounded, and no float slip (23 / 5 is 4.60, not 4.59).
    const six = (sum: number) => boardGpa(Array.from({ length: 6 }, () => p(sum / 6)))!.gpa;
    expect([28, 29, 26.5, 29.5, 25].map(six)).toEqual([4.67, 4.83, 4.42, 4.92, 4.17]);
    expect(boardGpa([p(5), p(5), p(5), p(4), p(4)])!.gpa).toBe(4.6);
    expect(r.withoutOptional).toBe(4.13);
    expect(boardGpa([p(5), p(5)], p(5))!.gpa).toBe(5);
    expect(boardGpa([p(4), p(4)], p(2))!.gpa).toBe(4);
  });

  it("fails on an F in a compulsory subject, not in the 4th", () => {
    expect(boardGpa([p(5), p(0)], p(5))).toMatchObject({ passed: false, gpa: 0, letter: "F" });
    expect(boardGpa([p(5), p(4)], p(0))).toMatchObject({ passed: true, gpa: 4.5 });
  });
});

describe("CGPA", () => {
  it("weights by credit", () => {
    expect(cgpa([{ credit: 3, point: 4 }, { credit: 1.5, point: 3 }])).toEqual({ cgpa: 3.67, credits: 4.5 });
    expect(cgpa([])).toBeNull();
    expect(bandOf(74, UGC_BANDS)).toMatchObject({ letter: "A-", point: 3.5 });
  });

  it("joins earlier semesters", () => {
    expect(combineCgpa({ cgpa: 3.5, credits: 60 }, { cgpa: 4, credits: 20 })).toEqual({ cgpa: 3.63, credits: 80 });
  });
});

describe("text counter", () => {
  it("counts Bangla words, sentences and letters as seen", () => {
    const r = countText("আমি বাংলায় লিখি। তুমি পড়ো!\n\nনতুন অনুচ্ছেদ।");
    expect(r.words).toBe(7);
    expect(r.sentences).toBe(3);
    expect(r.paragraphs).toBe(2);
    expect(countText("ক্ষ").characters).toBe(1);
    expect(countText("   ").words).toBe(0);
  });
});
