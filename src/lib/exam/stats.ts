import "server-only";

import { and, desc, eq, isNotNull, sql } from "drizzle-orm";

import { boardAvailable, boardRank, type BoardRow, boardTop, claimBoardSeed, recordResults, seedBoard } from "@/lib/counters/exam-board";
import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams, subjects } from "@/lib/db/schema";

import { released } from "./released";

export { formatDuration } from "./format";

/*
 * Exam analytics: per-exam stats, leaderboards (best attempt per student), rank of an attempt,
 * and a student's own practice summary (streak, time, accuracy by subject).
 * Only finished attempts count; live exams with unpublished results are left out by callers.
 */

const FINISHED = sql`${examAttempts.status} = 'graded'`;

export type ExamStats = { attempts: number; students: number; avgPct: number | null; bestPct: number | null; avgTimeMs: number | null };

export async function examStats(examId: string): Promise<ExamStats> {
  const [r] = await db.execute<{ attempts: number; students: number; avg_pct: number | null; best_pct: number | null; avg_time: number | null }>(sql`
    select count(*)::int as attempts,
           count(distinct user_id)::int as students,
           round(avg(case when max_score > 0 then total_score / max_score * 100 end))::int as avg_pct,
           round(max(case when max_score > 0 then total_score / max_score * 100 end))::int as best_pct,
           round(avg(extract(epoch from (submitted_at - started_at)) * 1000))::bigint as avg_time
    from exam_attempts where exam_id = ${examId} and ${FINISHED}`);
  return {
    attempts: r?.attempts ?? 0,
    students: r?.students ?? 0,
    avgPct: r?.avg_pct ?? null,
    bestPct: r?.best_pct ?? null,
    avgTimeMs: r?.avg_time != null ? Number(r.avg_time) : null,
  };
}

/*
 * Leaderboards and ranks are answered by the exam's Durable Object (lib/counters/exam-board.ts)
 * once it is seeded, so 20,000 students opening their results don't each scan every attempt.
 * Postgres answers until then, and the first caller fills the object.
 */
const BEST = (examId: string) => sql`
  select distinct on (a.user_id) a.id, a.user_id, a.total_score, a.max_score,
         (extract(epoch from (a.submitted_at - a.started_at)) * 1000)::bigint as time_ms
  from exam_attempts a
  where a.exam_id = ${examId} and a.status = 'graded' and a.submitted_at is not null and a.user_id is not null
  order by a.user_id, a.total_score desc, (a.submitted_at - a.started_at) asc`;

async function ensureBoard(examId: string) {
  if (!boardAvailable(examId) || !(await claimBoardSeed(examId))) return;
  const rows = await db.execute<{ id: string; user_id: string; total_score: number; max_score: number; time_ms: number; name: string; image: string | null }>(sql`
    with best as (${BEST(examId)})
    select b.*, u.name, u.image from best b join users u on u.id = b.user_id`);
  await seedBoard(
    examId,
    [...rows].map((r) => ({ user: r.user_id, attempt: r.id, name: shortName(r.name), image: r.image, score: Number(r.total_score), max: Number(r.max_score), time_ms: Number(r.time_ms) })),
  );
}

/** Newly graded attempts → their exams' objects (finalize and re-grading call this). */
export async function pushResults(attemptIds: string[]) {
  if (!attemptIds.length || !boardAvailable("any")) return;
  const rows = await db.execute<{ id: string; exam_id: string; user_id: string; total_score: number; max_score: number; time_ms: number; name: string; image: string | null; custom: boolean }>(sql`
    select a.id, a.exam_id, a.user_id, a.total_score, a.max_score, e.custom, u.name, u.image,
           (extract(epoch from (a.submitted_at - a.started_at)) * 1000)::bigint as time_ms
    from exam_attempts a join exams e on e.id = a.exam_id join users u on u.id = a.user_id
    where a.id in ${attemptIds} and a.status = 'graded' and a.submitted_at is not null`);
  const byExam = new Map<string, BoardRow[]>();
  for (const r of rows) {
    if (r.custom) continue;
    const list = byExam.get(r.exam_id) ?? [];
    list.push({ user: r.user_id, attempt: r.id, name: shortName(r.name), image: r.image, score: Number(r.total_score), max: Number(r.max_score), time_ms: Number(r.time_ms) });
    byExam.set(r.exam_id, list);
  }
  await Promise.all([...byExam].map(([examId, list]) => recordResults(examId, list)));
}

