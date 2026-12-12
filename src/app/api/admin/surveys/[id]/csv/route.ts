import { logActivity } from "@/lib/audit";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { exportResponses, getSurveyAdmin } from "@/lib/surveys";

const cell = (v: unknown) => {
  const s = v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join("; ") : v == null ? "" : String(v);
  // Quote everything; stop spreadsheet formulas from running.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** Every answer of one survey as CSV, option ids turned into their labels (editors). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/surveys/[id]/csv">) {
  const me = await getSessionUser();
  if (!me || !roleAtLeast(me.role, "editor")) return new Response("forbidden", { status: 403 });
  const { id } = await ctx.params;
  const s = /^[0-9a-f-]{36}$/.test(id) ? await getSurveyAdmin(id) : null;
  if (!s) return new Response("not found", { status: 404 });
  const rows = await exportResponses(s.id);
  const label = (qid: string, v: unknown) => {
    const q = s.questions.find((x) => x.id === qid);
    const name = (oid: unknown) => {
      const o = q?.options.find((x) => x.id === oid);
      return o ? o.en || o.bn : String(oid);
    };
    return Array.isArray(v) ? v.map(name) : q && q.options.length ? name(v) : v;
  };
  const head = ["answered_at", "member", ...s.questions.map((q, i) => `${i + 1}. ${q.en || q.bn}`)];
  const lines = [head.map(cell).join(","), ...rows.map((r) => [r.createdAt, r.member ? "yes" : "no", ...s.questions.map((q) => label(q.id, r.answers[q.id]))].map(cell).join(","))];
  await logActivity(me.id, "survey.export", { type: "survey", id: s.id }, { count: rows.length });
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="survey-${s.slug}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
