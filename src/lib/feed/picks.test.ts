import { describe, expect, it } from "vitest";

import { rankExams, subjectInterest, weakest, type ExamLike } from "./picks";

const e = (id: string, subjectSlug: string | null, attempts = 0, locale = "bn"): ExamLike => ({ exam: { id, locale }, subjectSlug, attempts });
const order = (l: ExamLike[], c: Partial<Parameters<typeof rankExams>[1]> = {}) => rankExams(l, { results: [], locale: "bn", ...c }).map((x) => x.exam.id);

describe("one order for exams everywhere", () => {
  it("puts a weak subject first and what was already taken last", () => {
    const l = [e("a", "bangla"), e("b", "physics"), e("c", "ict")];
    expect(order(l, { results: [{ subject: "physics", chapter: null, n: 8, pct: 0.3 }], taken: new Set(["a"]) })).toEqual(["b", "c", "a"]);
  });
  it("follows chosen subjects and what they read about", () => {
    const l = [e("a", "bangla"), e("b", "biology"), e("c", "gk8")];
    expect(order(l, { chosen: ["biology"] })[0]).toBe("b");
    expect(order(l, { interest: subjectInterest({ "sub:gk": 4, "lvl:hsc": 9, "sub:bangla": -2 }) })[0]).toBe("c");
  });
  it("keeps the given order when nothing is known, the reader's language first", () => {
    expect(order([e("a", null), e("b", null), e("c", null)])).toEqual(["a", "b", "c"]);
    expect(order([e("a", null, 0, "en"), e("b", null)])).toEqual(["b", "a"]);
  });
  it("names the worst chapters only after enough answers", () => {
    const r = [{ subject: "x", chapter: "1", n: 10, pct: 0.5 }, { subject: "x", chapter: "2", n: 4, pct: 0.1 }, { subject: "x", chapter: "3", n: 2, pct: 0 }, { subject: "x", chapter: "4", n: 9, pct: 0.9 }];
    expect(weakest(r).map((x) => x.chapter)).toEqual(["2", "1"]);
  });
});
