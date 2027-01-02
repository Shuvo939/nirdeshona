import "server-only";

import { and, eq, gt, gte, isNotNull, lt, sql } from "drizzle-orm";

import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser } from "@/lib/ai/run";
import { creditBalance } from "@/lib/credits";
import { db } from "@/lib/db";
import { attemptAnswers, chapters, coachReports, examAttempts, levels, questions, subjects } from "@/lib/db/schema";
import { counted } from "@/lib/exam/counted";
import { released } from "@/lib/exam/released";
import { textHash } from "@/lib/notes/summary-rules";
import { myClass } from "@/lib/prefs";
import { askable } from "@/lib/study";
import { subjectOrder, takesSubject } from "@/lib/syllabus/choices";

import { COACH_CONTRACT } from "./contract";
import { buildStats, coachPrompt, digest, MIN_ANSWERS, parsePlan, slipKind, statsKey, STRONG_FROM, WINDOW_DAYS, type CoachExtras, type CoachLang, type CoachPlan, type CoachStats, type Ready, type SlipKind, type TopicRow } from "./rules";
import { savePlanTasks, tasksOf, type PlanTask } from "./tasks";

/*
 * The performance coach (Step 18). Per-topic results come from the person's graded answers of
 * the last 90 days (free, no AI). The AI advice (paid with AI credits)
 * sees only subject names and numbers; it is kept per person and
 * reused while the results are unchanged, without an AI call or a charge.
 */

const DAY = 86_400_000;

