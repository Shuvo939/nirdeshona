import { describe, expect, it } from "vitest";

import { buildQuizReport } from "./report";

const S = [
  { userId: "a", name: "Anika" },
  { userId: "b", name: "Bashir" },
  { userId: "c", name: "Chandni" },
  { userId: "d", name: "Dipu" },
  { userId: "e", name: "Emon" },
];
const at = (userId: string, totalScore: number, status = "graded", day = 1) => ({ userId, status, totalScore, maxScore: 20, submittedAt: new Date(`2026-12-0${day}T10:00:00Z`) });

describe("buildQuizReport", () => {
  it("ranks graded students (ties share a rank), then pending, then absent", () => {
    const { rows } = buildQuizReport(S, [at("a", 12), at("b", 18), at("c", 12), at("d", 0, "submitted")], 10);
    expect(rows.map((r) => [r.name, r.status, r.rank])).toEqual([
      ["Bashir", "graded", 1],
      ["Anika", "graded", 2],
      ["Chandni", "graded", 2],
      ["Dipu", "pending", null],
      ["Emon", "absent", null],
    ]);
    expect(rows[0]).toMatchObject({ score: 18, maxScore: 20, pct: 90, passed: true, attempts: 1 });
  });

  it("uses the best attempt and counts every attempt", () => {
    const { rows } = buildQuizReport(S.slice(0, 1), [at("a", 8, "graded", 1), at("a", 15, "graded", 2), at("a", 0, "in_progress", 3)], 10);
    expect(rows[0]).toMatchObject({ score: 15, pct: 75, passed: true, attempts: 3 });
    expect(rows[0].submittedAt?.toISOString()).toBe("2026-12-02T10:00:00.000Z");
  });

  it("summarises the class", () => {
    const { summary } = buildQuizReport(S, [at("a", 12), at("b", 18), at("c", 6), at("d", 0, "submitted")], 10);
    expect(summary).toEqual({ students: 5, took: 4, graded: 3, pending: 1, absent: 1, avgPct: 60, highPct: 90, lowPct: 30, passed: 2 });
  });

  it("leaves pass counts out when the quiz has no pass mark, and copes with nobody graded", () => {
    const r = buildQuizReport(S.slice(0, 2), [], null);
    expect(r.summary).toEqual({ students: 2, took: 0, graded: 0, pending: 0, absent: 2, avgPct: null, highPct: null, lowPct: null, passed: null });
    expect(r.rows.every((x) => x.passed === null && x.rank === null)).toBe(true);
  });
});