/** Competition ranking (1, 2, 2, 4) over rows already in board order. */
function ranked(rows: BoardRow[]): LeaderRow[] {
  let rank = 0;
  return rows.map((r, i) => {
    const prev = rows[i - 1];
    if (!prev || prev.score !== r.score || prev.time_ms !== r.time_ms) rank = i + 1;
    return { rank, userId: r.user, name: r.name, image: r.image, score: r.score, maxScore: r.max, timeMs: r.time_ms, attemptId: r.attempt };
  });
}

export type LeaderRow = { rank: number; userId: string; name: string; image: string | null; score: number; maxScore: number; timeMs: number; attemptId: string };

/** Best attempt per student: higher score first, then less time. Names are shortened for privacy. */
export async function leaderboard(examId: string, limit = 10): Promise<LeaderRow[]> {
  const top = await boardTop(examId, limit);
  if (top) return ranked(top);
  await ensureBoard(examId).catch((err) => console.warn("[exam] board seed", err));
  const rows = await db.execute<{ user_id: string; name: string; image: string | null; total_score: number; max_score: number; time_ms: number; id: string; rank: number }>(sql`
    with best as (
      select distinct on (a.user_id) a.id, a.user_id, a.total_score, a.max_score,
             (extract(epoch from (a.submitted_at - a.started_at)) * 1000)::bigint as time_ms
      from exam_attempts a
      where a.exam_id = ${examId} and a.status = 'graded' and a.submitted_at is not null
      order by a.user_id, a.total_score desc, (a.submitted_at - a.started_at) asc
    )
    select b.*, u.name, u.image, rank() over (order by b.total_score desc, b.time_ms asc)::int as rank
    from best b join users u on u.id = b.user_id
    order by rank limit ${limit}`);
  return rows.map((r) => ({ rank: r.rank, userId: r.user_id, name: shortName(r.name), image: r.image, score: Number(r.total_score), maxScore: Number(r.max_score), timeMs: Number(r.time_ms), attemptId: r.id }));
}

/** Where this attempt stands against every other student's best attempt. */
export async function rankOf(examId: string, userId: string, score: number, timeMs: number): Promise<{ rank: number; of: number; percentile: number }> {
  const fromBoard = await boardRank(examId, userId, score, timeMs);
  if (fromBoard) return rankFrom(fromBoard);
  await ensureBoard(examId).catch((err) => console.warn("[exam] board seed", err));
  const [r] = await db.execute<{ better: number; others: number }>(sql`
    with best as (
      select distinct on (user_id) user_id, total_score,
             (extract(epoch from (submitted_at - started_at)) * 1000)::bigint as time_ms
      from exam_attempts
      where exam_id = ${examId} and status = 'graded' and submitted_at is not null and user_id <> ${userId}
      order by user_id, total_score desc, (submitted_at - started_at) asc
    )
    select count(*) filter (where total_score > ${score} or (total_score = ${score} and time_ms < ${timeMs}))::int as better,
           count(*)::int as others
    from best`);
  return rankFrom({ better: r?.better ?? 0, others: r?.others ?? 0 });
}

function rankFrom(r: { better: number; others: number }) {
  const of = r.others + 1;
  const rank = r.better + 1;
  return { rank, of, percentile: of > 1 ? Math.round(((of - rank) / (of - 1)) * 100) : 100 };
}

