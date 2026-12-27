import "server-only";

import { and, eq, gt } from "drizzle-orm";

import { db } from "@/lib/db";
import { examAttempts } from "@/lib/db/schema";

/** True while the person has an exam attempt running: every AI study tool stays closed then. */
export async function inLiveExam(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress"), gt(examAttempts.expiresAt, new Date())))
    .limit(1);
  return !!row;
}
