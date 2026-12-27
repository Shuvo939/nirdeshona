import { describe, expect, it } from "vitest";

import { EMPTY_SETUP, presets, tally, type BankRow } from "./builder";
import { paperMinutes, PracticeRequest, PracticeSetup } from "./custom-input";

const L = "11111111-1111-4111-8111-111111111111";
const [S1, S2] = ["21111111-1111-4111-8111-111111111111", "22111111-1111-4111-8111-111111111111"];
const [C1, C2] = ["31111111-1111-4111-8111-111111111111", "32111111-1111-4111-8111-111111111111"];
const row = (o: Partial<BankRow>): BankRow => ({ levelId: L, levelSlug: "hsc", parentSlug: null, subjectSlug: "ict", levelName: "HSC", subjectId: S1, subjectName: "ICT", chapterId: C1, chapterName: "One", type: "mcq_single", difficulty: "easy", parts: 0, n: 12, unseen: 8, mistakes: 2, saved: 1, board: 4, ...o });
const rows = [row({}), row({ chapterId: C2, difficulty: "hard", n: 20, mistakes: 5 }), row({ subjectId: S2, chapterId: null, type: "numeric", n: 6 }), row({ type: "creative", parts: 4, n: 2, unseen: 2, mistakes: 0, board: 0 })];

describe("tally", () => {
  it("counts what a choice has and asks no more than that", () => {
    expect(tally(rows, { ...EMPTY_SETUP, count: 50 })).toMatchObject({ quick: 38, long: 2, asked: 38, written: 0, answers: 0, enough: true });
    expect(tally(rows, { ...EMPTY_SETUP, chapterIds: [C1] }).quick).toBe(12);
    expect(tally(rows, { ...EMPTY_SETUP, source: "mistakes", chapterIds: [C1] })).toMatchObject({ quick: 2, enough: false });
  });
  it("shows the most credits written questions can take, and leaves them out of learning", () => {
    const s = { ...EMPTY_SETUP, written: 3 };
    expect(tally(rows, s)).toMatchObject({ written: 2, answers: 8 });
    expect(tally(rows, { ...s, mode: "learn" })).toMatchObject({ written: 0, answers: 0, timed: false });
    expect(tally(rows, { ...s, count: 0 }).enough).toBe(true);
    // A question type is about the quick ones: it doesn't hide the written ones.
    expect(tally(rows, { ...s, types: ["numeric"] })).toMatchObject({ quick: 6, long: 2 });
  });
});

describe("presets", () => {
  it("are empty where there is nothing, and stay in the member's subjects", () => {
    const list = presets(rows, { mode: "learn", levelId: L, subjectIds: [S2], weak: [] });
    expect(list.find((p) => p.key === "weak")!.n).toBe(0);
    expect(list.find((p) => p.key === "exam")!).toMatchObject({ n: 6, setup: { mode: "exam" } });
    expect(presets(rows, { mode: "exam", levelId: L, subjectIds: [S2], weak: [C2] })[0]).toMatchObject({ key: "weak", n: 20, setup: { levelId: null, subjectIds: [] } });
  });
  it("are all valid requests", () => {
    for (const p of presets(rows, { mode: "exam", levelId: L, subjectIds: [S1], weak: [C1] })) expect(PracticeRequest.safeParse({ ...p.setup, locale: "bn" }).success).toBe(true);
  });
});

describe("the request", () => {
  it("fills an old or short one, and refuses nothing to ask or an odd pace", () => {
    expect(PracticeSetup.parse({ count: 10 })).toMatchObject({ mode: "exam", written: 0, shuffleOptions: true });
    expect(PracticeRequest.safeParse({ count: 0, locale: "bn" }).success).toBe(false);
    expect(PracticeRequest.safeParse({ count: 0, written: 1, locale: "bn" }).success).toBe(true);
    expect(PracticeRequest.safeParse({ count: 0, questionIds: [C1], locale: "bn" }).success).toBe(true);
    expect(PracticeSetup.safeParse({ count: 10, secondsPerQuestion: 5 }).success).toBe(false);
    expect(PracticeSetup.safeParse({ count: 101 }).success).toBe(false);
  });
  it("gives written questions their time", () => {
    expect(paperMinutes({ asked: 10, written: 1, secondsPerQuestion: 60, totalMinutes: null })).toBe(30);
    expect(paperMinutes({ asked: 10, written: 1, secondsPerQuestion: 60, totalMinutes: 25 })).toBe(25);
    expect(paperMinutes({ asked: 5, written: 0, secondsPerQuestion: 0, totalMinutes: null })).toBe(30);
  });
});
