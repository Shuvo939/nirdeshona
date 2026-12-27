import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { canEditExam } from "@/lib/auth/ownership";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { entriesForStaff } from "@/lib/exam/competition";

const cell = (v: unknown) => {
  const s = v instanceof Date ? v.toISOString() : v == null ? "" : String(v);
  // Quote everything; stop spreadsheet formulas from running.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** CSV of a competition's registrations with marks and certificates (staff only; includes phone numbers). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/exams/[examId]/entries">) {
  const me = await getSessionUser();
  if (!me || !roleAtLeast(me.role, "teacher")) return new Response("forbidden", { status: 403 });
  const { examId } = await ctx.params;
  if (!z.uuid().safeParse(examId).success) return new Response("not found", { status: 404 });
  // The list has phone numbers and e-mails: an instructor gets only their own competition's.
  if (!(await canEditExam(me, examId))) return new Response("forbidden", { status: 403 });
  const rows = await entriesForStaff(examId);
  const head = ["rank", "certificate", "serial", "name", "phone", "institution", "class", "email", "marks", "max_marks", "attempt_status", "registered_at"];
  const lines = [
    head.join(","),
    ...rows.map((r) => [r.rank, r.kind, r.serial, r.full_name, r.phone, r.institution, r.grade, r.email, r.score, r.max_score, r.status, r.created_at].map(cell).join(",")),
  ];
  await logActivity(me.id, "exam.entries_export", { type: "exam", id: examId }, { count: rows.length });
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="competition-${examId.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
