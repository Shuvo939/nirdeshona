import "server-only";

import { and, desc, eq, gte, inArray, isNotNull, lt, ne, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { nudgeDisha } from "@/lib/registry/nudge";
import { released } from "@/lib/exam/released";
import { eraseOldQuestions, eraseOldSets, eraseQuestion, eraseSet, restoreQuestion, restoreSet, trashedQuestions, trashedSets } from "@/lib/exam/saved";
import { eraseChat, eraseOldChats, restoreChat, trashedChats } from "@/lib/help/chats";
import { eraseOldQuoteSets, eraseQuoteSet, restoreQuoteSet, trashedQuoteSets } from "@/lib/quotes/collections";
import { eraseOldPlans, erasePlan, restorePlan, trashedPlans } from "@/lib/study/planner";
import { eraseCard, eraseOldCards, restoreCard, trashedCards } from "@/lib/study/own-cards";
import { eraseOldRuns, eraseRun, restoreRun, trashedRuns } from "@/lib/study/runs";
import {
  courseLessons,
  courseReviewVotes,
  courseReviews,
  courses,
  examAttempts,
  exams,
  forumAnswers,
  forumGroups,
  forumThreads,
  forumVotes,
  lessonNotes,
  notifications,
} from "@/lib/db/schema";

/*
 * The rest of a member's own Trash: what they delete themselves — group posts and questions,
 * answers, notifications, lesson notes, course reviews, study tool results, own revision cards, routine sessions and tasks, saved questions, practice sets, conversations with Disha, and exam results — waits here 30 days.
 *
 * An exam result is never erased (rankings, exam statistics and points rest on it): "delete
 * forever" and the 30 days only take it out of the Trash, and it stays hidden from their list.
 */

export const MEMBER_KINDS = ["thread", "answer", "notification", "note", "review", "result", "toolRun", "card", "plan", "question", "practiceSet", "chat", "quoteSet"] as const;
export type MemberKind = (typeof MEMBER_KINDS)[number];

const DAY = 86_400_000;
/** A result "deleted forever" keeps this hidden-at, older than any Trash window. */
const GONE = new Date("2000-01-01T00:00:00Z");

export type MemberTrashRow = { kind: MemberKind; id: string; title: string; detail: string | null; trashedAt: Date; sub: string | null };

export async function memberTrash(userId: string, now = Date.now()): Promise<MemberTrashRow[]> {
  const since = new Date(now - 30 * DAY);
  const [threads, answers, notes, notifs, reviews, results, runs, cards, plans, saved, sets, chats, quoteSets] = await Promise.all([
    db
      .select({ id: forumThreads.id, kind: forumThreads.kind, title: forumThreads.title, body: forumThreads.body, at: forumThreads.deletedAt, group: forumGroups.nameBn })
      .from(forumThreads)
      .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
      .where(and(eq(forumThreads.authorId, userId), eq(forumThreads.status, "deleted"), isNotNull(forumThreads.deletedAt)))
      .orderBy(desc(forumThreads.deletedAt))
      .limit(200),
    db
      .select({ id: forumAnswers.id, body: forumAnswers.body, at: forumAnswers.deletedAt, on: forumThreads.title })
      .from(forumAnswers)
      .innerJoin(forumThreads, eq(forumThreads.id, forumAnswers.threadId))
      .where(and(eq(forumAnswers.authorId, userId), eq(forumAnswers.status, "deleted"), isNotNull(forumAnswers.deletedAt)))
      .orderBy(desc(forumAnswers.deletedAt))
      .limit(200),
    db
      .select({ id: lessonNotes.id, body: lessonNotes.body, at: lessonNotes.deletedAt, on: sql<string>`coalesce(${courseLessons.title}, ${courses.title})` })
      .from(lessonNotes)
      .leftJoin(courseLessons, eq(courseLessons.id, lessonNotes.lessonId))
      .leftJoin(courses, eq(courses.id, lessonNotes.courseId))
      .where(and(eq(lessonNotes.userId, userId), isNotNull(lessonNotes.deletedAt)))
      .orderBy(desc(lessonNotes.deletedAt))
      .limit(200),
    db
      .select({ id: notifications.id, title: notifications.title, body: notifications.body, at: notifications.deletedAt })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNotNull(notifications.deletedAt)))
      .orderBy(desc(notifications.deletedAt))
      .limit(200),
    db
      .select({ id: courseReviews.courseId, rating: courseReviews.rating, body: courseReviews.body, at: courseReviews.deletedAt, on: courses.title })
      .from(courseReviews)
      .innerJoin(courses, eq(courses.id, courseReviews.courseId))
      .where(and(eq(courseReviews.userId, userId), isNotNull(courseReviews.deletedAt)))
      .limit(200),
    db
      .select({ id: examAttempts.id, title: exams.title, at: examAttempts.hiddenAt, score: examAttempts.totalScore, total: examAttempts.maxScore, shown: sql<boolean>`${examAttempts.status} = 'graded' and ${released(examAttempts.examId)}` })
      .from(examAttempts)
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .where(and(eq(examAttempts.userId, userId), gte(examAttempts.hiddenAt, since)))
      .orderBy(desc(examAttempts.hiddenAt))
      .limit(200),
    trashedRuns(userId),
    trashedCards(userId),
    trashedPlans(userId),
    trashedQuestions(userId),
    trashedSets(userId),
    trashedChats(userId),
    trashedQuoteSets(userId),
  ]);
  const cut = (s: string | null | undefined, n = 200) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  return [
    ...threads.map((t) => ({ kind: "thread" as const, id: t.id, title: cut(t.title) || cut(t.body), detail: t.group, trashedAt: t.at!, sub: t.kind })),
    ...answers.map((a) => ({ kind: "answer" as const, id: a.id, title: cut(a.body), detail: a.on, trashedAt: a.at!, sub: null })),
    ...notes.map((n) => ({ kind: "note" as const, id: n.id, title: cut(n.body), detail: n.on, trashedAt: n.at!, sub: null })),
    ...notifs.map((n) => ({ kind: "notification" as const, id: n.id, title: cut(n.title), detail: n.body ? cut(n.body, 120) : null, trashedAt: n.at!, sub: null })),
    ...reviews.map((r) => ({ kind: "review" as const, id: r.id, title: `${"★".repeat(r.rating)}${r.body ? " " + cut(r.body, 180) : ""}`, detail: r.on, trashedAt: r.at!, sub: null })),
    ...cards.map((c) => ({ kind: "card" as const, id: c.id, title: cut(c.front), detail: cut(c.back, 120), trashedAt: c.at!, sub: null })),
    ...saved.map((q) => ({ kind: "question" as const, id: q.id, title: cut(q.stem), detail: q.note ? cut(q.note, 120) : null, trashedAt: q.at!, sub: null })),
    ...sets.map((x) => ({ kind: "practiceSet" as const, id: x.id, title: cut(x.name), detail: null, trashedAt: x.at!, sub: null })),
    ...chats.map((x) => ({ kind: "chat" as const, id: x.id, title: cut(x.title), detail: null, trashedAt: x.at!, sub: null })),
    ...quoteSets.map((x) => ({ kind: "quoteSet" as const, id: x.id, title: cut(x.name), detail: null, trashedAt: x.at!, sub: null })),
    ...plans.map((p) => ({ kind: "plan" as const, id: p.id, title: cut(p.title), detail: p.note ? cut(p.note, 120) : null, trashedAt: p.at!, sub: null })),
    ...runs.map((r) => ({ kind: "toolRun" as const, id: r.id, title: r.title, detail: r.score !== null && r.max ? `${r.score} / ${r.max}` : null, trashedAt: r.at!, sub: r.tool })),
    ...results.map((r) => ({
      kind: "result" as const,
      id: r.id,
      title: r.title,
      detail: r.shown && r.total ? `${Number(r.score)} / ${Number(r.total)}` : null,
      trashedAt: r.at!,
      sub: null,
    })),
  ];
}

