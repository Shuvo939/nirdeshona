/* A quiz report for an institution's staff: every student member, their best graded attempt, rank and a summary. Pure. */

import { pct1 } from "./rules";

export type ReportStatus = "graded" | "pending" | "absent";

export type ReportAttempt = { userId: string; status: string; totalScore: number; maxScore: number; submittedAt: Date | null };

export type ReportRow = {
  userId: string;
  name: string;
  status: ReportStatus; // graded = has a graded attempt; pending = taken, not graded yet; absent = never started
  rank: number | null; // among graded students; ties share a rank (1, 1, 3)
  score: number | null;
  maxScore: number | null;
  pct: number | null;
  passed: boolean | null; // null when the quiz has no pass mark or the student has no grade
  attempts: number;
  submittedAt: Date | null;
};

export type ReportSummary = { students: number; took: number; graded: number; pending: number; absent: number; avgPct: number | null; highPct: number | null; lowPct: number | null; passed: number | null };

/**
 * Builds the report rows (graded by rank, then pending, then absent, each by name) and the summary.
 * `passMarks` is in marks, like exams.pass_marks.
 */
export function buildQuizReport(students: { userId: string; name: string }[], attempts: ReportAttempt[], passMarks: number | null): { rows: ReportRow[]; summary: ReportSummary } {
  const byUser = new Map<string, ReportAttempt[]>();
  for (const a of attempts) byUser.set(a.userId, [...(byUser.get(a.userId) ?? []), a]);

  const rows: ReportRow[] = students.map((s) => {
    const mine = byUser.get(s.userId) ?? [];
    const graded = mine.filter((a) => a.status === "graded");
    // Best = highest percent, then the earliest submission.
    const best = graded.sort((a, b) => (pct1(b.totalScore, b.maxScore) ?? 0) - (pct1(a.totalScore, a.maxScore) ?? 0) || (a.submittedAt?.getTime() ?? 0) - (b.submittedAt?.getTime() ?? 0))[0];
    const status: ReportStatus = best ? "graded" : mine.length ? "pending" : "absent";
    return {
      userId: s.userId,
      name: s.name,
      status,
      rank: null,
      score: best ? best.totalScore : null,
      maxScore: best ? best.maxScore : null,
      pct: best ? pct1(best.totalScore, best.maxScore) : null,
      passed: best && passMarks != null ? best.totalScore >= passMarks : null,
      attempts: mine.length,
      submittedAt: best?.submittedAt ?? mine.map((a) => a.submittedAt).find(Boolean) ?? null,
    };
  });

  const order = { graded: 0, pending: 1, absent: 2 } as const;
  rows.sort((a, b) => order[a.status] - order[b.status] || (b.pct ?? -1) - (a.pct ?? -1) || a.name.localeCompare(b.name));
  let prev: number | null = null;
  let rank = 0;
  rows.forEach((r, i) => {
    if (r.status !== "graded") return;
    if (r.pct !== prev) rank = i + 1;
    prev = r.pct;
    r.rank = rank;
  });

  const graded = rows.filter((r) => r.status === "graded");
  const pcts = graded.map((r) => r.pct ?? 0);
  return {
    rows,
    summary: {
      students: rows.length,
      took: rows.filter((r) => r.status !== "absent").length,
      graded: graded.length,
      pending: rows.filter((r) => r.status === "pending").length,
      absent: rows.filter((r) => r.status === "absent").length,
      avgPct: pcts.length ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 10) / 10 : null,
      highPct: pcts.length ? Math.max(...pcts) : null,
      lowPct: pcts.length ? Math.min(...pcts) : null,
      passed: passMarks != null ? graded.filter((r) => r.passed).length : null,
    },
  };
}