export function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1].charAt(0)}.` : parts[0] || "—";
}

export type MyPractice = {
  attempts: number;
  totalTimeMs: number;
  answered: number;
  correct: number;
  streak: number;
  activeDays: string[]; // last 30 days, yyyy-mm-dd (Dhaka) with at least one finished attempt
  /** The last 30 days (Dhaka), oldest first: finished exams, minutes spent and the average score that day. */
  daily: PracticeDay[];
  bySubject: { subjectBn: string; subjectEn: string; answered: number; correct: number }[];
  recent: { pct: number; at: string }[];
};

export type PracticeDay = { date: string; exams: number; minutes: number; avgPct: number | null };

/** A student's practice summary for the dashboard. */
export async function myPractice(userId: string): Promise<MyPractice> {
  const [totals] = await db.execute<{ attempts: number; time_ms: number }>(sql`
    select count(*)::int as attempts, coalesce(sum(extract(epoch from (submitted_at - started_at)) * 1000), 0)::bigint as time_ms
    from exam_attempts where user_id = ${userId} and status in ('graded', 'grading') and submitted_at is not null`);

  const [ans] = await db.execute<{ answered: number; correct: number }>(sql`
    select count(*) filter (where aa.status in ('graded', 'needs_review'))::int as answered,
           count(*) filter (where aa.status = 'graded' and aa.score >= aa.max_score and aa.max_score > 0)::int as correct
    from attempt_answers aa join exam_attempts a on a.id = aa.attempt_id
    where a.user_id = ${userId} and a.status = 'graded' and ${released(sql`a.exam_id`)}`);

  const days = await db.execute<{ d: string; exams: number; ms: number; pct: number | null }>(sql`
    select to_char(submitted_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as d, count(*)::int as exams,
           coalesce(sum(extract(epoch from (submitted_at - started_at)) * 1000), 0)::bigint as ms,
           round(avg(case when status = 'graded' and max_score > 0 and ${released(sql`exam_attempts.exam_id`)} then total_score / max_score * 100 end))::int as pct
    from exam_attempts where user_id = ${userId} and submitted_at is not null
      and submitted_at > now() - interval '60 days'
    group by 1 order by 1 desc`);

  const bySubject = await db
    .select({
      subjectBn: subjects.nameBn,
      subjectEn: subjects.nameEn,
      answered: sql<number>`count(*) filter (where ${attemptAnswers.status} in ('graded', 'needs_review'))::int`,
      correct: sql<number>`count(*) filter (where ${attemptAnswers.status} = 'graded' and ${attemptAnswers.score} >= ${attemptAnswers.maxScore} and ${attemptAnswers.maxScore} > 0)::int`,
    })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .innerJoin(subjects, eq(subjects.id, exams.subjectId))
    .where(and(eq(examAttempts.userId, userId), eq(examAttempts.status, "graded"), released(examAttempts.examId)))
    .groupBy(subjects.nameBn, subjects.nameEn);

  const recent = await db.execute<{ pct: number; at: string }>(sql`
    select round(case when max_score > 0 then total_score / max_score * 100 else 0 end)::int as pct, submitted_at::text as at
    from exam_attempts where user_id = ${userId} and status = 'graded' and submitted_at is not null and ${released(sql`exam_attempts.exam_id`)}
    order by submitted_at desc limit 12`);

  // Streak: consecutive days (Dhaka) ending today or yesterday.
  const set = new Set(days.map((d) => d.d));
  const dhaka = (offset: number) => new Date(Date.now() + 6 * 3600_000 - offset * 86_400_000).toISOString().slice(0, 10);
  let streak = 0;
  let start = set.has(dhaka(0)) ? 0 : set.has(dhaka(1)) ? 1 : -1;
  if (start >= 0) while (set.has(dhaka(start++))) streak++;

  return {
    attempts: totals?.attempts ?? 0,
    totalTimeMs: Number(totals?.time_ms ?? 0),
    answered: ans?.answered ?? 0,
    correct: ans?.correct ?? 0,
    streak,
    activeDays: Array.from({ length: 30 }, (_, i) => dhaka(29 - i)).filter((d) => set.has(d)),
    daily: Array.from({ length: 30 }, (_, i) => {
      const date = dhaka(29 - i);
      const r = days.find((x) => x.d === date);
      return { date, exams: r?.exams ?? 0, minutes: r ? Math.round(Number(r.ms) / 60_000) : 0, avgPct: r?.pct ?? null };
    }),
    bySubject: bySubject.filter((b) => b.answered > 0).sort((a, b) => b.answered - a.answered),
    recent: [...recent].reverse().map((r) => ({ pct: r.pct, at: r.at })),
  };
}

/** Question-type mix, total marks and negative marking of an exam (for its landing page). */
export async function examOverview(examId: string) {
  const rows = await db.execute<{ type: string; n: number; marks: number; negative: number }>(sql`
    select q.type, count(*)::int as n, sum(coalesce(eq.marks_override, q.marks))::float as marks, max(q.negative_marks)::float as negative
    from exam_questions eq join questions q on q.id = eq.question_id
    where eq.exam_id = ${examId}
    group by q.type order by n desc`);
  return {
    types: rows.map((r) => ({ type: r.type, n: r.n })),
    questions: rows.reduce((s, r) => s + r.n, 0),
    totalMarks: rows.reduce((s, r) => s + Number(r.marks), 0),
    negative: Math.max(0, ...rows.map((r) => Number(r.negative))),
  };
}

/** The student's attempts at one exam, newest first. */
export async function myAttemptsAt(examId: string, userId: string) {
  return db
    .select({ id: examAttempts.id, status: examAttempts.status, total: examAttempts.totalScore, max: examAttempts.maxScore, startedAt: examAttempts.startedAt, submittedAt: examAttempts.submittedAt, no: examAttempts.attemptNo,
      incomplete: sql<boolean>`${examAttempts.status} = 'grading' and exists (select 1 from attempt_answers aa where aa.attempt_id = ${examAttempts.id} and aa.status in ('needs_review', 'waiting') and aa.score is null)` })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, userId)))
    .orderBy(sql`${examAttempts.startedAt} desc`)
    .limit(10);
}

/** Saved questions with their answers and explanations (the student has already seen them in a result). */
export type SavedQuestion = {
  id: string;
  type: string;
  language: string | null;
  stem: string;
  explanation: string | null;
  created_at: string;
  options: { text: string; correct: boolean }[] | null;
  accepted: string[] | null;
  numeric: number | null;
  model: string | null;
  note: string | null;
  difficulty: string;
  subject_id: string | null;
  subject_bn: string | null;
  subject_en: string | null;
  level_bn: string | null;
  level_en: string | null;
  chapter_bn: string | null;
  chapter_en: string | null;
  wrong: boolean;
};

/** Saved questions with their answer, labels, the student's note and whether they got it wrong before. */
export async function savedQuestions(userId: string): Promise<SavedQuestion[]> {
  const rows = await db.execute<SavedQuestion>(sql`
    select q.id, q.type::text as type, q.language, q.stem, q.explanation, b.created_at::text, b.note, q.difficulty::text as difficulty,
      s.id as subject_id, s.name_bn as subject_bn, s.name_en as subject_en, l.name_bn as level_bn, l.name_en as level_en, c.name_bn as chapter_bn, c.name_en as chapter_en,
      (select json_agg(json_build_object('text', o.text, 'correct', o.is_correct) order by o.sort) from question_options o where o.question_id = q.id) as options,
      k.accepted, k.numeric_value as numeric,
      (select r.model_answer from rubrics r where r.question_id = q.id order by r.version desc limit 1) as model,
      coalesce((select bool_or(aa.status = 'graded' and coalesce(aa.score, 0) < aa.max_score) from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id where ea.user_id = ${userId} and aa.question_id = q.id), false) as wrong
    from question_bookmarks b
    join questions q on q.id = b.question_id
    left join subjects s on s.id = q.subject_id
    left join levels l on l.id = q.level_id
    left join chapters c on c.id = q.chapter_id
    left join answer_keys k on k.question_id = q.id
    where b.user_id = ${userId}
    order by b.created_at desc limit 500`);
  return [...rows];
}

/*
 * Share of students who got each question right (graded attempts only, answers still in
 * Postgres). Shown on results next to each question; a question needs at least five answers
 * before its share means anything. Kept for ten minutes per isolate: thousands of students open
 * their results at once after a live exam.
 */
export const RATE_MIN_ANSWERS = 5;
const rateCache = new Map<string, { at: number; rates: Record<string, number> }>();

export async function questionRates(examId: string, questionIds: string[]): Promise<Record<string, number>> {
  const hit = rateCache.get(examId);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.rates;
  if (!questionIds.length) return {};
  const ids = sql.join(questionIds.map((q) => sql`${q}::uuid`), sql`, `);
  const rows = await db.execute<{ question_id: string; n: number; right: number }>(sql`
    select aa.question_id, count(*)::int as n, count(*) filter (where aa.score >= aa.max_score and aa.max_score > 0)::int as right
    from attempt_answers aa join exam_attempts a on a.id = aa.attempt_id
    where a.exam_id = ${examId} and a.status = 'graded' and aa.question_id in (${ids})
    group by aa.question_id`);
  const rates = Object.fromEntries([...rows].filter((r) => r.n >= RATE_MIN_ANSWERS).map((r) => [r.question_id, Math.round((r.right / r.n) * 100)]));
  if (rateCache.size > 200) rateCache.clear();
  rateCache.set(examId, { at: Date.now(), rates });
  return rates;
}

/** Subject ids a member has practised, most first (exams and quizzes they handed in). */
export async function practisedSubjects(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: exams.subjectId })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examAttempts.userId, userId), isNotNull(exams.subjectId), isNotNull(examAttempts.submittedAt)))
    .groupBy(exams.subjectId)
    .orderBy(desc(sql`count(*)`), desc(sql`max(${examAttempts.submittedAt})`))
    .limit(20);
  return rows.map((r) => r.id!);
}
