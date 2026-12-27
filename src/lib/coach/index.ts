import "server-only";

import { and, eq, gt, gte, isNotNull, lt, sql } from "drizzle-orm";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { db } from "@/lib/db";
import { attemptAnswers, chapters, coachReports, examAttempts, questions, subjects } from "@/lib/db/schema";
import { released } from "@/lib/exam/released";
import { textHash } from "@/lib/notes/summary-rules";
import { entitlement, recordUse } from "@/lib/plans";
import { askable } from "@/lib/study";

import { buildStats, coachPrompt, digest, MIN_ANSWERS, parsePlan, statsKey, WINDOW_DAYS, type CoachExtras, type CoachLang, type CoachPlan, type CoachStats, type TopicRow } from "./rules";

/*
 * The performance coach (Step 18). Per-topic results come from the person's graded answers of
 * the last 90 days (free, no AI). The AI advice (plan feature `ai.coach`, site cap Admin →
 * Settings → AI budget → coach) sees only subject names and numbers; it is kept per person and
 * reused while the results are unchanged, without an AI call or a count.
 */

const DAY = 86_400_000;

async function totals(userId: string, from: Date, to: Date) {
  const [r] = await db
    .select({ score: sql<number>`coalesce(sum(${attemptAnswers.score}), 0)::float`, max: sql<number>`coalesce(sum(${attemptAnswers.maxScore}), 0)::float` })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .where(and(eq(examAttempts.userId, userId), eq(attemptAnswers.status, "graded"), gte(examAttempts.submittedAt, from), lt(examAttempts.submittedAt, to), released(examAttempts.examId)));
  return { score: Number(r?.score ?? 0), max: Number(r?.max ?? 0) };
}

/** The person's results by subject and chapter (graded answers, last 90 days). */
export async function coachStats(userId: string, locale: CoachLang, now = Date.now()): Promise<CoachStats> {
  const since = new Date(now - WINDOW_DAYS * DAY);
  const bn = locale === "bn";
  const rows = await db
    .select({
      subjectId: subjects.id,
      subject: bn ? subjects.nameBn : sql<string>`coalesce(${subjects.nameEn}, ${subjects.nameBn})`,
      chapterId: chapters.id,
      chapter: bn ? chapters.nameBn : sql<string | null>`coalesce(${chapters.nameEn}, ${chapters.nameBn})`,
      answered: sql<number>`count(*)::int`,
      score: sql<number>`coalesce(sum(${attemptAnswers.score}), 0)::float`,
      max: sql<number>`sum(${attemptAnswers.maxScore})::float`,
      timeMs: sql<number>`sum(${attemptAnswers.timeSpentMs})::float`,
    })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .leftJoin(chapters, eq(chapters.id, questions.chapterId))
    .where(and(eq(examAttempts.userId, userId), isNotNull(examAttempts.submittedAt), gt(examAttempts.submittedAt, since), eq(attemptAnswers.status, "graded"), gt(attemptAnswers.maxScore, 0), released(examAttempts.examId)))
    .groupBy(subjects.id, chapters.id)
    .limit(300);
  const [recent, earlier] = await Promise.all([totals(userId, new Date(now - 14 * DAY), new Date(now + DAY)), totals(userId, new Date(now - 28 * DAY), new Date(now - 14 * DAY))]);
  return buildStats(
    rows.map((r) => ({ ...r, answered: Number(r.answered), score: Number(r.score), max: Number(r.max), timeMs: Number(r.timeMs) }) as TopicRow),
    recent,
    earlier,
  );
}

/**
 * The rest of the picture, all from the person's own graded answers (last 90 days, no AI):
 * results by question type and by difficulty, the last eight weeks, the latest five exams,
 * revision cards due and how many answers in the last 14 days.
 */
