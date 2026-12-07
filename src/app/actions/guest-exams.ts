"use server";

import { revalidatePath } from "next/cache";

import { actionUser, type ActionState } from "@/lib/auth/action";
import { currentGuest } from "@/lib/exam/guest";
import { claimGuestAttempt } from "@/lib/exam/service";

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
