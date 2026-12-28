import "server-only";

import { and, asc, count, desc, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";

import { postComments } from "@/lib/counters/post-stats";
import { db } from "@/lib/db";
import {
  articles,
  categories,
  commentReactions,
  reports,
  commentTranslations,
  comments,
  courseLessons,
  courses,
  enrollments,
  forumGroups,
  forumThreads,
  quotes,
  sections,
  users,
} from "@/lib/db/schema";
import { builtinHome } from "@/lib/courses/builtin-home";
import type { Locale } from "@/lib/i18n/config";
import { clearShared, shared } from "@/lib/shared-cache";

import { notify } from "./notify";
import { hasBadWords } from "./moderation";
import { REACTIONS, topReactions, type Reaction } from "./reaction-kinds";
import { articleFamily } from "./reactions";
import { dropTranslations } from "./translate";
import { syncThreadComments } from "@/lib/forum";
import { setting } from "@/lib/settings";

export const CommentBody = z.string().trim().min(2, "মন্তব্য অন্তত ২ অক্ষরের হতে হবে").max(2000, "মন্তব্য ২০০০ অক্ষরের মধ্যে রাখুন");

/** `course`: every question of a course in one list: its own and those of all its lessons. */
export type Target = { kind: "article" | "lesson" | "thread" | "course" | "quote"; id: string };

export type CommentItem = {
  id: string;
  parentId: string | null;
  body: string;
  status: "visible" | "hidden" | "deleted";
  locale: string;
  createdAt: string;
  editedAt: string | null;
  author: { id: string; name: string; image: string | null; role: string; username: string | null };
  mention: { id: string; name: string; username: string | null } | null;
  reactions: { total: number; top: Reaction[]; mine: Reaction | null };
  /** Stored translation into the reader's language, when the comment is in the other one. */
  translation: string | null;
  /** In a course's list: the lesson this was asked on (null = about the whole course). */
  lesson?: { id: string; key: string | null; title: string } | null;
};

const RATE_WINDOW = 10 * 60_000;
/** Slow mode: one comment per reader every 20 seconds. */
export const SLOW_MS = 20_000;

/** Which rows belong to a thread (an article thread spans its Bangla and English versions). */
async function threadWhere(target: Target) {
  if (target.kind === "course") {
    const lessons = db.select({ id: courseLessons.id }).from(courseLessons).where(eq(courseLessons.courseId, target.id));
    return { write: { courseId: target.id }, where: or(eq(comments.courseId, target.id), inArray(comments.lessonId, lessons))! };
  }
  if (target.kind === "lesson") return { write: { lessonId: target.id }, where: eq(comments.lessonId, target.id) };
  if (target.kind === "quote") return { write: { quoteId: target.id }, where: eq(comments.quoteId, target.id) };
  if (target.kind === "thread") return { write: { threadId: target.id }, where: eq(comments.threadId, target.id) };
  const fam = await articleFamily(target.id);
  return { write: { articleId: fam.threadId }, where: inArray(comments.articleId, fam.ids) };
}

/**
 * A thread as a flat list in posting order (replies point at their top comment). A removed top
 * comment stays as an empty placeholder while it still has visible replies; removed replies go.
 */
export async function listThread(target: Target, viewerId: string | null, locale: Locale, only?: string): Promise<CommentItem[]> {
  const { where } = await threadWhere(target);
  const whole = target.kind === "course";
  const rows = await db
    .select({ c: comments, name: users.name, image: users.image, role: users.role, username: users.username, lKey: courseLessons.builtinKey, lTitle: courseLessons.title })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
    .where(only ? and(where, eq(comments.id, only)) : where)
    // A whole course can hold more than fits: keep the newest.
    .orderBy(whole ? desc(comments.createdAt) : asc(comments.createdAt))
    .limit(1000);
  if (whole) rows.reverse();

  const liveReplies = new Set(rows.filter((r) => r.c.parentId && r.c.status === "visible").map((r) => r.c.parentId));
  const kept = only ? rows : rows.filter((r) => (r.c.status === "visible" ? true : !r.c.parentId && liveReplies.has(r.c.id)));
  const ids = kept.map((r) => r.c.id);
  if (!ids.length) return [];

  const mentionIds = [...new Set(kept.map((r) => r.c.mentionUserId).filter((v): v is string => !!v))];
  const [counts, mine, translations, mentions] = await Promise.all([
    db
      .select({ id: commentReactions.commentId, kind: commentReactions.kind, n: count() })
      .from(commentReactions)
      .where(inArray(commentReactions.commentId, ids))
      .groupBy(commentReactions.commentId, commentReactions.kind),
    viewerId
      ? db.select({ id: commentReactions.commentId, kind: commentReactions.kind }).from(commentReactions).where(and(inArray(commentReactions.commentId, ids), eq(commentReactions.userId, viewerId)))
      : Promise.resolve([]),
    db
      .select({ id: commentTranslations.commentId, body: commentTranslations.body })
      .from(commentTranslations)
      .where(and(inArray(commentTranslations.commentId, ids), eq(commentTranslations.locale, locale))),
    mentionIds.length ? db.select({ id: users.id, name: users.name, username: users.username }).from(users).where(inArray(users.id, mentionIds)) : Promise.resolve([]),
  ]);
  const mentionName = new Map(mentions.map((m) => [m.id, m]));
  const byComment = new Map<string, Partial<Record<Reaction, number>>>();
  for (const r of counts) byComment.set(r.id, { ...byComment.get(r.id), [r.kind]: r.n });
  const mineBy = new Map(mine.map((m) => [m.id, m.kind as Reaction]));
  const tr = new Map(translations.map((t) => [t.id, t.body]));

  return kept.map(({ c, name, image, role, username, lKey, lTitle }) => {
    const mName = c.mentionUserId ? mentionName.get(c.mentionUserId) : undefined;
    const visible = c.status === "visible";
    const rc = byComment.get(c.id) ?? {};
    return {
      id: c.id,
      parentId: c.parentId,
      body: visible ? c.body : "",
      status: c.status,
      locale: c.locale,
      createdAt: c.createdAt.toISOString(),
      editedAt: c.editedAt?.toISOString() ?? null,
      author: { id: c.userId, name, image, role, username },
      mention: c.mentionUserId && mName ? { id: c.mentionUserId, name: mName.name, username: mName.username } : null,
      reactions: { total: REACTIONS.reduce((n, k) => n + (rc[k] ?? 0), 0), top: topReactions(rc), mine: mineBy.get(c.id) ?? null },
      translation: visible && c.locale !== locale ? (tr.get(c.id) ?? null) : null,
      ...(whole ? { lesson: c.lessonId ? { id: c.lessonId, key: lKey, title: lTitle ?? "" } : null } : {}),
    };
  });
}

/* ------------------------------------------------------------------ course Q&A, one shared copy */

const qaTag = (courseId: string) => `course-qa:${courseId}`;

/**
 * A lesson's or course's questions from the copy every reader shares (lib/shared-cache); only the
 * reader's own reactions are asked from the database, and only when the thread has any.
 */
export async function listCourseThread(target: Target & { kind: "lesson" | "course" }, courseId: string, viewerId: string | null, locale: Locale): Promise<CommentItem[]> {
  const items = await shared("course-qa", [qaTag(courseId)], 3600, (kind: "lesson" | "course", id: string, lang: Locale) => listThread({ kind, id }, null, lang))(target.kind, target.id, locale);
  const reacted = viewerId ? items.filter((i) => i.reactions.total > 0).map((i) => i.id) : [];
  if (!viewerId || !reacted.length) return items;
  const mine = await db
    .select({ id: commentReactions.commentId, kind: commentReactions.kind })
    .from(commentReactions)
    .where(and(inArray(commentReactions.commentId, reacted), eq(commentReactions.userId, viewerId)));
  const by = new Map(mine.map((m) => [m.id, m.kind as Reaction]));
  return items.map((i) => (by.has(i.id) ? { ...i, reactions: { ...i.reactions, mine: by.get(i.id)! } } : i));
}

/** Some comments changed: drop the shared copy of the courses they belong to (articles and forum posts have none). */
export async function forgetCourseQa(rows: { lessonId: string | null; courseId: string | null }[]) {
  const ids = new Set(rows.map((r) => r.courseId).filter((v): v is string => !!v));
  const lessons = [...new Set(rows.map((r) => r.lessonId).filter((v): v is string => !!v))];
  if (lessons.length) {
    const of = await db.selectDistinct({ id: courseLessons.courseId }).from(courseLessons).where(inArray(courseLessons.id, lessons));
    of.forEach((c) => ids.add(c.id));
  }
  if (!ids.size) return;
  const drop = () => clearShared(...[...ids].map(qaTag));
  // After the answer: clearing inside a server action would make the browser fetch the page again.
  try {
    after(drop);
  } catch {
    drop();
  }
}

const placeCols = { articleId: comments.articleId, lessonId: comments.lessonId, threadId: comments.threadId, courseId: comments.courseId, quoteId: comments.quoteId };

/** Keep the posts' counter objects in step after comments change (lib/counters/post-stats.ts). */
export async function syncCommentCounts(articleIds: (string | null)[]) {
  const seen = new Set<string>();
  for (const id of articleIds) {
    if (!id || seen.has(id)) continue;
    try {
      const fam = await articleFamily(id);
      fam.ids.forEach((x) => seen.add(x));
      await postComments(fam.ids, await countThread({ kind: "article", id }));
    } catch (err) {
      console.warn("[comments] count sync", err instanceof Error ? err.message : err);
    }
  }
}

export async function countThread(target: Target): Promise<number> {
  const { where } = await threadWhere(target);
  const [{ n }] = await db.select({ n: count() }).from(comments).where(and(where, eq(comments.status, "visible")));
  return n;
}

/** Where a comment lives, for notifications and moderation links (path without the language). */
export async function commentPath(c: { id: string; articleId: string | null; lessonId: string | null; threadId?: string | null; courseId?: string | null; quoteId?: string | null }, locale: Locale): Promise<{ path: string; title: string } | null> {
  if (c.quoteId) {
    const [q] = await db.select({ text: quotes.text, category: categories.slug }).from(quotes).leftJoin(categories, eq(categories.id, quotes.categoryId)).where(and(eq(quotes.id, c.quoteId), eq(quotes.status, "published")));
    return q ? { path: `/quotes/${q.category ?? "general"}/${c.quoteId}#comment-${c.id}`, title: q.text.slice(0, 60) } : null;
  }
  if (c.threadId) {
    const [t] = await db
      .select({ title: forumThreads.title, body: forumThreads.body, kind: forumThreads.kind, group: forumGroups.slug })
      .from(forumThreads)
      .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
      .where(eq(forumThreads.id, c.threadId));
    if (!t) return null;
    const path = t.group ? `/community/groups/${t.group}/posts/${c.threadId}` : `/community/posts/${c.threadId}`;
    return { path: `${path}#comment-${c.id}`, title: t.title ?? t.body.slice(0, 60) };
  }
  if (c.articleId) {
    // Link to the reader's language version when there is one.
    const fam = await articleFamily(c.articleId);
    const rows = await db
      .select({ slug: articles.slug, title: articles.title, locale: articles.locale, section: sections.slug, category: categories.slug, status: articles.status })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(inArray(articles.id, fam.ids));
    const pub = rows.filter((r) => r.status === "published");
    const a = pub.find((r) => r.locale === locale) ?? pub[0];
    return a ? { path: `/${a.section}/${a.category ?? "general"}/${a.slug}#comment-${c.id}`, title: a.title } : null;
  }
  if (c.lessonId) {
    const [l] = await db
      .select({ title: courseLessons.title, slug: courses.slug })
      .from(courseLessons)
      .innerJoin(courses, eq(courses.id, courseLessons.courseId))
      .where(eq(courseLessons.id, c.lessonId));
    return l ? { path: `/courses/${l.slug}/learn/${c.lessonId}#comment-${c.id}`, title: l.title } : null;
  }
  if (c.courseId) {
    const [k] = await db.select({ title: courses.title, slug: courses.slug, builtin: courses.builtin }).from(courses).where(eq(courses.id, c.courseId));
    return k ? { path: `${builtinHome(k.builtin) ?? `/courses/${k.slug}`}#comment-${c.id}`, title: k.title } : null;
  }
  return null;
}

/**
 * Whether this reader may see and join a thread: any published article; a lesson's Q&A only for
 * a free-preview lesson, enrolled learners and staff (like the lesson itself); a whole course's
 * list only for enrolled learners and staff.
 */
export async function canUseThread(target: Target, user: { id: string; staff: boolean } | null): Promise<boolean> {
  if (target.kind === "article") {
    const [a] = await db.select({ id: articles.id }).from(articles).where(and(eq(articles.id, target.id), eq(articles.status, "published")));
    return !!a;
  }
  if (target.kind === "quote") return (await db.select({ id: quotes.id }).from(quotes).where(and(eq(quotes.id, target.id), eq(quotes.status, "published")))).length > 0;
  if (target.kind === "thread") {
    const [t] = await db.select({ status: forumThreads.status }).from(forumThreads).where(eq(forumThreads.id, target.id));
    return !!t && (t.status === "open" || (!!user?.staff && t.status !== "deleted"));
  }
  return !!(await courseThreadAccess({ kind: target.kind, id: target.id }, user));
}

/** The course a lesson's or course's Q&A belongs to when this reader may use it, else null. */
export async function courseThreadAccess(target: { kind: "lesson" | "course"; id: string }, user: { id: string; staff: boolean } | null): Promise<string | null> {
  const [l] =
    target.kind === "lesson"
      ? await db
          .select({ preview: courseLessons.preview, courseId: courses.id })
          .from(courseLessons)
          .innerJoin(courses, eq(courses.id, courseLessons.courseId))
          .where(and(eq(courseLessons.id, target.id), eq(courses.status, "published")))
      : await db.select({ preview: sql<boolean>`false`, courseId: courses.id }).from(courses).where(and(eq(courses.id, target.id), eq(courses.status, "published")));
  if (!l) return null;
  if (l.preview || user?.staff) return l.courseId;
  if (!user) return null;
  const [e] = await db.select({ u: enrollments.userId }).from(enrollments).where(and(eq(enrollments.userId, user.id), eq(enrollments.courseId, l.courseId)));
  return e ? l.courseId : null;
}

export type AddError = "rate_limited" | "slow" | "duplicate" | "not_found" | "invalid_parent" | "bad_words";

export async function addComment(
  user: { id: string; name: string; staff: boolean },
  target: Target,
  body: string,
  parentId: string | null,
  locale: Locale,
): Promise<{ ok: true; id: string } | { ok: false; error: AddError }> {
  if (hasBadWords(body)) return { ok: false, error: "bad_words" };
  if (!(await canUseThread(target, user))) return { ok: false, error: "not_found" };
  const { write: own, where } = await threadWhere(target);
  let write: { articleId?: string | null; lessonId?: string | null; threadId?: string | null; courseId?: string | null; quoteId?: string | null } = own;

  if (!user.staff) {
    const recent = await db
      .select({ body: comments.body, at: comments.createdAt })
      .from(comments)
      .where(and(eq(comments.userId, user.id), gt(comments.createdAt, new Date(Date.now() - RATE_WINDOW))))
      .orderBy(desc(comments.createdAt));
    if (recent.some((r) => r.body === body)) return { ok: false, error: "duplicate" };
    if (recent[0] && Date.now() - recent[0].at.getTime() < SLOW_MS) return { ok: false, error: "slow" };
    if (recent.length >= (await setting("comments.per10min"))) return { ok: false, error: "rate_limited" };
  }

  // Two levels: a reply to a reply hangs off the top comment and mentions the person answered.
  let topId: string | null = null;
  let answered: string | null = null;
  if (parentId) {
    const [parent] = await db
      .select({ id: comments.id, parentId: comments.parentId, userId: comments.userId, status: comments.status, lessonId: comments.lessonId, courseId: comments.courseId })
      .from(comments)
      .where(and(where, eq(comments.id, parentId)));
    if (!parent || parent.status !== "visible") return { ok: false, error: "invalid_parent" };
    topId = parent.parentId ?? parent.id;
    answered = parent.userId;
    // From the course's list, an answer goes where the question was asked.
    if (target.kind === "course") write = { lessonId: parent.lessonId, courseId: parent.courseId };
  }
  const mentionUserId = answered && answered !== user.id ? answered : null;

  const [row] = await db
    .insert(comments)
    .values({ ...write, userId: user.id, parentId: topId, mentionUserId, body, locale })
    .returning({ id: comments.id, ...placeCols });

  if (mentionUserId) {
    const where = await commentPath(row, locale);
    await notify(mentionUserId, {
      kind: "comment_reply",
      title: locale === "en" ? `${user.name} replied to you` : `${user.name} আপনার মন্তব্যের উত্তর দিয়েছেন`,
      body: `${where?.title ?? ""}: ${body.slice(0, 140)}`,
      email: { title: `${user.name} replied to your comment`, body: `${where?.title ? `On “${where.title}”:\n\n` : ""}${body.slice(0, 280)}` },
      href: where?.path ?? null,
    });
  }
  await syncCommentCounts([row.articleId]);
  if (row.threadId) await syncThreadComments(row.threadId);
  await forgetCourseQa([row]);
  return { ok: true, id: row.id };
}

/** Authors edit their own visible comments at any time; it shows "(edited)". */
export async function editComment(userId: string, id: string, body: string): Promise<{ ok: true; editedAt: string } | { ok: false; error: "forbidden" | "bad_words" }> {
  if (hasBadWords(body)) return { ok: false, error: "bad_words" };
  const [c] = await db.select({ userId: comments.userId, status: comments.status, ...placeCols }).from(comments).where(eq(comments.id, id));
  if (!c || c.userId !== userId || c.status !== "visible") return { ok: false, error: "forbidden" };
  const now = new Date();
  await db.update(comments).set({ body, editedAt: now, updatedAt: now }).where(eq(comments.id, id));
  await dropTranslations(id);
  await forgetCourseQa([c]);
  return { ok: true, editedAt: now.toISOString() };
}

/** Authors delete their own; staff hide others' (both reversible by staff). */
export async function removeComment(actor: { id: string; staff: boolean }, id: string): Promise<"deleted" | "hidden" | null> {
  const [c] = await db.select({ userId: comments.userId, status: comments.status, ...placeCols }).from(comments).where(eq(comments.id, id));
  if (!c || c.status !== "visible") return null;
  const own = c.userId === actor.id;
  if (!own && !actor.staff) return null;
  await db
    .update(comments)
    .set(own ? { status: "deleted", deletedAt: new Date() } : { status: "hidden" })
    .where(eq(comments.id, id));
  await syncCommentCounts([c.articleId]);
  if (c.threadId) await syncThreadComments(c.threadId);
  await forgetCourseQa([c]);
  return own ? "deleted" : "hidden";
}

export async function setCommentStatus(ids: string[], status: "visible" | "hidden") {
  if (!ids.length) return;
  const changed = await db
    .update(comments)
    .set({ status })
    .where(and(inArray(comments.id, ids), ne(comments.status, status)))
    .returning(placeCols);
  await syncCommentCounts(changed.map((c) => c.articleId));
  await forgetCourseQa(changed);
  // Hiding or restoring settles any open reports on those comments.
  await db
    .update(reports)
    .set({ status: "resolved", resolution: status === "hidden" ? "comment hidden" : "comment kept", handledAt: new Date() })
    .where(and(eq(reports.targetType, "comment"), inArray(reports.targetId, ids), inArray(reports.status, ["open", "reviewing"])));
}

/** Sets exactly this reaction (or none) on a visible comment; returns the new summary. */
export async function setCommentReaction(userId: string, id: string, kind: Reaction | null) {
  const [c] = await db.select({ status: comments.status, ...placeCols }).from(comments).where(eq(comments.id, id));
  if (!c || c.status !== "visible") return null;
  if (kind) {
    await db
      .insert(commentReactions)
      .values({ commentId: id, userId, kind })
      .onConflictDoUpdate({ target: [commentReactions.commentId, commentReactions.userId], set: { kind, createdAt: new Date() } });
  } else {
    await db.delete(commentReactions).where(and(eq(commentReactions.commentId, id), eq(commentReactions.userId, userId)));
  }
  const rows = await db.select({ kind: commentReactions.kind, n: count() }).from(commentReactions).where(eq(commentReactions.commentId, id)).groupBy(commentReactions.kind);
  const counts = Object.fromEntries(rows.map((r) => [r.kind, r.n])) as Partial<Record<Reaction, number>>;
  await forgetCourseQa([c]);
  return { total: rows.reduce((n, r) => n + r.n, 0), top: topReactions(counts), mine: kind };
}

export async function commentReactors(id: string, limit = 200) {
  const rows = await db
    .select({ id: users.id, name: users.name, image: users.image, role: users.role, username: users.username, kind: commentReactions.kind })
    .from(commentReactions)
    .innerJoin(users, eq(users.id, commentReactions.userId))
    .where(and(eq(commentReactions.commentId, id), eq(users.banned, false)))
    .orderBy(desc(commentReactions.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r, kind: r.kind as Reaction }));
}