/** Put the member's own deleted item back. */
export async function restoreMember(userId: string, kind: MemberKind, id: string): Promise<boolean> {
  switch (kind) {
    case "thread": {
      const [t] = await db
        .update(forumThreads)
        .set({ status: sql`coalesce(${forumThreads.trashedFrom}, 'open')`, deletedAt: null, trashedFrom: null })
        .where(and(eq(forumThreads.id, id), eq(forumThreads.authorId, userId), eq(forumThreads.status, "deleted")))
        .returning({ groupId: forumThreads.groupId });
      if (t?.groupId) await db.update(forumGroups).set({ postCount: sql`${forumGroups.postCount} + 1` }).where(eq(forumGroups.id, t.groupId));
      if (t) nudgeDisha();
      return !!t;
    }
    case "answer": {
      const [a] = await db
        .update(forumAnswers)
        .set({ status: "visible", deletedAt: null })
        .where(and(eq(forumAnswers.id, id), eq(forumAnswers.authorId, userId), eq(forumAnswers.status, "deleted")))
        .returning({ threadId: forumAnswers.threadId });
      if (a) await db.update(forumThreads).set({ answerCount: sql`${forumThreads.answerCount} + 1` }).where(eq(forumThreads.id, a.threadId));
      return !!a;
    }
    case "note":
      return (await db.update(lessonNotes).set({ deletedAt: null }).where(and(eq(lessonNotes.id, id), eq(lessonNotes.userId, userId), isNotNull(lessonNotes.deletedAt))).returning({ id: lessonNotes.id })).length > 0;
    case "notification":
      return (await db.update(notifications).set({ deletedAt: null }).where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNotNull(notifications.deletedAt))).returning({ id: notifications.id })).length > 0;
    case "review":
      return (
        (await db.update(courseReviews).set({ deletedAt: null }).where(and(eq(courseReviews.courseId, id), eq(courseReviews.userId, userId), isNotNull(courseReviews.deletedAt))).returning({ id: courseReviews.courseId }))
          .length > 0
      );
    case "toolRun":
      return restoreRun(userId, id);
    case "card":
      return restoreCard(userId, id);
    case "plan":
      return restorePlan(userId, id);
    case "question":
      return restoreQuestion(userId, id);
    case "practiceSet":
      return restoreSet(userId, id);
    case "chat":
      return restoreChat(userId, id);
    case "quoteSet":
      return restoreQuoteSet(userId, id);
    case "result":
      return (await db.update(examAttempts).set({ hiddenAt: null }).where(and(eq(examAttempts.id, id), eq(examAttempts.userId, userId), isNotNull(examAttempts.hiddenAt))).returning({ id: examAttempts.id })).length > 0;
  }
}

