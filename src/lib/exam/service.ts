import "server-only";

import { and, asc, desc, eq, inArray, lt, or, sql } from "drizzle-orm";
import { after } from "next/server";

import { completeJson, configuredProviders } from "@/lib/ai";
import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import {
  answerKeys,
  attemptAnswers,
  examAttempts,
  examQuestions,
  exams,
  gradingJobs,
  gradingResults,
  questionOptions,
  questions,
  rubrics,
  type AnswerResponse,
} from "@/lib/db/schema";
import { bindings } from "@/lib/env";
import { buildPrompt, parseOutcome, PROMPT_VERSION } from "@/lib/grading/ai-grader";
import { gradeByRules } from "@/lib/grading/rules";
import { purgeUsedTokens } from "@/lib/captcha";
import { flushViews, purgeViewHits } from "@/lib/views";

/*
 * Examination engine: start → autosave → submit → grade.
 * The server clock decides time; the browser timer is only a display.
 * Objective answers are graded on submit; written answers become grading jobs that
 * Cloudflare Queues delivers to /api/internal/grade (or run in-process when no queue exists).
 */

export class ExamError extends Error {
  constructor(
    readonly code: "not_found" | "not_open" | "max_attempts" | "not_yours" | "closed" | "invalid",
    message?: string,
  ) {
    super(message ?? code);
  }
}

const GRACE_MS = 30_000; // network slack after the deadline
const MAX_TRIES = 5;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isExamOpen(exam: typeof exams.$inferSelect, now = new Date()): boolean {
  if (exam.status !== "open" && exam.status !== "scheduled") return false;
  if (exam.mode === "practice") return exam.status === "open";
  return !!exam.startsAt && !!exam.endsAt && now >= exam.startsAt && now < exam.endsAt;
}

/* ------------------------------------------------------------------ start */

export async function startAttempt(examId: string, userId: string) {
  const [exam] = await db.select().from(exams).where(eq(exams.id, examId));
  if (!exam) throw new ExamError("not_found");
  if (!isExamOpen(exam)) throw new ExamError("not_open");

  // Resume an unfinished attempt instead of starting another.
  const [open] = await db
    .select()
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress")))
    .limit(1);
  if (open) {
    if (open.expiresAt.getTime() + GRACE_MS > Date.now()) return open;
    await submitAttempt(open.id, userId);
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, userId)));
  if (exam.maxAttempts && count >= exam.maxAttempts) throw new ExamError("max_attempts");

  const top = await db
    .select({ id: questions.id, marks: questions.marks, override: examQuestions.marksOverride, type: questions.type })
    .from(examQuestions)
    .innerJoin(questions, eq(questions.id, examQuestions.questionId))
    .where(eq(examQuestions.examId, examId))
    .orderBy(asc(examQuestions.sort));
  if (top.length === 0) throw new ExamError("invalid", "exam has no questions");

  // Stimulus questions (creative/comprehension) are replaced by their parts, kept in order.
  const children = await db
    .select({ id: questions.id, parentId: questions.parentId, marks: questions.marks })
    .from(questions)
    .where(inArray(questions.parentId, top.map((q) => q.id)))
    .orderBy(asc(questions.sort));

  const blocks = (exam.shuffleQuestions ? shuffle(top) : top).map((q) => {
    const parts = children.filter((c) => c.parentId === q.id);
    return parts.length > 0 ? parts.map((p) => ({ id: p.id, marks: p.marks })) : [{ id: q.id, marks: q.override ?? q.marks }];
  });
  const answerable = blocks.flat();

  const opts = await db
    .select({ id: questionOptions.id, questionId: questionOptions.questionId })
    .from(questionOptions)
    .where(inArray(questionOptions.questionId, answerable.map((a) => a.id)))
    .orderBy(asc(questionOptions.sort));
  const options: Record<string, string[]> = {};
  for (const o of opts) (options[o.questionId] ??= []).push(o.id);
  if (exam.shuffleOptions) for (const k of Object.keys(options)) options[k] = shuffle(options[k]);

  const now = Date.now();
  let expires = now + exam.durationMinutes * 60_000;
  if (exam.mode === "live" && exam.endsAt) expires = Math.min(expires, exam.endsAt.getTime());
  const maxScore = answerable.reduce((s, a) => s + Number(a.marks), 0);

  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .insert(examAttempts)
      .values({
        examId,
        userId,
        attemptNo: count + 1,
        expiresAt: new Date(expires),
        layout: { questions: answerable.map((a) => a.id), options },
        maxScore,
      })
      .returning();
    await tx.insert(attemptAnswers).values(answerable.map((a) => ({ attemptId: attempt.id, questionId: a.id, maxScore: Number(a.marks) })));
    return attempt;
  });
}

