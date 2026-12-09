import "server-only";

import { and, asc, eq, inArray, isNull, lte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { questionOptions, questions, reviewCards, reviewLog, subjects } from "@/lib/db/schema";
import { CUSTOM_TYPES, liveIds } from "@/lib/exam/custom";
import { checkPractice, type PracticeCheck, type PracticeQuestion } from "@/lib/exam/practice";
import type { AnswerResponse } from "@/lib/db/schema";

import { dailyIndex, dhakaDay, MAX_BOX, nextBox, nextDue, streak } from "./srs";

/*
 * Revision (Step 12). Cards come from wrong answers in finished attempts and from saved questions;
 * only questions that can be practised (objective, active, not in a live exam) are used, and the
 * browser never gets an answer before it answers.
 */

const types = sql.join(
  CUSTOM_TYPES.map((t) => sql`${t}`),
  sql`, `,
);

/** Add cards for new wrong answers and saved questions. Cheap: one insert … select, no duplicates. */
export async function syncCards(userId: string): Promise<void> {
  await db.execute(sql`
    insert into review_cards (user_id, question_id, source)
    select ${userId}, x.question_id, min(x.source) from (
      select aa.question_id, 'wrong' as source
      from attempt_answers aa join exam_attempts a on a.id = aa.attempt_id
      where a.user_id = ${userId} and a.submitted_at is not null and aa.score is not null and aa.score < aa.max_score
      union all
      select question_id, 'saved' from question_bookmarks where user_id = ${userId}
    ) x
    join questions q on q.id = x.question_id
    where q.status = 'active' and q.parent_id is null and q.type in (${types}) and q.id not in ${liveIds}
    group by x.question_id
    on conflict do nothing`);
}

export type ReviewStats = { due: number; total: number; mastered: number; today: number; streak: number; nextDue: string | null; boxes: number[] };

export async function reviewStats(userId: string): Promise<ReviewStats> {
  const now = new Date();
  const [cards, days] = await Promise.all([
    db
      .select({ box: reviewCards.box, n: sql<number>`count(*)::int`, due: sql<number>`count(*) filter (where ${reviewCards.dueAt} <= ${now})::int`, next: sql<string | null>`min(${reviewCards.dueAt}) filter (where ${reviewCards.dueAt} > ${now})` })
      .from(reviewCards)
      .where(eq(reviewCards.userId, userId))
      .groupBy(reviewCards.box),
    db.execute<{ day: string; n: number }>(sql`
      select to_char(at + interval '6 hours', 'YYYY-MM-DD') as day, count(*)::int as n
      from review_log where user_id = ${userId} and at > now() - interval '400 days'
      group by 1`),
  ]);
  const boxes = Array.from({ length: MAX_BOX }, (_, i) => cards.find((c) => c.box === i + 1)?.n ?? 0);
  const today = dhakaDay(Date.now());
  const nexts = cards.map((c) => c.next).filter((x): x is string => !!x).sort();
  return {
    due: cards.reduce((s, c) => s + c.due, 0),
    total: cards.reduce((s, c) => s + c.n, 0),
    mastered: boxes[MAX_BOX - 1],
    today: [...days].find((d) => d.day === today)?.n ?? 0,
    streak: streak([...days].map((d) => d.day)),
    nextDue: nexts[0] ? new Date(nexts[0]).toISOString() : null,
    boxes,
  };
}

/** Questions (without answers) for a set of ids, in that order. */
async function asPractice(ids: string[]): Promise<PracticeQuestion[]> {
  if (!ids.length) return [];
  const [qs, opts] = await Promise.all([
    db.select({ id: questions.id, type: questions.type, stem: questions.stem, marks: questions.marks }).from(questions).where(inArray(questions.id, ids)),
    db.select({ id: questionOptions.id, questionId: questionOptions.questionId, text: questionOptions.text }).from(questionOptions).where(inArray(questionOptions.questionId, ids)).orderBy(asc(questionOptions.sort)),
  ]);
  const byId = new Map(qs.map((q) => [q.id, q]));
  return ids
    .map((id) => byId.get(id))
    .filter((q) => !!q)
    .map((q) => ({ id: q.id, type: q.type, stem: q.stem, marks: Number(q.marks), options: opts.filter((o) => o.questionId === q.id).map((o) => ({ id: o.id, text: o.text })) }));
}

/** The next due cards, oldest due first (box 1 before higher boxes). */
export async function dueQuestions(userId: string, limit = 10): Promise<PracticeQuestion[]> {
  const rows = await db
    .select({ id: reviewCards.questionId })
    .from(reviewCards)
    .innerJoin(questions, eq(questions.id, reviewCards.questionId))
    .where(and(eq(reviewCards.userId, userId), lte(reviewCards.dueAt, new Date()), eq(questions.status, "active"), isNull(questions.parentId), sql`${questions.id} not in ${liveIds}`))
    .orderBy(asc(reviewCards.box), asc(reviewCards.dueAt))
    .limit(limit);
  return asPractice(rows.map((r) => r.id));
}

export type ReviewResult = PracticeCheck & { box: number; dueAt: string };

/** Check one revision answer and move the card. Null when the question is not a card any more. */
export async function answerReview(userId: string, questionId: string, response: AnswerResponse | null): Promise<ReviewResult | null> {
  const [card] = await db.select().from(reviewCards).where(and(eq(reviewCards.userId, userId), eq(reviewCards.questionId, questionId)));
  if (!card) return null;
  const check = await checkPractice(questionId, response);
  if (!check) return null;
  const box = nextBox(card.box, check.correct);
  const dueAt = nextDue(box, check.correct);
  await Promise.all([
    db
      .update(reviewCards)
      .set({ box, dueAt, reps: card.reps + 1, lapses: card.lapses + (check.correct ? 0 : 1), lastCorrect: check.correct, updatedAt: new Date() })
      .where(and(eq(reviewCards.userId, userId), eq(reviewCards.questionId, questionId))),
    db.insert(reviewLog).values({ userId, questionId, correct: check.correct, boxAfter: box }),
  ]);
  return { ...check, box, dueAt: dueAt.toISOString() };
}

/** Put a question into revision by hand (e.g. "add to revision" after practice). */
export async function addCard(userId: string, questionId: string) {
  await db.insert(reviewCards).values({ userId, questionId, source: "saved" }).onConflictDoNothing();
}

/** Today's question: one practisable single-answer MCQ, the same for everyone all day. */
export async function questionOfTheDay(): Promise<(PracticeQuestion & { subject: { bn: string; en: string } | null }) | null> {
  const pool = await db
    .select({ id: questions.id })
    .from(questions)
    .where(and(eq(questions.status, "active"), eq(questions.type, "mcq_single"), isNull(questions.parentId), sql`${questions.id} not in ${liveIds}`))
    .orderBy(asc(questions.createdAt), asc(questions.id));
  const i = dailyIndex(pool.length);
  if (i < 0) return null;
  const [q] = await asPractice([pool[i].id]);
  if (!q) return null;
  const [s] = await db
    .select({ bn: subjects.nameBn, en: subjects.nameEn })
    .from(questions)
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(eq(questions.id, q.id));
  return { ...q, subject: s ?? null };
}
