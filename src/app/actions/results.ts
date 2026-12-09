"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { actionUser, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { examAttempts } from "@/lib/db/schema";

/**
 * A student removes one of their results from "My exams". The attempt stays in the database
 * (rankings, exam statistics and points don't change); it is only hidden from their own list.
 * An exam still running can't be removed.
 */
export async function removeMyResult(id: string): Promise<ActionState> {
  const user = await actionUser();
  if (!z.uuid().safeParse(id).success) return { error: "not_found" };
  const done = await db
    .update(examAttempts)
    .set({ hiddenAt: new Date() })
    .where(and(eq(examAttempts.id, id), eq(examAttempts.userId, user.id), isNull(examAttempts.hiddenAt), ne(examAttempts.status, "in_progress")))
    .returning({ id: examAttempts.id });
  if (done.length === 0) return { error: "not_found" };
  revalidatePath("/[lang]/dashboard", "layout");
  return { ok: true };
}
