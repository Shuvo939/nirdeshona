"use server";

import { and, eq, isNull, lte, or } from "drizzle-orm";
import { z } from "zod";

import { ActionError, actionUser } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams, questionBookmarks } from "@/lib/db/schema";

/** Save or unsave a question to revise later — only from the student's own finished, visible results. */
export async function toggleQuestionBookmark(questionId: string): Promise<{ saved?: boolean; error?: string }> {
  let user;
  try {
    user = await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return { error: "unauthorized" };
    throw e;
  }
  if (!z.uuid().safeParse(questionId).success) return { error: "invalid" };

  const [seen] = await db
    .select({ id: attemptAnswers.id })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(
      and(
        eq(attemptAnswers.questionId, questionId),
        eq(examAttempts.userId, user.id),
        or(eq(examAttempts.status, "graded"), eq(examAttempts.status, "grading")),
        or(isNull(exams.resultPublishAt), lte(exams.resultPublishAt, new Date())),
      ),
    )
    .limit(1);
  if (!seen) return { error: "forbidden" };

  const del = await db
    .delete(questionBookmarks)
    .where(and(eq(questionBookmarks.userId, user.id), eq(questionBookmarks.questionId, questionId)))
    .returning({ q: questionBookmarks.questionId });
  if (del.length) return { saved: false };
  await db.insert(questionBookmarks).values({ userId: user.id, questionId }).onConflictDoNothing();
  return { saved: true };
}

/** Remove a question from the saved list (no other checks needed: it's the student's own row). */
export async function unsaveQuestion(questionId: string): Promise<{ ok?: true; error?: string }> {
  let user;
  try {
    user = await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return { error: "unauthorized" };
    throw e;
  }
  if (!z.uuid().safeParse(questionId).success) return { error: "invalid" };
  await db.delete(questionBookmarks).where(and(eq(questionBookmarks.userId, user.id), eq(questionBookmarks.questionId, questionId)));
  return { ok: true };
}

/** The student's own revision note on a saved question. */
export async function saveQuestionNote(questionId: string, note: string): Promise<{ ok?: true; error?: string }> {
  let user;
  try {
    user = await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return { error: "unauthorized" };
    throw e;
  }
  if (!z.uuid().safeParse(questionId).success) return { error: "invalid" };
  await db
    .update(questionBookmarks)
    .set({ note: note.trim().slice(0, 1000) || null })
    .where(and(eq(questionBookmarks.userId, user.id), eq(questionBookmarks.questionId, questionId)));
  return { ok: true };
}
