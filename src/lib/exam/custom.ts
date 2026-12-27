import "server-only";

import { eq, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { entitlement, recordUse } from "@/lib/plans";
import { subtreeIds } from "@/lib/syllabus";
import { examQuestions, exams, subjects } from "@/lib/db/schema";

import { keepTogether, pickApart, sketch } from "./alike";
import { ExamError, startAttempt } from "./service";

/*
 * "Build your own quiz": a private practice exam drawn at random from the active question bank.
 * Only rule-graded question types are used (instant results), and questions that belong to a live
 * exam are never drawn, so a custom quiz can't leak a live paper.
 *
 * The reader picks where questions come from (whole bank, ones never seen, past mistakes, saved
 * questions), the class, any subjects and chapters, question types, difficulty, size, timing and
 * whether options are shuffled.
 */

export const CUSTOM_TYPES = ["mcq_single", "mcq_multi", "true_false", "fill_blank", "numeric"] as const;
export const CUSTOM_SIZES = [5, 10, 20, 30, 50] as const;
/** Any question count in this range may be typed in the builder ("custom"). */
export const CUSTOM_COUNT_MIN = 3;
export const CUSTOM_COUNT_MAX = 100;
/** A typed per-question pace (seconds) or a typed total time (minutes). */
export const CUSTOM_PACE_MIN = 10;
export const CUSTOM_PACE_MAX = 600;
export const CUSTOM_TOTAL_MAX = 240;
export const CUSTOM_SOURCES = ["all", "unseen", "mistakes", "saved", "board"] as const;
export const CUSTOM_DIFFICULTIES = ["easy", "medium", "hard"] as const;
/* Seconds per question; 0 = no timer (a generous limit is still set, the server clock decides). */

export type CustomSource = (typeof CUSTOM_SOURCES)[number];
export type CustomQuizInput = {
  levelId?: string | null;
  subjectIds?: string[];
  chapterIds?: string[];
  types?: (typeof CUSTOM_TYPES)[number][];
  difficulties?: (typeof CUSTOM_DIFFICULTIES)[number][];
  source?: CustomSource;
  count: number;
  secondsPerQuestion: number;
  /** Total time in minutes; overrides the per-question pace when set. */
  totalMinutes?: number | null;
  shuffleOptions?: boolean;
  locale: "bn" | "en";
};

export type QuizOptionRow = {
  levelId: string;
  levelSlug: string;
  /** The family above this level (ssc above ssc-2027), so a member's class matches either. */
  parentSlug: string | null;
  subjectSlug: string;
  levelBn: string;
  levelEn: string | null;
  levelSort: number;
  subjectId: string;
  subjectBn: string;
  subjectEn: string | null;
  chapterId: string | null;
  chapterBn: string | null;
  chapterEn: string | null;
  chapterSort: number | null;
  type: string;
  difficulty: string;
  n: number;
  unseen: number;
  mistakes: number;
  saved: number;
  /** Past-paper questions a person has checked against the paper. */
  board: number;
};

/** Questions kept out of practice and revision: in a live exam that isn't over, or whose results aren't published yet. */
export const liveIds = sql`(select eq.question_id from exam_questions eq join exams e on e.id = eq.exam_id where e.mode = 'live' and (e.status in ('draft','scheduled','open') or e.result_publish_at > now()))`;
const types = sql.join(
  CUSTOM_TYPES.map((t) => sql`${t}`),
  sql`, `,
);

/** Gap questions (word tables, drag & drop, put-in-order) need the full exam runner, not the quick quiz. */
export const plainOnly = sql`q.display is null and q.stem not like '%[[%'`;

/** A past-paper question whose source a person has verified (the only kind shown as a board question). */
export const isBoard = sql`exists (select 1 from question_sources qs where qs.question_id = q.id and qs.kind = 'past_paper' and qs.verified_at is not null)`;

/** Per-user history: questions answered before, and whether any answer was wrong. */
const mine = (userId: string) =>
  sql`(select aa.question_id, bool_or(aa.status = 'graded' and coalesce(aa.score, 0) < aa.max_score) as wrong
       from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id
       where ea.user_id = ${userId} group by aa.question_id)`;

/**
 * Every usable question counted by class × subject × chapter × type × difficulty, plus how many of
 * them this reader hasn't seen, got wrong, or saved — the builder filters these rows in the browser.
 */
export async function customQuizOptions(locale: "bn" | "en", userId: string): Promise<QuizOptionRow[]> {
  const rows = await db.execute<QuizOptionRow>(sql`
    select l.id as "levelId", l.slug as "levelSlug", pl.slug as "parentSlug", s.slug as "subjectSlug", l.name_bn as "levelBn", l.name_en as "levelEn", l.sort as "levelSort",
           s.id as "subjectId", s.name_bn as "subjectBn", s.name_en as "subjectEn",
           c.id as "chapterId", c.name_bn as "chapterBn", c.name_en as "chapterEn", c.sort as "chapterSort",
           q.type::text as "type", q.difficulty::text as "difficulty",
           count(*)::int as n,
           count(*) filter (where m.question_id is null)::int as unseen,
           count(*) filter (where m.wrong)::int as mistakes,
           count(*) filter (where b.question_id is not null)::int as saved,
           count(*) filter (where ${isBoard})::int as board
    from questions q
    join levels l on l.id = q.level_id
    left join levels pl on pl.id = l.parent_id
    join subjects s on s.id = q.subject_id
    left join chapters c on c.id = q.chapter_id
    left join ${mine(userId)} m on m.question_id = q.id
    left join question_bookmarks b on b.question_id = q.id and b.user_id = ${userId}
    where q.status = 'active' and q.parent_id is null and q.type::text in (${types}) and ${plainOnly}
      and q.language = ${locale} and q.id not in ${liveIds}
      and not l.hidden and not s.hidden and not coalesce(c.hidden, false)
    group by l.id, l.slug, pl.slug, l.name_bn, l.name_en, l.sort, s.id, s.slug, s.name_bn, s.name_en, c.id, c.name_bn, c.name_en, c.sort, q.type, q.difficulty
    order by l.sort, s.name_bn, c.sort nulls last`);
  return [...rows].map((r) => ({ ...r, n: Number(r.n), unseen: Number(r.unseen), mistakes: Number(r.mistakes), saved: Number(r.saved), board: Number(r.board) }));
}

/** Picks random usable question ids for the builder's filters (shared by quizzes and practice): no repeats, passages together. */
export async function pickQuestions(userId: string, input: Omit<CustomQuizInput, "secondsPerQuestion" | "totalMinutes" | "shuffleOptions">): Promise<{ id: string }[]> {
  const list = (xs: string[]) =>
    sql.join(
      xs.map((x) => sql`${x}`),
      sql`, `,
    );
  const where: SQL[] = [
    sql`q.status = 'active'`,
    sql`q.parent_id is null`,
    sql`q.type::text in (${input.types?.length ? list(input.types) : types})`,
    plainOnly,
    sql`q.language = ${input.locale}`,
    sql`q.id not in ${liveIds}`,
  ];
  if (input.levelId) where.push(sql`q.level_id = ${input.levelId}`);
  if (input.subjectIds?.length) where.push(sql`q.subject_id in (${list(input.subjectIds)})`);
  // a chapter means everything filed under it too (its topics)
  if (input.chapterIds?.length) where.push(sql`q.chapter_id in (${list(await subtreeIds(input.chapterIds))})`);
  if (input.difficulties?.length) where.push(sql`q.difficulty::text in (${list(input.difficulties)})`);
  const source = input.source ?? "all";
  if (source === "unseen") where.push(sql`m.question_id is null`);
  if (source === "mistakes") where.push(sql`m.wrong`);
  if (source === "saved") where.push(sql`b.question_id is not null`);
  if (source === "board") where.push(isBoard);

  // More than needed, in a random order that keeps the questions of one passage (same first paragraph) side by side;
  // repeats are then left out here, so a set of 25 never asks one thing twice.
  const seed = crypto.randomUUID();
  const rows = await db.execute<{ id: string; stem: string; answers: string[] | null }>(sql`
      select q.id, q.stem, (select array_agg(o.text) from question_options o where o.question_id = q.id and o.is_correct) as answers
      from questions q
      left join ${mine(userId)} m on m.question_id = q.id
      left join question_bookmarks b on b.question_id = q.id and b.user_id = ${userId}
      where ${sql.join(where, sql` and `)}
      order by md5(${seed} || split_part(q.stem, E'\n\n', 1)), random() limit ${Math.max(40, input.count * 3)}`);
  const pool = [...rows].map((r) => ({ id: r.id, s: sketch(r) }));
  return keepTogether(pickApart(pool, input.count, (q) => q.s), (q) => q.s.group).map(({ id }) => ({ id }));
}

export async function createCustomQuiz(userId: string, input: CustomQuizInput) {
  // Daily allowance from the user's plan (lib/plans: Free = 30 a day, plus any credits).
  if (!(await entitlement(userId, "exam.custom")).allowed) throw new ExamError("max_attempts", "daily custom quiz limit");

  const picked = await pickQuestions(userId, input);
  if (picked.length < Math.min(3, input.count)) throw new ExamError("invalid", "not enough questions");

  const bn = input.locale === "bn";
  const source = input.source ?? "all";
  const subjectRows = input.subjectIds?.length === 1 ? await db.select({ bn: subjects.nameBn, en: subjects.nameEn }).from(subjects).where(eq(subjects.id, input.subjectIds[0])) : [];
  const sourceLabel = { all: "", unseen: bn ? "নতুন প্রশ্ন · " : "New questions · ", mistakes: bn ? "ভুলগুলো · " : "My mistakes · ", saved: bn ? "সংরক্ষিত · " : "Saved · ", board: bn ? "বোর্ড প্রশ্ন · " : "Board questions · " }[source];
  const label = subjectRows[0] ? (bn ? subjectRows[0].bn : (subjectRows[0].en ?? subjectRows[0].bn)) : bn ? "মিশ্র" : "Mixed";
  const pace = input.secondsPerQuestion;
  const minutes = input.totalMinutes ? Math.min(CUSTOM_TOTAL_MAX, Math.max(1, input.totalMinutes)) : pace > 0 ? Math.max(1, Math.ceil((picked.length * pace) / 60)) : Math.min(240, Math.max(30, picked.length * 3));

  const [exam] = await db
    .insert(exams)
    .values({
      slug: `custom-${crypto.randomUUID()}`,
      title: bn ? `নিজের কুইজ: ${sourceLabel}${label}` : `My quiz: ${sourceLabel}${label}`,
      description: bn ? `${picked.length}টি এলোমেলো প্রশ্ন` : `${picked.length} random questions`,
      locale: input.locale,
      mode: "practice",
      status: "open",
      custom: true,
      levelId: input.levelId ?? null,
      subjectId: input.subjectIds?.length === 1 ? input.subjectIds[0] : null,
      durationMinutes: minutes,
      shuffleQuestions: false,
      shuffleOptions: input.shuffleOptions ?? true,
      maxAttempts: 1,
      createdBy: userId,
    })
    .returning();
  await db.insert(examQuestions).values(picked.map((q, sort) => ({ examId: exam.id, questionId: q.id, sort })));
  await recordUse(userId, "exam.custom");
  return startAttempt(exam.id, userId);
}
