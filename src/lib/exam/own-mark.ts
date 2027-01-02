import "server-only";

import { and, eq, inArray, sql } from "drizzle-orm";

import { mayMark } from "@/lib/ai/markers";
import { ownMarkers } from "@/lib/ai/own";
import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams, gradingJobs, gradingResults, questions, rubrics, subjects } from "@/lib/db/schema";
import { readyForChecks } from "@/lib/grading/checks";
import { CHECKS_PROMPT_VERSION } from "@/lib/grading/grade-v2";
import { setting } from "@/lib/settings";

import { gradeByChecks } from "./check-grader";
import { inLiveExam } from "./in-live";
import { freeToMark } from "./payer";

/*
 * A practice exam's written answers marked by the student's own AI account. Only when they ask for it on the result
 * page, only answers that wait because no credits were left, only questions with checks a teacher approved, and only
 * by a model that passed our marking test. The queue carries the answer's id alone; the key is opened when it is used.
 *
 * Such a mark is the student's own business: the attempt gets `own_ai`, and ranks, top scores, a course's pass mark,
 * class reports and the coach leave it out (`counted`). If it fails the answer waits again, never a teacher's work.
 */

type Job = typeof gradingJobs.$inferSelect;
export type OwnMarking = { /** Waiting answers it can mark. */ n: number; provider: string; model: string; /** It was tried and didn't work. */ failed: boolean };

/** The waiting answers of an attempt that one of their connections may mark. */
async function markable(attemptId: string, userId: string): Promise<{ ids: string[]; by: { provider: string; model: string } | null }> {
  const none = { ids: [], by: null };
  if ((await setting("grading.v2")) <= 0) return none;
  const mine = await ownMarkers(userId);
  if (!mine.length) return none;
  const [at] = await db.select({ layout: examAttempts.layout, exam: exams }).from(examAttempts).innerJoin(exams, eq(exams.id, examAttempts.examId)).where(and(eq(examAttempts.id, attemptId), eq(examAttempts.userId, userId)));
  // What we pay for is never marked by anybody's own AI.
  if (!at || (await freeToMark(at.exam, userId))) return none;
  const rows = await db
    .select({ id: attemptAnswers.id, questionId: attemptAnswers.questionId, max: attemptAnswers.maxScore, subject: subjects.slug })
    .from(attemptAnswers)
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.status, "waiting")));
  const rubricOf = at.layout.rubrics ?? {};
  const ids = rows.map((r) => rubricOf[r.questionId]).filter((x): x is string => !!x);
  if (!ids.length) return none;
  const kept = new Map((await db.select().from(rubrics).where(inArray(rubrics.id, ids))).map((r) => [r.id, r]));
  const ready = rows.filter((r) => readyForChecks(kept.get(rubricOf[r.questionId] ?? ""), r.max));
  for (const by of mine) {
    const may = await Promise.all(ready.map((r) => mayMark(by.provider, by.model, r.subject ?? undefined)));
    const list = ready.filter((_, i) => may[i]);
    if (list.length) return { ids: list.map((r) => r.id), by };
  }
  return none;
}

/** For the result page: what their own AI could mark now, or null. */
export async function ownMarking(attempt: { id: string; userId: string | null }, waiting: number): Promise<OwnMarking | null> {
  if (!attempt.userId || !waiting) return null;
  const { ids, by } = await markable(attempt.id, attempt.userId);
  return by && ids.length ? { n: ids.length, ...by, failed: await failedBefore(attempt.id) } : null;
}

/** They pressed it. Pressed twice, it queues once. */
export async function markWithOwn(attemptId: string, userId: string): Promise<{ queued: string[] } | { error: "not_found" | "exam" }> {
  if (await inLiveExam(userId)) return { error: "exam" };
  const { ids } = await markable(attemptId, userId);
  if (!ids.length) return { error: "not_found" };
  const queued = await db.transaction(async (tx) => {
    const now = await tx.update(attemptAnswers).set({ status: "pending" }).where(and(inArray(attemptAnswers.id, ids), eq(attemptAnswers.status, "waiting"))).returning({ id: attemptAnswers.id });
    if (now.length) await queueJobs(tx, now.map((r) => r.id), "user");
    return now.map((r) => r.id);
  });
  return { queued };
}