async function eraseThreads(ids: string[]) {
  if (!ids.length) return 0;
  const answers = await db.select({ id: forumAnswers.id }).from(forumAnswers).where(inArray(forumAnswers.threadId, ids));
  await db.delete(forumVotes).where(or(and(eq(forumVotes.targetType, "thread"), inArray(forumVotes.targetId, ids)), answers.length ? and(eq(forumVotes.targetType, "answer"), inArray(forumVotes.targetId, answers.map((a) => a.id))) : undefined));
  return (await db.delete(forumThreads).where(inArray(forumThreads.id, ids)).returning({ id: forumThreads.id })).length;
}

async function eraseAnswers(ids: string[]) {
  if (!ids.length) return 0;
  await db.delete(forumVotes).where(and(eq(forumVotes.targetType, "answer"), inArray(forumVotes.targetId, ids)));
  return (await db.delete(forumAnswers).where(inArray(forumAnswers.id, ids)).returning({ id: forumAnswers.id })).length;
}

/** Erase the member's own deleted item for good (a result only leaves the Trash). */
export async function purgeMember(userId: string, kind: MemberKind, id: string): Promise<boolean> {
  switch (kind) {
    case "thread": {
      const [t] = await db.select({ id: forumThreads.id }).from(forumThreads).where(and(eq(forumThreads.id, id), eq(forumThreads.authorId, userId), eq(forumThreads.status, "deleted")));
      return !!t && (await eraseThreads([t.id])) > 0;
    }
    case "answer": {
      const [a] = await db.select({ id: forumAnswers.id }).from(forumAnswers).where(and(eq(forumAnswers.id, id), eq(forumAnswers.authorId, userId), eq(forumAnswers.status, "deleted")));
      return !!a && (await eraseAnswers([a.id])) > 0;
    }
    case "note":
      return (await db.delete(lessonNotes).where(and(eq(lessonNotes.id, id), eq(lessonNotes.userId, userId), isNotNull(lessonNotes.deletedAt))).returning({ id: lessonNotes.id })).length > 0;
    case "notification":
      return (await db.delete(notifications).where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNotNull(notifications.deletedAt))).returning({ id: notifications.id })).length > 0;
    case "review": {
      const gone = await db.delete(courseReviews).where(and(eq(courseReviews.courseId, id), eq(courseReviews.userId, userId), isNotNull(courseReviews.deletedAt))).returning({ c: courseReviews.courseId });
      if (gone.length) await db.delete(courseReviewVotes).where(and(eq(courseReviewVotes.reviewerId, userId), eq(courseReviewVotes.courseId, id)));
      return gone.length > 0;
    }
    case "toolRun":
      return eraseRun(userId, id);
    case "card":
      return eraseCard(userId, id);
    case "plan":
      return erasePlan(userId, id);
    case "question":
      return eraseQuestion(userId, id);
    case "practiceSet":
      return eraseSet(userId, id);
    case "chat":
      return eraseChat(userId, id);
    case "quoteSet":
      return eraseQuoteSet(userId, id);
    case "result":
      return (
        (await db.update(examAttempts).set({ hiddenAt: GONE }).where(and(eq(examAttempts.id, id), eq(examAttempts.userId, userId), isNotNull(examAttempts.hiddenAt), ne(examAttempts.hiddenAt, GONE))).returning({ id: examAttempts.id }))
          .length > 0
      );
  }
}

