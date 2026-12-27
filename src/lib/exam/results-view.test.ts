import { describe, expect, it } from "vitest";

import { filterResults, pctOf, subjectAverages, trendOf, type ResultItem } from "./results-view";

const r = (id: string, o: Partial<ResultItem> = {}): ResultItem => ({ id, title: `পরীক্ষা ${id}`, slug: id, status: "graded", kind: "practice", score: 5, max: 10, startedAt: `2026-12-${id.padStart(2, "0")}T00:00:00Z`, submittedAt: null, attemptNo: 1, passMarks: null, visible: true, canRetake: false, counts: null, subjects: [{ id: "ict", name: "আইসিটি", score: 5, max: 10 }], ...o });
const now = Date.parse("2026-12-28T00:00:00Z");
const all = { text: "", subject: "", kind: "", days: 0 } as const;

describe("results", () => {
  it("leaves incomplete and unpublished ones out of the averages and the trend", () => {
    const list = [r("1", { score: 4 }), r("2", { score: 8 }), r("3", { score: 0, incomplete: true }), r("4", { score: 0, status: "grading" }), r("5", { score: 0, visible: false })];
    expect(trendOf(list)).toMatchObject({ n: 1, before: 40, now: 80 });
    expect(trendOf(list)!.points.map((p) => p.id)).toEqual(["1", "2"]);
    expect(subjectAverages(list)).toEqual([{ id: "ict", name: "আইসিটি", pct: 50, exams: 2 }]);
  });
  it("compares the last few with the few before", () => {
    const list = Array.from({ length: 12 }, (_, i) => r(String(i + 1), { score: i < 7 ? 4 : 7 }));
    expect(trendOf(list)).toMatchObject({ n: 5, now: 70, before: 40 });
    expect(trendOf([r("1")])).toBeNull();
  });
  it("puts the weakest subject first and weighs by marks", () => {
    const list = [r("1", { subjects: [{ id: "a", name: "A", score: 1, max: 10 }, { id: "b", name: "B", score: 9, max: 10 }] }), r("2", { subjects: [{ id: "a", name: "A", score: 30, max: 30 }] })];
    expect(subjectAverages(list).map((s) => [s.id, s.pct])).toEqual([["a", 78], ["b", 90]]);
  });
  it("filters by subject, kind, date and words", () => {
    const list = [r("1", { kind: "own" }), r("27", { kind: "live", subjects: [{ id: "phy", name: "পদার্থ", score: 1, max: 1 }] })];
    const ids = (q: object) => filterResults(list, { ...all, ...q }, now).map((x) => x.id);
    expect(ids({ subject: "phy" })).toEqual(["27"]);
    expect(ids({ kind: "own" })).toEqual(["1"]);
    expect(ids({ days: 7 })).toEqual(["27"]);
    expect(ids({ text: "পরীক্ষা পদার্থ" })).toEqual(["27"]);
  });
  it("never shows a score below 0 or above 100", () => {
    expect([pctOf({ score: -2, max: 10 }), pctOf({ score: 12, max: 10 }), pctOf({ score: 1, max: 0 })]).toEqual([0, 100, 0]);
  });
});
