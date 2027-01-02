import "server-only";

import { eq, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { entitlement, recordUse } from "@/lib/plans";
import { subtreeIds } from "@/lib/syllabus";
import { examQuestions, exams, subjects } from "@/lib/db/schema";

import { CUSTOM_TYPES, paperMinutes, WRITTEN_TYPES, type PracticeRequest } from "./custom-input";
import { keepTogether, pickApart, sketch } from "./alike";
import { ExamError, startAttempt } from "./service";

/*
 * "Build your own quiz": a private practice exam drawn at random from the active question bank.
 * Rule-graded question types give their result at once; written ones come only when asked for (AI marks
 * them for credits, as in any practice exam). Questions of a live exam are never drawn, so it can't leak a paper.
 *
 * The reader picks where questions come from (whole bank, ones never seen, past mistakes, saved
 * questions), the class, any subjects and chapters, question types, difficulty, size, timing and
 * whether options are shuffled.
 */

export { CUSTOM_TYPES };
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
  /** Written questions: the most answers of one that AI marks (each costs credits). */
  parts: number;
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

const written = sql.join(
  WRITTEN_TYPES.map((t) => sql`${t}`),
  sql`, `,
);
/** Answers of a written question that AI marks: its parts, or itself. */
const aiParts = sql`greatest((select count(*) from questions p where p.parent_id = q.id and p.evaluation::text in ('ai', 'hybrid')), case when q.evaluation::text in ('ai', 'hybrid') and q.type::text = 'written' then 1 else 0 end)`;
/** A creative question needs its parts; one written question stands alone. */
const answerable = sql`(q.type::text = 'written' or exists (select 1 from questions p where p.parent_id = q.id))`;

/** Per-user history: questions answered before (a part counts for its question), and whether any answer was wrong. */
const mine = (userId: string | null) =>
  sql`(select coalesce(h.parent_id, h.id) as question_id, bool_or(aa.status = 'graded' and coalesce(aa.score, 0) < aa.max_score) as wrong
       from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id join questions h on h.id = aa.question_id
       where ea.user_id = ${userId} group by 1)`;

/**
 * Every usable question counted by class × subject × chapter × type × difficulty, plus how many of
 * them this reader hasn't seen, got wrong, or saved — the builder filters these rows in the browser.
 */
export async function customQuizOptions(locale: "bn" | "en", userId: string | null): Promise<QuizOptionRow[]> {
  const rows = await db.execute<QuizOptionRow>(sql`
    select l.id as "levelId", l.slug as "levelSlug", pl.slug as "parentSlug", s.slug as "subjectSlug", l.name_bn as "levelBn", l.name_en as "levelEn", l.sort as "levelSort",
           s.id as "subjectId", s.name_bn as "subjectBn", s.name_en as "subjectEn",
           c.id as "chapterId", c.name_bn as "chapterBn", c.name_en as "chapterEn", c.sort as "chapterSort",
           q.type::text as "type", q.difficulty::text as "difficulty",
           max(case when q.type::text in (${written}) then ${aiParts} else 0 end)::int as parts,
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
    left join question_bookmarks b on b.question_id = q.id and b.user_id = ${userId} and b.trashed_at is null
    where q.status = 'active' and q.parent_id is null and (q.type::text in (${types}) or (q.type::text in (${written}) and ${answerable})) and ${plainOnly}
      and q.language = ${locale} and q.id not in ${liveIds}
      and not l.hidden and not s.hidden and not coalesce(c.hidden, false)
    group by l.id, l.slug, pl.slug, l.name_bn, l.name_en, l.sort, s.id, s.slug, s.name_bn, s.name_en, c.id, c.name_bn, c.name_en, c.sort, q.type, q.difficulty
    order by l.sort, s.name_bn, c.sort nulls last`);
  return [...rows].map((r) => ({ ...r, parts: Number(r.parts), n: Number(r.n), unseen: Number(r.unseen), mistakes: Number(r.mistakes), saved: Number(r.saved), board: Number(r.board) }));
}

type Wanted = Pick<PracticeRequest, "levelId" | "subjectIds" | "chapterIds" | "types" | "difficulties" | "source" | "questionIds" | "count" | "locale"> & {
  /** Only these, in this order (the other rules still hold). */
  among?: string[];
  not?: string[];
};

/** Picks random usable question ids for the builder's filters (shared by quizzes and practice): no repeats, passages together. `long`: written questions instead. */
export async function pickQuestions(userId: string, input: Wanted, long = false): Promise<{ id: string }[]> {
  if (input.count <= 0) return [];
  const list = (xs: string[]) =>
    sql.join(
      xs.map((x) => sql`${x}`),
      sql`, `,
    );
  const where: SQL[] = [
    sql`q.status = 'active'`,
    sql`q.parent_id is null`,
    long ? sql`q.type::text in (${written}) and ${answerable}` : sql`q.type::text in (${input.types.length ? list(input.types) : types})`,
    plainOnly,
    sql`q.language = ${input.locale}`,
    sql`q.id not in ${liveIds}`,
  ];
  if (input.levelId) where.push(sql`q.level_id = ${input.levelId}`);
  if (input.subjectIds.length) where.push(sql`q.subject_id in (${list(input.subjectIds)})`);
  // a chapter means everything filed under it too (its topics)
  if (input.chapterIds.length) where.push(sql`q.chapter_id in (${list(await subtreeIds(input.chapterIds))})`);
  if (input.difficulties.length) where.push(sql`q.difficulty::text in (${list(input.difficulties)})`);
  // Chosen ones: only from what they saved themselves.
  if (input.questionIds?.length) where.push(sql`q.id in (${list(input.questionIds)}) and b.question_id is not null`);
  if (input.among) {
    if (!input.among.length) return [];
    where.push(sql`q.id in (${list(input.among)})`);
  }
  if (input.not?.length) where.push(sql`q.id not in (${list(input.not)})`);
  const { source } = input;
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
      left join question_bookmarks b on b.question_id = q.id and b.user_id = ${userId} and b.trashed_at is null
      where ${sql.join(where, sql` and `)}
      order by md5(${seed} || split_part(q.stem, E'\n\n', 1)), random() limit ${Math.max(40, input.count * 3, input.among?.length ?? 0)}`);
  const pool = [...rows].map((r) => ({ id: r.id, s: sketch(r) }));
  if (input.among) pool.sort((a, b) => input.among!.indexOf(a.id) - input.among!.indexOf(b.id));
  return keepTogether(pickApart(pool, input.count, (q) => q.s), (q) => q.s.group).map(({ id }) => ({ id }));
}

export async function createCustomQuiz(userId: string, input: PracticeRequest) {
  // Daily allowance from the user's plan (lib/plans: Free = 30 a day, plus any credits).
  if (!(await entitlement(userId, "exam.custom")).allowed) throw new ExamError("max_attempts", "daily custom quiz limit");

  const chosen = input.questionIds?.length ? { ...input, source: "saved" as const, count: input.questionIds.length } : input;
  const [quick, long] = await Promise.all([pickQuestions(userId, chosen), pickQuestions(userId, { ...chosen, count: chosen.written }, true)]);
  // Objective questions first, the long ones last, as on a paper.
  const picked = [...quick, ...long];
  if (chosen.questionIds?.length ? !picked.length : quick.length < Math.min(3, chosen.count) || (!quick.length && !long.length)) throw new ExamError("invalid", "not enough questions");

  const bn = input.locale === "bn";
  const subjectRows = input.subjectIds.length === 1 ? await db.select({ bn: subjects.nameBn, en: subjects.nameEn }).from(subjects).where(eq(subjects.id, input.subjectIds[0])) : [];
  const sourceLabel = { all: "", unseen: bn ? "নতুন প্রশ্ন" : "New questions", mistakes: bn ? "ভুলগুলো" : "My mistakes", saved: bn ? "সংরক্ষিত" : "Saved", board: bn ? "বোর্ড প্রশ্ন" : "Board questions" }[chosen.source];
  const label = subjectRows[0] ? (bn ? subjectRows[0].bn : (subjectRows[0].en ?? subjectRows[0].bn)) : bn ? "মিশ্র" : "Mixed";

  const [exam] = await db
    .insert(exams)
    .values({
      slug: `custom-${crypto.randomUUID()}`,
      title: `${bn ? "নিজের কুইজ" : "My quiz"}: ${[sourceLabel, label].filter(Boolean).join(", ")}`,
      description: bn ? `${picked.length}টি এলোমেলো প্রশ্ন` : `${picked.length} random questions`,
      locale: input.locale,
      mode: "practice",
      status: "open",
      custom: true,
      levelId: input.levelId,
      subjectId: input.subjectIds.length === 1 ? input.subjectIds[0] : null,
      durationMinutes: paperMinutes({ asked: quick.length, written: long.length, secondsPerQuestion: input.secondsPerQuestion, totalMinutes: input.totalMinutes }),
      shuffleQuestions: false,
      shuffleOptions: input.shuffleOptions,
      maxAttempts: 1,
      createdBy: userId,
    })
    .returning();
  await db.insert(examQuestions).values(picked.map((q, sort) => ({ examId: exam.id, questionId: q.id, sort })));
  await recordUse(userId, "exam.custom");
  return startAttempt(exam.id, userId);
}