/** A job per answer; one left over from a try with their own AI starts anew. */
export async function queueJobs(tx: Pick<typeof db, "insert">, answerIds: string[], payer: "platform" | "user"): Promise<void> {
  await tx
    .insert(gradingJobs)
    .values(answerIds.map((answerId) => ({ answerId, payer })))
    .onConflictDoUpdate({ target: gradingJobs.answerId, set: { payer, status: "queued", tries: 0, lockedAt: null, lastError: null, createdAt: new Date(), updatedAt: new Date() }, setWhere: eq(gradingJobs.status, "failed") });
}

/** One answer with their own AI. "again" = worth another try soon. */
export async function runOwnJob(job: Job, last: boolean): Promise<{ attemptId: string } | "again" | null> {
  const [row] = await db
    .select({ answer: attemptAnswers, question: questions, subject: subjects.slug, userId: examAttempts.userId })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(eq(attemptAnswers.id, job.answerId));
  if (!row?.userId) return null;
  const { answer, question, userId } = row;
  const back = async (reason: string) => {
    await db.transaction(async (tx) => {
      await tx.update(attemptAnswers).set({ status: "waiting" }).where(and(eq(attemptAnswers.id, answer.id), eq(attemptAnswers.status, "pending")));
      await tx.update(gradingJobs).set({ status: "failed", lastError: reason.slice(0, 200), lockedAt: null, updatedAt: new Date() }).where(eq(gradingJobs.id, job.id));
    });
    return { attemptId: answer.attemptId };
  };
  let by: { provider: string; model: string } | undefined;
  for (const m of await ownMarkers(userId)) if (!by && (await mayMark(m.provider, m.model, row.subject ?? undefined))) by = m;
  if (!by) return back("model");
  const parent = question.parentId ? (await db.select({ stem: questions.stem }).from(questions).where(eq(questions.id, question.parentId)))[0] : undefined;
  const text = answer.response && "text" in answer.response ? answer.response.text : JSON.stringify(answer.response ?? "");
  try {
    const got = await gradeByChecks({ attemptId: answer.attemptId, question, parentStem: parent?.stem, maxScore: answer.maxScore, answer: text, own: { userId, ...by } });
    if (!got?.ok) return back(got ? "answer" : "model");
    await db.transaction(async (tx) => {
      // The same answer marked by us before keeps that mark, and it counts.
      if (!got.remembered) await tx.update(examAttempts).set({ ownAi: true }).where(eq(examAttempts.id, answer.attemptId));
      await tx.insert(gradingResults).values({
        answerId: answer.id,
        provider: got.provider,
        model: got.model,
        promptVersion: CHECKS_PROMPT_VERSION,
        rubricId: got.rubricId,
        score: got.score,
        maxScore: answer.maxScore,
        criteria: got.criteria,
        checks: got.checks,
        verdictKey: got.remembered ? got.key : null,
        remembered: got.remembered,
        feedback: got.feedback,
        confidence: got.needsReview ? 0.5 : 1,
        inputTokens: got.inputTokens,
        outputTokens: got.outputTokens,
        latencyMs: got.latencyMs,
        payer: got.remembered ? "platform" : "user",
      });
      // Nobody's time but theirs: an unsure one doesn't go to the teachers.
      await tx.update(attemptAnswers).set({ score: got.score, feedback: got.feedback || null, gradedBy: "ai", status: "graded" }).where(eq(attemptAnswers.id, answer.id));
      await tx.update(gradingJobs).set({ status: "done", lastError: null, lockedAt: null, updatedAt: new Date() }).where(eq(gradingJobs.id, job.id));
    });
    return { attemptId: answer.attemptId };
  } catch (err) {
    const again = !last && !!(err as { retryable?: boolean }).retryable;
    if (!again) return back(err instanceof Error ? err.message : "down");
    await db.update(gradingJobs).set({ status: "queued", lastError: "busy", lockedAt: null, updatedAt: sql`now()` }).where(eq(gradingJobs.id, job.id));
    return "again";
  }
}

/** Their AI couldn't mark one of these the last time. */
async function failedBefore(attemptId: string): Promise<boolean> {
  const [r] = await db
    .select({ id: gradingJobs.id })
    .from(gradingJobs)
    .innerJoin(attemptAnswers, eq(attemptAnswers.id, gradingJobs.answerId))
    .where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.status, "waiting"), eq(gradingJobs.payer, "user"), eq(gradingJobs.status, "failed")))
    .limit(1);
  return !!r;
}
