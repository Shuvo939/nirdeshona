"use server";

import { and, eq, inArray, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { questionOptions, questions } from "@/lib/db/schema";
import { refreshHash, saveRevision } from "@/lib/exam/bank";
import { lackingCriteria } from "@/lib/exam/criteria-guard";
import { QUEUE_STATUSES } from "@/lib/exam/review-queue";

const ONE_CORRECT = new Set(["mcq_single", "true_false"]);

/**
 * Review-queue decision: approve (→ active) or reject (→ rejected, kept). Only questions still waiting
 * (ai_checked / review) change; an option question without a correct answer is not approved.
 */
export async function reviewQuestions(ids: string[], decision: "approve" | "reject"): Promise<{ ok: boolean; done: string[]; skipped: number }> {
  const user = await actionUser("teacher");
  // The platform's review queue is staff work, not an instructor's.
  if (user.instructorOnly) return { ok: false, done: [], skipped: ids.length };
  const valid = ids.filter((i) => z.uuid().safeParse(i).success).slice(0, 100);
  if (!valid.length || (decision !== "approve" && decision !== "reject")) return { ok: false, done: [], skipped: 0 };
  const waiting = await db
    .select({ id: questions.id, type: questions.type })
    .from(questions)
    .where(and(inArray(questions.id, valid), inArray(questions.status, [...QUEUE_STATUSES])));
  let ready = waiting.map((w) => w.id);
  if (decision === "approve") {
    const opts = await db.select({ questionId: questionOptions.questionId, isCorrect: questionOptions.isCorrect }).from(questionOptions).where(inArray(questionOptions.questionId, ready));
    ready = waiting
      .filter((w) => {
        if (!ONE_CORRECT.has(w.type) && w.type !== "mcq_multi") return true;
        const correct = opts.filter((o) => o.questionId === w.id && o.isCorrect).length;
        return ONE_CORRECT.has(w.type) ? correct === 1 : correct >= 1;
      })
      .map((w) => w.id);
    // Nothing the AI marks goes live without criteria that add up to its marks.
    const lacking = await lackingCriteria(ready);
    ready = ready.filter((id) => !lacking.has(id));
  }
  if (ready.length) {
    const status = decision === "approve" ? "active" : "rejected";
    // Parts follow their parent.
    await db
      .update(questions)
      .set({ status, updatedAt: new Date() })
      .where(or(inArray(questions.id, ready), inArray(questions.parentId, ready)));
    await logActivity(user.id, `question.review_${decision}`, { type: "question", id: ready[0] }, { count: ready.length, ids: ready.slice(0, 20) });
  }
  revalidatePath("/[lang]/admin/questions/review", "page");
  revalidatePath("/[lang]/admin/questions", "page");
  return { ok: true, done: ready, skipped: valid.length - ready.length };
}

/** Fix a wrong key from the queue: make one option the (only) correct one. */
export async function setCorrectOption(questionId: string, index: number): Promise<{ ok: boolean }> {
  const user = await actionUser("teacher");
  if (user.instructorOnly) return { ok: false };
  if (!z.uuid().safeParse(questionId).success || !Number.isInteger(index) || index < 0) return { ok: false };
  const [q] = await db.select({ type: questions.type, status: questions.status }).from(questions).where(eq(questions.id, questionId));
  if (!q || !ONE_CORRECT.has(q.type) || !(QUEUE_STATUSES as readonly string[]).includes(q.status)) return { ok: false };
  const opts = await db.select({ id: questionOptions.id }).from(questionOptions).where(eq(questionOptions.questionId, questionId)).orderBy(questionOptions.sort);
  if (index >= opts.length) return { ok: false };
  await db.transaction(async (tx) => {
    await saveRevision(tx, questionId, user.id, "Correct answer changed in the review queue");
    for (const [i, o] of opts.entries()) await tx.update(questionOptions).set({ isCorrect: i === index }).where(eq(questionOptions.id, o.id));
    await tx.update(questions).set({ updatedAt: new Date() }).where(eq(questions.id, questionId));
    await refreshHash(tx, questionId);
  });
  await logActivity(user.id, "question.review_key", { type: "question", id: questionId }, { index });
  revalidatePath("/[lang]/admin/questions/review", "page");
  return { ok: true };
}
