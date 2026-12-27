import "server-only";

import { and, asc, count, desc, eq, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { practiceSets, questionBookmarks, questionFolders, questions, reviewCards } from "@/lib/db/schema";
import { MAX_BOX } from "@/lib/study/srs";

import { BACK_MAX, FRONT_MAX } from "@/lib/study/own-cards";

import { liveIds } from "./custom";
import { CUSTOM_TYPES, PracticeSetup } from "./custom-input";

/*
 * What a member keeps for practice: saved questions with their notes and collections, and named
 * choices of "own practice". What is taken off goes to the Trash for 30 days.
 */

const mineOf = (userId: string) => and(eq(questionBookmarks.userId, userId), isNull(questionBookmarks.trashedAt));

export type SavedQuestion = {
  id: string;
  type: string;
  language: string | null;
  stem: string;
  /** The passage or stem of the question this is a part of. */
  parent: string | null;
  explanation: string | null;
  created_at: string;
  options: { text: string; correct: boolean }[] | null;
  accepted: string[] | null;
  numeric: number | null;
  model: string | null;
  note: string | null;
  folder_id: string | null;
  difficulty: string;
  subject_id: string | null;
  subject_bn: string | null;
  subject_en: string | null;
  level_bn: string | null;
  level_en: string | null;
  chapter_id: string | null;
  chapter_bn: string | null;
  chapter_en: string | null;
  wrong: boolean;
  /** Answered again (exam or revision) after it was saved. */
  again: boolean;
  mastered: boolean;
};

/** Saved questions with their answer (the member has already seen it in a result), labels, note and how well they are known. */
export async function savedQuestions(userId: string): Promise<SavedQuestion[]> {
  const rows = await db.execute<SavedQuestion>(sql`
    select q.id, q.type::text as type, q.language, q.stem, p.stem as parent, q.explanation, b.created_at::text, b.note, b.folder_id, q.difficulty::text as difficulty,
      s.id as subject_id, s.name_bn as subject_bn, s.name_en as subject_en, l.name_bn as level_bn, l.name_en as level_en, c.id as chapter_id, c.name_bn as chapter_bn, c.name_en as chapter_en,
      (select json_agg(json_build_object('text', o.text, 'correct', o.is_correct) order by o.sort) from question_options o where o.question_id = q.id) as options,
      k.accepted, k.numeric_value as numeric,
      (select r.model_answer from rubrics r where r.question_id = q.id order by r.version desc limit 1) as model,
      coalesce(h.wrong, false) as wrong, coalesce(h.last > b.created_at, false) or coalesce(rc.reps, 0) > 0 as again, coalesce(rc.box = ${MAX_BOX}, false) as mastered
    from question_bookmarks b
    join questions q on q.id = b.question_id
    left join questions p on p.id = q.parent_id
    left join subjects s on s.id = coalesce(q.subject_id, p.subject_id)
    left join levels l on l.id = coalesce(q.level_id, p.level_id)
    left join chapters c on c.id = coalesce(q.chapter_id, p.chapter_id)
    left join answer_keys k on k.question_id = q.id
    left join review_cards rc on rc.user_id = b.user_id and rc.question_id = b.question_id
    left join (select aa.question_id, bool_or(aa.status = 'graded' and coalesce(aa.score, 0) < aa.max_score) as wrong, max(ea.submitted_at) as last
      from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id where ea.user_id = ${userId} group by 1) h on h.question_id = q.id
    where b.user_id = ${userId} and b.trashed_at is null
    order by b.created_at desc limit 500`);
  return [...rows];
}

export async function saveQuestion(userId: string, questionId: string) {
  // One saved again comes back from the Trash with its note.
  await db.insert(questionBookmarks).values({ userId, questionId }).onConflictDoUpdate({ target: [questionBookmarks.userId, questionBookmarks.questionId], set: { trashedAt: null, createdAt: new Date() } });
}

export async function isSaved(userId: string, questionId: string): Promise<boolean> {
  return (await db.select({ q: questionBookmarks.questionId }).from(questionBookmarks).where(and(mineOf(userId), eq(questionBookmarks.questionId, questionId)))).length > 0;
}

export async function trashSaved(userId: string, ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  return (await db.update(questionBookmarks).set({ trashedAt: new Date() }).where(and(mineOf(userId), inArray(questionBookmarks.questionId, ids))).returning({ q: questionBookmarks.questionId })).length;
}

export async function noteOn(userId: string, questionId: string, note: string | null) {
  await db.update(questionBookmarks).set({ note }).where(and(mineOf(userId), eq(questionBookmarks.questionId, questionId)));
}

/* ------------------------------------------------------------------ collections */

export const MAX_FOLDERS = 50;
export type Folder = { id: string; name: string };

export async function folders(userId: string): Promise<Folder[]> {
  return db.select({ id: questionFolders.id, name: questionFolders.name }).from(questionFolders).where(eq(questionFolders.userId, userId)).orderBy(asc(questionFolders.createdAt)).limit(MAX_FOLDERS);
}

export async function addFolder(userId: string, name: string): Promise<Folder | null> {
  const [{ n }] = await db.select({ n: count() }).from(questionFolders).where(eq(questionFolders.userId, userId));
  if (n >= MAX_FOLDERS) return null;
  const [f] = await db.insert(questionFolders).values({ userId, name }).returning({ id: questionFolders.id, name: questionFolders.name });
  return f;
}

export async function renameFolder(userId: string, id: string, name: string): Promise<boolean> {
  return (await db.update(questionFolders).set({ name }).where(and(eq(questionFolders.id, id), eq(questionFolders.userId, userId))).returning({ id: questionFolders.id })).length > 0;
}

/** Its questions stay saved, in no collection. */
export async function deleteFolder(userId: string, id: string): Promise<boolean> {
  return (await db.delete(questionFolders).where(and(eq(questionFolders.id, id), eq(questionFolders.userId, userId))).returning({ id: questionFolders.id })).length > 0;
}

export async function putInFolder(userId: string, ids: string[], folderId: string | null): Promise<boolean> {
  if (folderId && !(await db.select({ id: questionFolders.id }).from(questionFolders).where(and(eq(questionFolders.id, folderId), eq(questionFolders.userId, userId)))).length) return false;
  if (ids.length) await db.update(questionBookmarks).set({ folderId }).where(and(mineOf(userId), inArray(questionBookmarks.questionId, ids)));
  return true;
}

/* ------------------------------------------------------------------ revision */

const practisable = (ids: string[]) => and(inArray(questions.id, ids), eq(questions.status, "active"), isNull(questions.parentId), inArray(questions.type, [...CUSTOM_TYPES]), sql`${questions.id} not in ${liveIds}`);

/** Question and answer of these, for the member's own cards (what revision can't ask as it is). */
export async function asCards(ids: string[]): Promise<{ front: string; back: string }[]> {
  if (!ids.length) return [];
  const rows = await db.execute<{ stem: string; parent: string | null; options: string | null; accepted: string[] | null; numeric: number | null; model: string | null; explanation: string | null }>(sql`
    select q.stem, p.stem as parent, q.explanation, k.accepted, k.numeric_value as numeric,
      (select string_agg(o.text, ', ' order by o.sort) from question_options o where o.question_id = q.id and o.is_correct) as options,
      (select r.model_answer from rubrics r where r.question_id = q.id order by r.version desc limit 1) as model
    from questions q left join questions p on p.id = q.parent_id left join answer_keys k on k.question_id = q.id
    where q.id in (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})`);
  return [...rows].flatMap((q) => {
    const back = (q.options || q.accepted?.[0] || (q.numeric === null ? null : String(q.numeric)) || q.model || q.explanation || "").slice(0, BACK_MAX);
    return back ? [{ front: [q.parent, q.stem].filter(Boolean).join("\n\n").slice(0, FRONT_MAX), back }] : [];
  });
}

/** Missed while learning: cards for the ones own practice can ask. */
export async function addMissed(userId: string, ids: string[]): Promise<string[]> {
  const rows = await db.select({ id: questions.id }).from(questions).where(practisable(ids));
  if (rows.length) await db.insert(reviewCards).values(rows.map((r) => ({ userId, questionId: r.id, source: "wrong" }))).onConflictDoUpdate({ target: [reviewCards.userId, reviewCards.questionId], set: { dueAt: new Date(), box: 1 } });
  return rows.map((r) => r.id);
}

/** Which of these the revision can ask (rule-graded, standing alone, not held back by a live exam) and has now due. */
export async function reviseNow(userId: string, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const rows = await db
    .select({ id: questions.id })
    .from(questions)
    .innerJoin(questionBookmarks, and(eq(questionBookmarks.questionId, questions.id), mineOf(userId)))
    .where(practisable(ids));
  if (rows.length)
    await db
      .insert(reviewCards)
      .values(rows.map((r) => ({ userId, questionId: r.id, source: "saved" })))
      .onConflictDoUpdate({ target: [reviewCards.userId, reviewCards.questionId], set: { dueAt: new Date(), box: sql`least(${reviewCards.box}, 3)` } });
  return rows.map((r) => r.id);
}

/* ------------------------------------------------------------------ Trash */

export const trashedQuestions = (userId: string) =>
  db
    .select({ id: questionBookmarks.questionId, stem: questions.stem, note: questionBookmarks.note, at: questionBookmarks.trashedAt })
    .from(questionBookmarks)
    .innerJoin(questions, eq(questions.id, questionBookmarks.questionId))
    .where(and(eq(questionBookmarks.userId, userId), isNotNull(questionBookmarks.trashedAt)))
    .orderBy(desc(questionBookmarks.trashedAt))
    .limit(200);
const binned = (userId: string, id: string) => and(eq(questionBookmarks.userId, userId), eq(questionBookmarks.questionId, id), isNotNull(questionBookmarks.trashedAt));
export const restoreQuestion = async (userId: string, id: string) => (await db.update(questionBookmarks).set({ trashedAt: null }).where(binned(userId, id)).returning({ q: questionBookmarks.questionId })).length > 0;
export const eraseQuestion = async (userId: string, id: string) => (await db.delete(questionBookmarks).where(binned(userId, id)).returning({ q: questionBookmarks.questionId })).length > 0;
export const eraseOldQuestions = async (before: Date) => (await db.delete(questionBookmarks).where(lt(questionBookmarks.trashedAt, before)).returning({ q: questionBookmarks.questionId })).length;

/* ------------------------------------------------------------------ named choices of own practice */

export const MAX_SETS = 30;
export type PracticeSet = { id: string; name: string | null; setup: PracticeSetup };

const liveSets = (userId: string) => and(eq(practiceSets.userId, userId), isNull(practiceSets.trashedAt));

/** The last practice first (no name), then the named ones, last used first. */
export async function practiceSetsOf(userId: string): Promise<PracticeSet[]> {
  const rows = await db.select({ id: practiceSets.id, name: practiceSets.name, setup: practiceSets.setup }).from(practiceSets).where(liveSets(userId)).orderBy(sql`${practiceSets.name} is not null`, desc(practiceSets.usedAt)).limit(MAX_SETS + 1);
  // One kept by an older version of the page may lack a field: the defaults fill it, a broken one is left out.
  return rows.flatMap((r) => {
    const p = PracticeSetup.safeParse(r.setup);
    return p.success ? [{ id: r.id, name: r.name, setup: p.data }] : [];
  });
}

/** What they just started, for "the last one again". Best-effort. */
export async function rememberPractice(userId: string, setup: PracticeSetup) {
  await db
    .insert(practiceSets)
    .values({ userId, name: null, setup })
    .onConflictDoUpdate({ target: practiceSets.userId, targetWhere: isNull(practiceSets.name), set: { setup, usedAt: new Date(), trashedAt: null } })
    .catch((err) => console.warn("[practice] last", err instanceof Error ? err.message : err));
}

export async function keepSet(userId: string, name: string, setup: PracticeSetup): Promise<PracticeSet | null> {
  const [{ n }] = await db.select({ n: count() }).from(practiceSets).where(and(liveSets(userId), isNotNull(practiceSets.name)));
  if (n >= MAX_SETS) return null;
  const [r] = await db.insert(practiceSets).values({ userId, name, setup }).returning({ id: practiceSets.id });
  return { id: r.id, name, setup };
}

export async function touchSet(userId: string, id: string) {
  await db.update(practiceSets).set({ usedAt: new Date() }).where(and(liveSets(userId), eq(practiceSets.id, id)));
}

export async function trashSet(userId: string, id: string): Promise<boolean> {
  return (await db.update(practiceSets).set({ trashedAt: new Date() }).where(and(liveSets(userId), eq(practiceSets.id, id), isNotNull(practiceSets.name))).returning({ id: practiceSets.id })).length > 0;
}

export const trashedSets = (userId: string) => db.select({ id: practiceSets.id, name: practiceSets.name, at: practiceSets.trashedAt }).from(practiceSets).where(and(eq(practiceSets.userId, userId), isNotNull(practiceSets.trashedAt))).limit(100);
const binnedSet = (userId: string, id: string) => and(eq(practiceSets.userId, userId), eq(practiceSets.id, id), isNotNull(practiceSets.trashedAt));
export const restoreSet = async (userId: string, id: string) => (await db.update(practiceSets).set({ trashedAt: null }).where(binnedSet(userId, id)).returning({ id: practiceSets.id })).length > 0;
export const eraseSet = async (userId: string, id: string) => (await db.delete(practiceSets).where(binnedSet(userId, id)).returning({ id: practiceSets.id })).length > 0;
export const eraseOldSets = async (before: Date) => (await db.delete(practiceSets).where(lt(practiceSets.trashedAt, before)).returning({ id: practiceSets.id })).length;