/* ------------------------------------------------------------------ autosave */

export async function saveAnswer(attemptId: string, userId: string, questionId: string, response: AnswerResponse) {
  await saveProgress(attemptId, userId, questionId, { response });
}

/**
 * Autosave for one question: the answer (optional), the student's cumulative time on it and the
 * "review later" flag. Time only ever grows and is capped by the exam length.
 */
export async function saveProgress(
  attemptId: string,
  userId: string,
  questionId: string,
  p: { response?: AnswerResponse | null; timeSpentMs?: number; flagged?: boolean },
) {
  await saveProgressBatch(attemptId, userId, [{ questionId, ...p }]);
}

/**
 * The runner's batched autosave: the attempt is checked once, then every changed answer is
 * updated in one round trip (postgres.js pipelines the statements on one connection).
 * During a live exam this is most of the database traffic, so it stays lean.
 */
export async function saveProgressBatch(
  attemptId: string,
  userId: string,
  items: { questionId: string; response?: AnswerResponse | null; timeSpentMs?: number; flagged?: boolean }[],
) {
  const [attempt] = await db
    .select({ userId: examAttempts.userId, status: examAttempts.status, expiresAt: examAttempts.expiresAt, startedAt: examAttempts.startedAt })
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId));
  if (!attempt) throw new ExamError("not_found");
  if (attempt.userId !== userId) throw new ExamError("not_yours");
  if (attempt.status !== "in_progress" || attempt.expiresAt.getTime() + GRACE_MS < Date.now()) throw new ExamError("closed");
  const cap = attempt.expiresAt.getTime() - attempt.startedAt.getTime();
  const now = new Date();
  const updates = items.flatMap((p) => {
    const values: Record<string, unknown> = {};
    if (p.response !== undefined) Object.assign(values, { response: p.response, savedAt: now });
    if (typeof p.flagged === "boolean") values.flagged = p.flagged;
    if (typeof p.timeSpentMs === "number" && p.timeSpentMs > 0) {
      values.timeSpentMs = sql`greatest(${attemptAnswers.timeSpentMs}, ${Math.min(Math.round(p.timeSpentMs), cap)})`;
    }
    if (Object.keys(values).length === 0) return [];
    return [
      db
        .update(attemptAnswers)
        .set(values)
        .where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.questionId, p.questionId)))
        .returning({ id: attemptAnswers.id }),
    ];
  });
  const results = await Promise.all(updates);
  if (results.some((r) => r.length === 0)) throw new ExamError("invalid", "question is not part of this attempt");
}