export async function coachExtras(userId: string): Promise<CoachExtras> {
  const since = sql`now() - interval '${sql.raw(String(WINDOW_DAYS))} days'`;
  const base = sql`from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id join questions q on q.id = aa.question_id
    where ea.user_id = ${userId} and ea.submitted_at > ${since} and aa.status = 'graded' and aa.max_score > 0 and ${released(sql`ea.exam_id`)}`;
  type Row = { key: string; n: number; score: number; max: number };
  const split = (rows: Row[]) =>
    [...rows].map((r) => ({ key: r.key, answered: Number(r.n), pct: Number(r.max) > 0 ? Math.round((Number(r.score) / Number(r.max)) * 1000) / 1000 : 0 })).sort((a, b) => b.answered - a.answered);
  const [byType, byDiff, weeks, recent, due] = await Promise.all([
    db.execute<Row>(sql`select q.type::text as key, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max ${base} group by 1`),
    db.execute<Row>(sql`select q.difficulty::text as key, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max ${base} group by 1`),
    db.execute<{ week: string; n: number; score: number; max: number }>(sql`
      select to_char(date_trunc('week', ea.submitted_at + interval '6 hours'), 'YYYY-MM-DD') as week, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max
      ${base} and ea.submitted_at > now() - interval '56 days' group by 1 order by 1`),
    db.execute<{ id: string; title: string; custom: boolean; total: number; max: number; at: string }>(sql`
      select ea.id, e.title, e.custom, ea.total_score::float as total, ea.max_score::float as max, ea.submitted_at::text as at
      from exam_attempts ea join exams e on e.id = ea.exam_id
      where ea.user_id = ${userId} and ea.status = 'graded' and ea.max_score > 0 and ${released(sql`ea.exam_id`)} order by ea.submitted_at desc limit 5`),
    db.execute<{ n: number }>(sql`select count(*)::int as n from review_cards where user_id = ${userId} and due_at <= now() and ${askable}`),
  ]);
  const week = [...weeks].map((w) => ({ week: w.week, answered: Number(w.n), pct: Number(w.max) > 0 ? Math.round((Number(w.score) / Number(w.max)) * 1000) / 1000 : null }));
  const [last14] = await db.execute<{ n: number }>(sql`select count(*)::int as n ${base} and ea.submitted_at > now() - interval '14 days'`);
  return {
    byType: split([...byType]),
    byDifficulty: split([...byDiff]),
    weeks: week,
    recent: [...recent].map((r) => ({ id: r.id, title: r.title, custom: !!r.custom, pct: Math.round((Number(r.total) / Number(r.max)) * 1000) / 1000, at: r.at })),
    due: Number([...due][0]?.n ?? 0),
    last14: Number(last14?.n ?? 0),
  };
}

export async function coachAllowance(userId: string) {
  const e = await entitlement(userId, "ai.coach");
  return { allowed: e.allowed, remaining: e.remaining };
}

/** The saved advice, and whether it still matches the current results. */
export async function savedAdvice(userId: string, stats: CoachStats, lang: CoachLang) {
  const [r] = await db.select().from(coachReports).where(eq(coachReports.userId, userId)).limit(1);
  if (!r) return null;
  return { plan: r.plan, createdAt: r.createdAt.toISOString(), current: r.lang === lang && r.statsHash === textHash(statsKey(stats, lang), lang) };
}

export type AdviceResult =
  | { ok: true; plan: CoachPlan; createdAt: string; cached: boolean; remaining: number | null }
  | { ok: false; error: "few" | "quota" | "busy" | "unavailable" };

export async function coachAdvice(userId: string, lang: CoachLang): Promise<AdviceResult> {
  const stats = await coachStats(userId, lang);
  if (stats.answered < MIN_ANSWERS * 3) return { ok: false, error: "few" };
  const hash = textHash(statsKey(stats, lang), lang);
  const saved = await savedAdvice(userId, stats, lang);
  if (saved?.current) {
    const { remaining } = await coachAllowance(userId);
    return { ok: true, plan: saved.plan, createdAt: saved.createdAt, cached: true, remaining };
  }
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  const allowance = await coachAllowance(userId);
  if (!allowance.allowed) return { ok: false, error: "quota" };

  let plan: CoachPlan | null = null;
  try {
    const r = await completeJson({ system: coachPrompt(lang), user: `RESULTS:\n${digest(stats)}`, maxOutputTokens: 1200, temperature: 0.4, feature: "coach" });
    plan = parsePlan(r.text);
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[coach] ai", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (!plan) return { ok: false, error: "unavailable" };
  const now = new Date();
  await db
    .insert(coachReports)
    .values({ userId, lang, statsHash: hash, plan, createdAt: now })
    .onConflictDoUpdate({ target: coachReports.userId, set: { lang, statsHash: hash, plan: sql`excluded.plan`, createdAt: now } });
  await recordUse(userId, "ai.coach");
  return { ok: true, plan, createdAt: now.toISOString(), cached: false, remaining: allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1) };
}