/** Settle open reports on these comments without changing the comments. */
export async function dismissReports(ids: string[]) {
  if (!ids.length) return;
  await db
    .update(reports)
    .set({ status: "dismissed", handledAt: new Date() })
    .where(and(eq(reports.targetType, "comment"), inArray(reports.targetId, ids), inArray(reports.status, ["open", "reviewing"])));
}

/** The reader's own latest comments with a link to each (dashboard). */
export async function myRecentComments(userId: string, locale: Locale, limit = 5) {
  const rows = await db
    .select({ id: comments.id, body: comments.body, createdAt: comments.createdAt, ...placeCols })
    .from(comments)
    .where(and(eq(comments.userId, userId), eq(comments.status, "visible")))
    .orderBy(desc(comments.createdAt))
    .limit(limit);
  return Promise.all(rows.map(async (r) => ({ ...r, where: await commentPath(r, locale).catch(() => null) })));
}

export async function countMyComments(userId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(comments).where(and(eq(comments.userId, userId), eq(comments.status, "visible")));
  return r?.n ?? 0;
}

/** One of my comments for the dashboard: where it is, replies and reactions it got. */
export type MyComment = {
  id: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  kind: "article" | "lesson" | "quote";
  isReply: boolean;
  where: { path: string; title: string } | null;
  replies: number;
  reactions: number;
  top: Reaction[];
};

