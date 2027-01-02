"use server";

import { revalidatePath } from "next/cache";

import { actionUser, type ActionState } from "@/lib/auth/action";
import { currentGuest } from "@/lib/exam/guest";
import { markWithOwn } from "@/lib/exam/own-mark";
import { claimGuestAttempt, enqueueGrading, markWaiting } from "@/lib/exam/service";

/** Keep a guest result: move the attempt from this browser's guest id to the signed-in account. */
export async function saveGuestAttempt(attemptId: string): Promise<ActionState> {
  const user = await actionUser("student");
  const guest = await currentGuest();
  if (!guest || !/^[0-9a-f-]{36}$/.test(attemptId)) return { error: "not_found" };
  const res = await claimGuestAttempt(attemptId, guest, user.id);
  if ("error" in res) return { error: res.error };
  revalidatePath("/[lang]/exams/attempt/[attemptId]", "page");
  return { ok: true };
}

/** "Mark now" on a result whose written answers wait for credits. */
export async function markAttemptNow(attemptId: string): Promise<ActionState> {
  const user = await actionUser("student");
  if (!/^[0-9a-f-]{36}$/.test(attemptId)) return { error: "not_found" };
  const res = await markWaiting(attemptId, user.id);
  if ("error" in res) return { error: res.error };
  revalidatePath("/[lang]/exams/attempt/[attemptId]", "page");
  revalidatePath("/[lang]/courses/[slug]/learn/[lessonId]/quiz/[attemptId]", "page");
  return { ok: true };
}

/** The same with the student's own AI account: their choice, and the result then counts for nobody but them. */
export async function markAttemptWithOwn(attemptId: string): Promise<ActionState> {
  const user = await actionUser("student");
  if (!/^[0-9a-f-]{36}$/.test(attemptId)) return { error: "not_found" };
  const res = await markWithOwn(attemptId, user.id);
  if ("error" in res) return { error: res.error };
  await enqueueGrading(res.queued);
  revalidatePath("/[lang]/exams/attempt/[attemptId]", "page");
  revalidatePath("/[lang]/courses/[slug]/learn/[lessonId]/quiz/[attemptId]", "page");
  return { ok: true };
}