/** Erase member items deleted more than 30 days ago (results just age out of the Trash). */
export async function purgeExpiredMemberTrash(now = Date.now()) {
  const before = new Date(now - 30 * DAY);
  const threads = await db.select({ id: forumThreads.id }).from(forumThreads).where(and(eq(forumThreads.status, "deleted"), lt(forumThreads.deletedAt, before))).limit(200);
  const answers = await db.select({ id: forumAnswers.id }).from(forumAnswers).where(and(eq(forumAnswers.status, "deleted"), lt(forumAnswers.deletedAt, before))).limit(500);
  const t = await eraseThreads(threads.map((x) => x.id));
  const a = await eraseAnswers(answers.map((x) => x.id));
  const n = await db.delete(notifications).where(lt(notifications.deletedAt, before)).returning({ id: notifications.id });
  const no = await db.delete(lessonNotes).where(lt(lessonNotes.deletedAt, before)).returning({ id: lessonNotes.id });
  const r = await db.delete(courseReviews).where(lt(courseReviews.deletedAt, before)).returning({ u: courseReviews.userId, c: courseReviews.courseId });
  for (const x of r) await db.delete(courseReviewVotes).where(and(eq(courseReviewVotes.reviewerId, x.u), eq(courseReviewVotes.courseId, x.c)));
  const runs = await eraseOldRuns(before);
  const cards = await eraseOldCards(before);
  const plans = await eraseOldPlans(before);
  const saved = (await eraseOldQuestions(before)) + (await eraseOldSets(before));
  const chats = await eraseOldChats(before);
  const quoteSets = await eraseOldQuoteSets(before);
  return { quoteSets, chats, toolRuns: runs, cards, plans, saved, threads: t, answers: a, notifications: n.length, notes: no.length, reviews: r.length };
}