/**
 * Every visible comment I wrote (newest first, up to `limit`), with its place, the replies under
 * it and the reactions on it, in three queries (no per-row lookups).
 */
export async function myComments(userId: string, limit = 300): Promise<MyComment[]> {
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      editedAt: comments.editedAt,
      parentId: comments.parentId,
      articleId: comments.articleId,
      lessonId: comments.lessonId,
      aSlug: articles.slug,
      aTitle: articles.title,
      aStatus: articles.status,
      section: sections.slug,
      category: categories.slug,
      lTitle: courseLessons.title,
      courseSlug: courses.slug,
      courseTitle: courses.title,
      builtin: courses.builtin,
      quoteId: comments.quoteId,
      quote: quotes.text,
      quoteTopic: sql<string | null>`(select slug from categories c where c.id = ${quotes.categoryId})`,
    })
    .from(comments)
    .leftJoin(quotes, eq(quotes.id, comments.quoteId))
    .leftJoin(articles, eq(articles.id, comments.articleId))
    .leftJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
    .leftJoin(courses, eq(courses.id, sql`coalesce(${comments.courseId}, ${courseLessons.courseId})`))
    // Community comments are listed with their questions and posts, not here.
    .where(and(eq(comments.userId, userId), eq(comments.status, "visible"), isNull(comments.threadId)))
    .orderBy(desc(comments.createdAt))
    .limit(limit);
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [replyRows, reactRows] = await Promise.all([
    db
      .select({ parentId: comments.parentId, n: count() })
      .from(comments)
      .where(and(inArray(comments.parentId, ids), eq(comments.status, "visible"), ne(comments.userId, userId)))
      .groupBy(comments.parentId),
    db
      .select({ commentId: commentReactions.commentId, kind: commentReactions.kind, n: count() })
      .from(commentReactions)
      .where(inArray(commentReactions.commentId, ids))
      .groupBy(commentReactions.commentId, commentReactions.kind),
  ]);
  const replies = new Map(replyRows.map((r) => [r.parentId, r.n]));
  return rows.map((r) => {
    const counts = Object.fromEntries(REACTIONS.map((k) => [k, 0])) as Record<Reaction, number>;
    for (const x of reactRows) if (x.commentId === r.id) counts[x.kind as Reaction] = x.n;
    const where = r.quoteId
      ? { path: `/quotes/${r.quoteTopic ?? "general"}/${r.quoteId}#comment-${r.id}`, title: (r.quote ?? "").slice(0, 80) }
      : r.articleId
      ? r.aSlug && r.aStatus === "published"
        ? { path: `/${r.section}/${r.category ?? "general"}/${r.aSlug}#comment-${r.id}`, title: r.aTitle ?? "" }
        : null
      : r.lTitle && r.courseSlug
        ? { path: `/courses/${r.courseSlug}/learn/${r.lessonId}#comment-${r.id}`, title: r.lTitle }
        : r.courseSlug
          ? { path: `${builtinHome(r.builtin) ?? `/courses/${r.courseSlug}`}#comment-${r.id}`, title: r.courseTitle ?? "" }
          : null;
    return {
      id: r.id,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      editedAt: r.editedAt?.toISOString() ?? null,
      kind: r.quoteId ? "quote" : r.articleId ? "article" : "lesson",
      isReply: !!r.parentId,
      where,
      replies: replies.get(r.id) ?? 0,
      reactions: REACTIONS.reduce((n, k) => n + counts[k], 0),
      top: topReactions(counts),
    };
  });
}