export async function logAttemptEvent(attemptId: string, userId: string, type: string) {
  await db
    .update(examAttempts)
    .set({ events: sql`${examAttempts.events} || ${JSON.stringify([{ at: new Date().toISOString(), type: type.slice(0, 40) }])}::jsonb` })
    .where(and(eq(examAttempts.id, attemptId), eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress")));
}

/* ------------------------------------------------------------------ submit + grade */

export async function submitAttempt(attemptId: string, userId: string | null) {
  // Only one caller wins the in_progress → submitted switch, so double submits are harmless.
  const [attempt] = await db
    .update(examAttempts)
    .set({ status: "submitted", submittedAt: new Date() })
    .where(
      and(
        eq(examAttempts.id, attemptId),
        eq(examAttempts.status, "in_progress"),
        userId ? eq(examAttempts.userId, userId) : undefined,
      ),
    )
    .returning();
  if (!attempt) {
    const [existing] = await db.select().from(examAttempts).where(eq(examAttempts.id, attemptId));
    if (!existing) throw new ExamError("not_found");
    if (userId && existing.userId !== userId) throw new ExamError("not_yours");
    return existing;
  }

  const rows = await db
    .select({ answer: attemptAnswers, question: questions, key: answerKeys })
    .from(attemptAnswers)
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .leftJoin(answerKeys, eq(answerKeys.questionId, questions.id))
    .where(eq(attemptAnswers.attemptId, attemptId));
  const opts2 = await db
    .select({ id: questionOptions.id, questionId: questionOptions.questionId, isCorrect: questionOptions.isCorrect, matchKey: questionOptions.matchKey })
    .from(questionOptions)
    .where(inArray(questionOptions.questionId, rows.map((r) => r.question.id)));

  const toAi: string[] = [];
  const aiReady = configuredProviders().length > 0;
  await db.transaction(async (tx) => {
    for (const { answer, question, key } of rows) {
      const empty = !answer.response;
      const result = gradeByRules(
        {
          type: question.type,
          marks: answer.maxScore,
          negativeMarks: question.negativeMarks,
          options: opts2.filter((o) => o.questionId === question.id),
          key: key ?? null,
        },
        answer.response,
      );

      if (empty) {
        await tx.update(attemptAnswers).set({ status: "unanswered", score: 0, gradedBy: "rule" }).where(eq(attemptAnswers.id, answer.id));
      } else if (result.decided && question.evaluation !== "ai") {
        await tx.update(attemptAnswers).set({ status: "graded", score: result.score, gradedBy: "rule" }).where(eq(attemptAnswers.id, answer.id));
      } else if (question.evaluation === "manual" || question.evaluation === "rule" || !aiReady) {
        // Rules couldn't decide and AI isn't allowed (or not configured) → a teacher marks it.
        await tx.update(attemptAnswers).set({ status: "needs_review", score: 0 }).where(eq(attemptAnswers.id, answer.id));
      } else {
        await tx.update(attemptAnswers).set({ status: "pending" }).where(eq(attemptAnswers.id, answer.id));
        await tx.insert(gradingJobs).values({ answerId: answer.id }).onConflictDoNothing();
        toAi.push(answer.id);
      }
    }
  });

  await recomputeAttempt(attemptId);
  await enqueueGrading(toAi);
  const [fresh] = await db.select().from(examAttempts).where(eq(examAttempts.id, attemptId));
  return fresh;
}

export async function enqueueGrading(answerIds: string[]) {
  if (answerIds.length === 0) return;
  const queue = bindings().GRADING_QUEUE;
  if (queue) {
    for (let i = 0; i < answerIds.length; i += 100) {
      await queue.sendBatch(answerIds.slice(i, i + 100).map((answerId) => ({ body: { answerId } })));
    }
    return;
  }
  // No queue (local development): grade after the response is sent.
  after(async () => {
    for (const id of answerIds) await processGradingJob(id).catch((e) => console.warn(`[grading] ${id}: ${e}`));
  });
}

/** Totals and status from the current answer rows. */
export async function recomputeAttempt(attemptId: string) {
  const [before] = await db.select({ status: examAttempts.status, userId: examAttempts.userId, examId: examAttempts.examId }).from(examAttempts).where(eq(examAttempts.id, attemptId));
  const [agg] = await db
    .select({
      objective: sql<number>`coalesce(sum(${attemptAnswers.score}) filter (where ${attemptAnswers.gradedBy} = 'rule'), 0)::float`,
      subjective: sql<number>`coalesce(sum(${attemptAnswers.score}) filter (where ${attemptAnswers.gradedBy} in ('ai','teacher')), 0)::float`,
      total: sql<number>`coalesce(sum(${attemptAnswers.score}), 0)::float`,
      pending: sql<number>`count(*) filter (where ${attemptAnswers.status} = 'pending')::int`,
    })
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attemptId));
  await db
    .update(examAttempts)
    .set({
      objectiveScore: agg.objective,
      subjectiveScore: agg.subjective,
      totalScore: Math.max(0, agg.total),
      status: agg.pending > 0 ? "grading" : "graded",
      gradedAt: agg.pending > 0 ? null : new Date(),
    })
    .where(and(eq(examAttempts.id, attemptId), inArray(examAttempts.status, ["submitted", "grading", "graded"])));

  // Written answers finished grading in the background: tell the student.
  if (before?.status === "grading" && agg.pending === 0) {
    const [exam] = await db.select({ title: exams.title, locale: exams.locale, publishAt: exams.resultPublishAt }).from(exams).where(eq(exams.id, before.examId));
    const en = exam?.locale === "en";
    // Live exams with a later publish time stay quiet until results are public.
    if (exam?.publishAt && exam.publishAt.getTime() > Date.now()) return;
    await notify(before.userId, {
      kind: "result_ready",
      title: en ? "Your answers have been graded" : "আপনার উত্তরের মূল্যায়ন সম্পন্ন হয়েছে",
      body: exam?.title ?? null,
      href: `/exams/attempt/${attemptId}`,
    });
  }
}

