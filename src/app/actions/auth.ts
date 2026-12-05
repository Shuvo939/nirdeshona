"use server";

import { logActivity } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth/session";
import { checkStaffCode, sendStaffCode } from "@/lib/auth/staff-code";

/** Sends (or re-sends, at most once a minute) the staff sign-in code for this session. */
export async function sendStaffCodeAction(locale: string): Promise<{ ok?: boolean; error?: "wait" | "unauthorized" | "not_needed" }> {
  const user = await getSessionUser();
  if (!user) return { error: "unauthorized" };
  if (!user.needsCode) return { error: "not_needed" };
  const res = await sendStaffCode(user.sessionId, user, locale);
  return res === "sent" ? { ok: true } : { error: "wait" };
}

export async function verifyStaffCodeAction(code: string): Promise<{ ok?: boolean; error?: "wrong" | "expired" | "locked" | "unauthorized" }> {
  const user = await getSessionUser();
  if (!user) return { error: "unauthorized" };
  if (!user.needsCode) return { ok: true };
  if (!/^\d{6}$/.test(code)) return { error: "wrong" };
  const res = await checkStaffCode(user.sessionId, code);
  if (res !== "ok") return { error: res };
  await logActivity(user.id, "auth.staff_code", { type: "user", id: user.id });
  return { ok: true };
}
