"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { setCommentStatus } from "@/lib/community/comments";
import { REPORT_STATUSES, REPORT_TYPES, setReportsStatus } from "@/lib/reports";

const Targets = z
  .array(z.object({ type: z.enum(REPORT_TYPES), id: z.string().min(1).max(80) }))
  .min(1)
  .max(100);

/** Move the reports on these targets from one status to another (reviewing, resolved with a note, dismissed, reopened). */
export async function updateReports(
  targets: { type: string; id: string }[],
  from: string,
  to: string,
  resolution?: string,
): Promise<{ ok?: true; error?: string }> {
  const me = await actionUser("editor");
  const t = Targets.safeParse(targets);
  const f = z.enum(REPORT_STATUSES).safeParse(from);
  const s = z.enum(REPORT_STATUSES).safeParse(to);
  if (!t.success || !f.success || !s.success) return { error: "invalid" };
  const note = resolution?.trim().slice(0, 500) || null;
  await setReportsStatus(t.data, f.data, s.data, me.id, note);
  await logActivity(me.id, `report.${s.data}`, { type: t.data[0].type, id: t.data[0].id }, { count: t.data.length, note });
  revalidatePath("/[lang]/admin/reports", "page");
  revalidatePath("/[lang]/admin", "page");
  return { ok: true };
}

/** Hide a reported comment and settle its reports in one step. */
export async function hideReportedComment(id: string): Promise<{ ok?: true; error?: string }> {
  const me = await actionUser("editor");
  if (!z.string().uuid().safeParse(id).success) return { error: "invalid" };
  await setCommentStatus([id], "hidden");
  await logActivity(me.id, "comment.hide", { type: "comment", id }, { via: "reports" });
  revalidatePath("/[lang]/admin/reports", "page");
  return { ok: true };
}
