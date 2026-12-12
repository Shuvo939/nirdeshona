import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { memberRole, quizReport } from "@/lib/institutions";
import { isInstStaff } from "@/lib/institutions/rules";

const cell = (v: unknown) => {
  const s = v instanceof Date ? v.toISOString() : v == null ? "" : String(v);
  // Quote everything; stop spreadsheet formulas from running.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** The quiz report as CSV for the institution's teachers and admins (names and results only). */
export async function GET(req: Request, ctx: RouteContext<"/api/institutions/[id]/reports/[examId]">) {
  const { id, examId } = await ctx.params;
  const me = await getSessionUser();
  if (!me) return new Response("sign in", { status: 401 });
  const uuid = /^[0-9a-f-]{36}$/;
  if (!uuid.test(id) || !uuid.test(examId) || !isInstStaff(await memberRole(id, me.id))) return new Response("forbidden", { status: 403 });
  const report = await quizReport(id, examId);
  if (!report) return new Response("not found", { status: 404 });
  const lang = new URL(req.url).searchParams.get("lang");
  const R = getDict(isLocale(lang) ? lang : "bn").institutions.report;
  const head = [R.rank, R.name, R.state, R.score, "max", R.percent, R.result, R.attempts, R.submitted];
  const lines = [
    head.map(cell).join(","),
    ...report.rows.map((r) => [r.rank ?? "", r.name, R.status[r.status], r.score ?? "", r.maxScore ?? "", r.pct ?? "", r.passed == null ? "" : r.passed ? R.pass : R.fail, r.attempts, r.submittedAt].map(cell).join(",")),
  ];
  const name = report.exam.slug.replace(/[^a-z0-9-]/gi, "").slice(0, 60) || "quiz";
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="report-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
