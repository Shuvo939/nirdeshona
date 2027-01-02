import "server-only";

import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";

import { creditBalance, creditPriceList, returnPart, takeCredits } from "@/lib/credits";
import { db } from "@/lib/db";
import { attemptAnswers, courseGrants, courseLessons, courseModules, examAttempts, exams, gradingJobs, questions } from "@/lib/db/schema";

import { mostToMark } from "./mark-cost";
import { getPaper } from "./paper";

/*
 * Who pays for the AI marking of written answers. Live exams, competitions, an institution's exams and
 * the exams of a course the student was given or bought: us. Other practice: the student's AI credits,
 * taken once at submission for the whole attempt (with too few left, what is left; never half marked).
 * With none left the answers wait: not a zero, not in the teachers' queue.
 */

export type Payer = "platform" | "credits";
type ExamFacts = Pick<typeof exams.$inferSelect, "id" | "mode" | "competition" | "institutionId">;

const chargeKey = (attemptId: string) => `attempt:${attemptId}`;

export async function freeToMark(exam: ExamFacts, userId: string): Promise<boolean> {
  if (exam.mode === "live" || exam.competition || exam.institutionId) return true;
  const [own] = await db
    .select({ id: courseGrants.courseId })
    .from(courseLessons)
    .innerJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
    .innerJoin(courseGrants, eq(courseGrants.courseId, courseModules.courseId))
    .where(and(eq(courseLessons.examId, exam.id), eq(courseGrants.userId, userId), or(isNull(courseGrants.endsAt), gt(courseGrants.endsAt, new Date()))))
    .limit(1);
  return !!own;
}

/** Settle who pays for `answers` written answers of this attempt; null: nobody can yet, they wait. Safe to repeat. */
export async function payForMarking(a: { attemptId: string; userId: string; exam: ExamFacts; answers: number }): Promise<{ payer: Payer; credits: number } | null> {
  if (await freeToMark(a.exam, a.userId)) return { payer: "platform", credits: 0 };
  const key = chargeKey(a.attemptId);
  const r = await takeCredits(a.userId, { action: "grade", key, times: a.answers, ref: key, atMost: true, settled: true });
  return r.ok ? { payer: "credits", credits: r.charge.amount } : null;
}

/** The AI couldn't mark this answer (a teacher will): its share of the credits goes back. */
export async function returnAnswerShare(answerId: string): Promise<void> {
  const [a] = await db
    .select({ id: examAttempts.id, userId: examAttempts.userId, payer: examAttempts.gradingPayer, credits: examAttempts.gradingCredits })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .where(eq(attemptAnswers.id, answerId));
  if (!a?.userId || a.payer !== "credits" || !a.credits) return;
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(gradingJobs)
    .innerJoin(attemptAnswers, eq(attemptAnswers.id, gradingJobs.answerId))
    .where(and(eq(attemptAnswers.attemptId, a.id), eq(gradingJobs.payer, "platform")));
  const share = Math.floor(a.credits / Math.max(1, n));
  if (share) await returnPart(a.userId, chargeKey(a.id), share);
}

export type MarkCost = { cost: number; left: number; renewsAt: string | null };

/** Before a practice exam starts: the most its written answers can cost. Null: nothing, or we pay. */
export async function markCostOf(examId: string, userId: string | null): Promise<MarkCost | null> {
  const paper = await getPaper(examId);
  if (!paper) return null;
  const ids = [...paper.questions.keys()];
  if (!ids.length) return null;
  const ai = new Set((await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, ids), inArray(questions.evaluation, ["ai", "hybrid"])))).map((q) => q.id));
  const n = mostToMark(paper.top, paper.children, ai, paper.exam.drawCount);
  if (!n || (userId ? await freeToMark(paper.exam, userId) : paper.exam.mode === "live")) return null;
  const [prices, balance] = await Promise.all([creditPriceList(), userId ? creditBalance(userId) : null]);
  return { cost: n * prices.grade, left: balance?.total ?? 0, renewsAt: balance?.renewsAt ?? null };
}

/** On a result whose written answers wait: what marking them now takes. */
export async function waitingCost(attempt: { id: string; userId: string | null }, answers: number): Promise<MarkCost | null> {
  if (!attempt.userId || !answers) return null;
  const [prices, balance] = await Promise.all([creditPriceList(), creditBalance(attempt.userId)]);
  return { cost: answers * prices.grade, left: balance.total, renewsAt: balance.renewsAt };
}