/** One AI grading job. Safe to call twice: the job row is locked first. */
export async function processGradingJob(answerId: string): Promise<"done" | "skipped"> {
  const staleBefore = new Date(Date.now() - 5 * 60_000);
  const [job] = await db
    .update(gradingJobs)
    .set({ status: "processing", lockedAt: new Date(), tries: sql`${gradingJobs.tries} + 1`, updatedAt: new Date() })
    .where(
      and(
        eq(gradingJobs.answerId, answerId),
        or(eq(gradingJobs.status, "queued"), and(eq(gradingJobs.status, "processing"), lt(gradingJobs.lockedAt, staleBefore))),
      ),
    )
    .returning();
  if (!job) return "skipped";

  try {
    const [row] = await db
      .select({ answer: attemptAnswers, question: questions })
      .from(attemptAnswers)
      .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
      .where(eq(attemptAnswers.id, answerId));
    if (!row) throw new Error("answer not found");
    const { answer, question } = row;

    const parent = question.parentId ? (await db.select({ stem: questions.stem }).from(questions).where(eq(questions.id, question.parentId)))[0] : undefined;
    const [rubric] = await db.select().from(rubrics).where(eq(rubrics.questionId, question.id)).orderBy(desc(rubrics.version)).limit(1);
    const text = answer.response && "text" in answer.response ? answer.response.text : JSON.stringify(answer.response ?? "");

    const input = {
      questionType: question.type,
      language: question.language,
      stem: question.stem,
      parentStem: parent?.stem,
      marks: answer.maxScore,
      rubric: rubric
        ? { modelAnswer: rubric.modelAnswer, keyPoints: rubric.keyPoints, criteria: rubric.criteria, acceptedAlternatives: rubric.acceptedAlternatives, deductions: rubric.deductions }
        : null,
      answer: text,
    };
    const ai = await completeJson({ ...buildPrompt(input), maxOutputTokens: 800 });
    const outcome = parseOutcome(ai.text, input);

    await db.transaction(async (tx) => {
      await tx.insert(gradingResults).values({
        answerId,
        provider: ai.provider,
        model: ai.model,
        promptVersion: PROMPT_VERSION,
        rubricId: rubric?.id,
        score: outcome.score,
        maxScore: answer.maxScore,
        criteria: outcome.criteria,
        feedback: outcome.feedback,
        confidence: outcome.confidence,
        inputTokens: ai.inputTokens,
        outputTokens: ai.outputTokens,
        latencyMs: ai.latencyMs,
      });
      await tx
        .update(attemptAnswers)
        .set({ score: outcome.score, feedback: outcome.feedback, gradedBy: "ai", status: outcome.needsReview ? "needs_review" : "graded" })
        .where(eq(attemptAnswers.id, answerId));
      await tx.update(gradingJobs).set({ status: "done", lastError: null, updatedAt: new Date() }).where(eq(gradingJobs.id, job.id));
    });
    await recomputeAttempt(answer.attemptId);
    return "done";
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db
      .update(gradingJobs)
      .set({ status: job.tries >= MAX_TRIES ? "failed" : "queued", lastError: message.slice(0, 500), lockedAt: null, updatedAt: new Date() })
      .where(eq(gradingJobs.id, job.id));
    if (job.tries >= MAX_TRIES) {
      // Give up on AI: a teacher marks it.
      await db.update(attemptAnswers).set({ status: "needs_review", score: 0 }).where(eq(attemptAnswers.id, answerId));
      const [a] = await db.select({ attemptId: attemptAnswers.attemptId }).from(attemptAnswers).where(eq(attemptAnswers.id, answerId));
      if (a) await recomputeAttempt(a.attemptId);
      return "done";
    }
    throw err;
  }
}

/* ------------------------------------------------------------------ maintenance (cron) */

/** Auto-submit attempts whose time ran out, and re-queue grading jobs that got stuck. */
export async function runMaintenance() {
  const expired = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(and(eq(examAttempts.status, "in_progress"), lt(examAttempts.expiresAt, new Date(Date.now() - GRACE_MS))))
    .limit(200);
  for (const a of expired) await submitAttempt(a.id, null);

  const stuck = await db
    .select({ answerId: gradingJobs.answerId })
    .from(gradingJobs)
    .where(
      or(
        and(eq(gradingJobs.status, "queued"), lt(gradingJobs.updatedAt, new Date(Date.now() - 10 * 60_000))),
        and(eq(gradingJobs.status, "processing"), lt(gradingJobs.lockedAt, new Date(Date.now() - 10 * 60_000))),
      ),
    )
    .limit(500);
  if (stuck.length) {
    await db.update(gradingJobs).set({ status: "queued", updatedAt: new Date() }).where(inArray(gradingJobs.answerId, stuck.map((s) => s.answerId)));
    await enqueueGrading(stuck.map((s) => s.answerId));
  }
  await purgeUsedTokens().catch(() => {});
  await purgeViewHits().catch(() => {});
  const views = await flushViews().catch((err) => {
    console.error("[views] flush failed", err);
    return -1;
  });
  return { autoSubmitted: expired.length, requeued: stuck.length, views };
}