async function totals(userId: string, from: Date, to: Date) {
  const [r] = await db
    .select({ score: sql<number>`coalesce(sum(${attemptAnswers.score}), 0)::float`, max: sql<number>`coalesce(sum(${attemptAnswers.maxScore}), 0)::float` })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .where(and(eq(examAttempts.userId, userId), counted, eq(attemptAnswers.status, "graded"), gte(examAttempts.submittedAt, from), lt(examAttempts.submittedAt, to), released(examAttempts.examId)));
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
    .where(and(eq(examAttempts.userId, userId), isNotNull(examAttempts.submittedAt), gt(examAttempts.submittedAt, since), counted, eq(attemptAnswers.status, "graded"), gt(attemptAnswers.maxScore, 0), released(examAttempts.examId)))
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
    where ea.user_id = ${userId} and not ea.own_ai and ea.submitted_at > ${since} and aa.status = 'graded' and aa.max_score > 0 and ${released(sql`ea.exam_id`)}`;
  type Row = { key: string; n: number; score: number; max: number };
  const split = (rows: Row[]) =>
    [...rows].map((r) => ({ key: r.key, answered: Number(r.n), pct: Number(r.max) > 0 ? Math.round((Number(r.score) / Number(r.max)) * 1000) / 1000 : 0 })).sort((a, b) => b.answered - a.answered);
  const [byType, byDiff, byHour, weeks, recent, due] = await Promise.all([
    db.execute<Row>(sql`select q.type::text as key, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max ${base} group by 1`),
    db.execute<Row>(sql`select q.difficulty::text as key, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max ${base} group by 1`),
    db.execute<Row>(sql`select case when h >= 5 and h < 12 then 'morning' when h >= 12 and h < 17 then 'noon' when h >= 17 and h < 21 then 'evening' else 'night' end as key, count(*)::int as n, sum(score)::float as score, sum(max_score)::float as max
      from (select extract(hour from ea.submitted_at at time zone 'Asia/Dhaka') as h, aa.score, aa.max_score ${base}) x group by 1`),
    db.execute<{ week: string; n: number; score: number; max: number }>(sql`
      select to_char(date_trunc('week', ea.submitted_at + interval '6 hours'), 'YYYY-MM-DD') as week, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max
      ${base} and ea.submitted_at > now() - interval '56 days' group by 1 order by 1`),
    db.execute<{ id: string; title: string; custom: boolean; total: number; max: number; at: string }>(sql`
      select ea.id, e.title, e.custom, ea.total_score::float as total, ea.max_score::float as max, ea.submitted_at::text as at
      from exam_attempts ea join exams e on e.id = ea.exam_id
      where ea.user_id = ${userId} and not ea.own_ai and ea.status = 'graded' and ea.max_score > 0 and ${released(sql`ea.exam_id`)} order by ea.submitted_at desc limit 5`),
    db.execute<{ n: number }>(sql`select count(*)::int as n from review_cards where user_id = ${userId} and due_at <= now() and ${askable}`),
  ]);
  const week = [...weeks].map((w) => ({ week: w.week, answered: Number(w.n), pct: Number(w.max) > 0 ? Math.round((Number(w.score) / Number(w.max)) * 1000) / 1000 : null }));
  const near = await db.execute<Row>(sql`select case when ea.submitted_at > now() - interval '7 days' then 'now' else 'before' end as key, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max ${base} and ea.submitted_at > now() - interval '14 days' group by 1`);
  const seven = (key: string) => {
    const r = [...near].find((x) => x.key === key);
    return { answered: Number(r?.n ?? 0), pct: r && Number(r.max) > 0 ? Math.round((Number(r.score) / Number(r.max)) * 1000) / 1000 : null };
  };
  const both = [seven("now"), seven("before")];
  return {
    byType: split([...byType]),
    byDifficulty: split([...byDiff]),
    byHour: split([...byHour]),
    weeks: week,
    recent: [...recent].map((r) => ({ id: r.id, title: r.title, custom: !!r.custom, pct: Math.round((Number(r.total) / Number(r.max)) * 1000) / 1000, at: r.at })),
    due: Number([...due][0]?.n ?? 0),
    last14: both[0].answered + both[1].answered,
    week: both,
  };
}

/** For the goal: how many chapters of their own subjects are answered enough, and strong (last 90 days). Empty without a class. */
export async function coachReady(userId: string, lang: CoachLang): Promise<Ready[]> {
  const who = await myClass(userId);
  if (!who) return [];
  const all = await db.select({ id: subjects.id, slug: subjects.slug, nameBn: subjects.nameBn, nameEn: subjects.nameEn }).from(subjects).innerJoin(levels, eq(levels.id, subjects.levelId)).where(and(eq(levels.slug, who.level), eq(subjects.hidden, false))).limit(80);
  const own = all.filter((s) => takesSubject(s.slug, who)).sort((a, b) => subjectOrder(a.slug) - subjectOrder(b.slug));
  if (!own.length) return [];
  const ids = sql.join(own.map((s) => sql`${s.id}::uuid`), sql`, `);
  // An answer to a topic counts for the chapter above it.
  const rows = await db.execute<{ subject_id: string; n: number; tried: number; strong: number }>(sql`
    with mine as (
      select c.path, count(*)::int as n, sum(aa.score)::float as score, sum(aa.max_score)::float as max
      from exam_attempts ea join attempt_answers aa on aa.attempt_id = ea.id join questions q on q.id = aa.question_id join chapters c on c.id = q.chapter_id
      where ea.user_id = ${userId} and not ea.own_ai and ea.submitted_at > now() - interval '${sql.raw(String(WINDOW_DAYS))} days' and aa.status = 'graded' and aa.max_score > 0 and q.subject_id in (${ids}) and ${released(sql`ea.exam_id`)}
      group by c.path
    ), each as (
      select ch.subject_id, coalesce(sum(m.n), 0) as n, coalesce(sum(m.score), 0) as score, coalesce(sum(m.max), 0) as max
      from chapters ch left join mine m on m.path like ch.path || '%'
      where ch.subject_id in (${ids}) and ch.kind = 'chapter' and not ch.hidden group by ch.id
    )
    select subject_id, count(*)::int as n, count(*) filter (where n >= ${MIN_ANSWERS})::int as tried, count(*) filter (where n >= ${MIN_ANSWERS} and score >= max * ${STRONG_FROM}::float)::int as strong from each group by 1`);
  const by = new Map([...rows].map((r) => [r.subject_id, r]));
  return own.flatMap((s) => {
    const r = by.get(s.id);
    return r ? [{ subjectId: s.id, subject: lang === "en" ? (s.nameEn ?? s.nameBn) : s.nameBn, chapters: Number(r.n), tried: Number(r.tried), strong: Number(r.strong) }] : [];
  });
}

export type TopicDetail = { right: number; slips: { kind: SlipKind; n: number }[]; types: { type: string; n: number; wrong: number }[]; questions: { id: string; stem: string; attemptId: string; kind: SlipKind }[] };

/** One chapter from the map: what kind of mistakes, in which types, and the latest questions they lost marks on. */
export async function coachTopic(userId: string, subjectId: string, chapterId: string | null): Promise<TopicDetail> {
  const rows = await db
    .select({ id: questions.id, stem: questions.stem, type: sql<string>`${questions.type}::text`, attemptId: examAttempts.id, score: sql<number>`coalesce(${attemptAnswers.score}, 0)::float`, max: sql<number>`${attemptAnswers.maxScore}::float`, ms: attemptAnswers.timeSpentMs, blank: sql<boolean>`${attemptAnswers.response} is null` })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .where(
      and(
        eq(examAttempts.userId, userId),
        gt(examAttempts.submittedAt, new Date(Date.now() - WINDOW_DAYS * DAY)),
        eq(attemptAnswers.status, "graded"),
        gt(attemptAnswers.maxScore, 0),
        eq(questions.subjectId, subjectId),
        chapterId ? eq(questions.chapterId, chapterId) : sql`${questions.chapterId} is null`,
        released(examAttempts.examId),
      ),
    )
    .orderBy(sql`${examAttempts.submittedAt} desc`)
    .limit(500);
  const slips = new Map<SlipKind, number>();
  const types = new Map<string, { n: number; wrong: number }>();
  const list: TopicDetail["questions"] = [];
  let right = 0;
  for (const r of rows) {
    const t = types.get(r.type) ?? { n: 0, wrong: 0 };
    types.set(r.type, t);
    t.n++;
    if (Number(r.score) >= Number(r.max)) {
      right++;
      continue;
    }
    t.wrong++;
    const kind = slipKind({ blank: !!r.blank, score: Number(r.score), max: Number(r.max), sec: Number(r.ms ?? 0) / 1000 });
    slips.set(kind, (slips.get(kind) ?? 0) + 1);
    if (list.length < 8 && !list.some((q) => q.id === r.id)) list.push({ id: r.id, stem: r.stem.replace(/\s+/g, " ").slice(0, 160), attemptId: r.attemptId, kind });
  }
  return { right, slips: [...slips].map(([kind, n]) => ({ kind, n })).sort((a, b) => b.n - a.n), types: [...types].map(([type, t]) => ({ type, ...t })).sort((a, b) => b.wrong - a.wrong), questions: list };
}

/** The saved advice, and whether it still matches the current results. */
export async function savedAdvice(userId: string, stats: CoachStats, lang: CoachLang) {
  const [r] = await db.select().from(coachReports).where(eq(coachReports.userId, userId)).limit(1);
  if (!r) return null;
  return { plan: r.plan as CoachPlan, batch: r.batch, tasks: r.batch ? await tasksOf(userId, r.batch) : [], createdAt: r.createdAt.toISOString(), current: r.lang === lang && r.statsHash === textHash(statsKey(stats, lang), lang) };
}

export type AdviceResult =
  | { ok: true; /** Their own AI made it. */ own?: boolean; plan: CoachPlan; batch: string | null; tasks: PlanTask[]; createdAt: string; cached: boolean; remaining: number | null }
  | { ok: false; error: "few" | "exam" | "quota" | "limit" | "price" | "busy" | "unavailable" | "rejected" | `own_${OwnErrorCode}` };

export async function coachAdvice(userId: string, lang: CoachLang): Promise<AdviceResult> {
  const stats = await coachStats(userId, lang);
  if (stats.answered < MIN_ANSWERS * 3) return { ok: false, error: "few" };
  const hash = textHash(statsKey(stats, lang), lang);
  const saved = await savedAdvice(userId, stats, lang);
  if (saved?.current) {
    const { total: remaining } = await creditBalance(userId);
    return { ok: true, plan: saved.plan, batch: saved.batch, tasks: saved.tasks, createdAt: saved.createdAt, cached: true, remaining };
  }
  const now = new Date();
  const batch = crypto.randomUUID();
  const r = await runForUser({
    userId,
    action: "coach",
    contract: COACH_CONTRACT,
    context: () => ({ lang, stats }),
    request: () => ({ system: coachPrompt(lang), user: `RESULTS:\n${digest(stats)}` }),
    parse: parsePlan,
    save: async (plan) => {
      await db
        .insert(coachReports)
        .values({ userId, lang, statsHash: hash, plan, batch, createdAt: now })
        .onConflictDoUpdate({ target: coachReports.userId, set: { lang, statsHash: hash, plan: sql`excluded.plan`, batch, createdAt: now } });
      await savePlanTasks(userId, batch, plan, stats);
    },
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "photo" ? "unavailable" : r.error };
  return { ok: true, own: r.source === "user" || undefined, plan: r.value, batch, tasks: await tasksOf(userId, batch), createdAt: now.toISOString(), cached: false, remaining: r.remaining };
}
