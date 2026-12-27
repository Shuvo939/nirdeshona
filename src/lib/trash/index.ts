import "server-only";

import { and, desc, eq, isNotNull, lt, sql, type SQL } from "drizzle-orm";

import { forgetCourseQa, syncCommentCounts } from "@/lib/community/comments";
import { afterVersionDeleted } from "@/lib/content/posts";
import { db } from "@/lib/db";
import { articles, categories, comments, courseLessons, documents, media, dishaTests, quotes, sathiAnswers, sections, users } from "@/lib/db/schema";
import { purgeLearned, restoreLearned } from "@/lib/help/learned";
import { purgeTests, restoreTest } from "@/lib/help/tests";
import { deleteObject } from "@/lib/storage/r2";

import { memberTrash, MEMBER_KINDS, purgeExpiredMemberTrash } from "./member";

export { MEMBER_KINDS, purgeMember, restoreMember, type MemberKind } from "./member";

/*
 * Recycle bin. Deleting a post, article, document or quote moves it here instead of erasing it:
 * the row is archived (so no public page shows it) and trashedFrom keeps its status for restore.
 * A member's own deleted comments, posts, answers, notifications, notes, reviews and results sit
 * in their bin too (see ./member). Everything is erased after 30 days
 * (purgeExpiredTrash, from the 3-hourly cron), or at once with "delete forever".
 */

export const TRASH_DAYS = 30;
export const TRASH_KINDS = ["article", "document", "quote", "disha", "dishaTest", "comment", ...MEMBER_KINDS] as const;
export type TrashKind = (typeof TRASH_KINDS)[number];

const tables = { article: articles, document: documents, quote: quotes } as const;
type Binned = keyof typeof tables;

/** Move to the bin. Returns false when it isn't there or is already binned. */
export async function trashItem(kind: Binned, id: string, by: string): Promise<boolean> {
  const t = tables[kind];
  const done = await db
    .update(t)
    .set({ trashedAt: new Date(), trashedBy: by, trashedFrom: sql`${t.status}`, status: "archived" })
    .where(and(eq(t.id, id), sql`${t.trashedAt} is null`))
    .returning({ id: t.id });
  return done.length > 0;
}

/** Put back with the status it had. A scheduled post whose time passed comes back as a draft. */
export async function restoreItem(kind: Binned | "disha" | "dishaTest", id: string): Promise<boolean> {
  if (kind === "disha") return restoreLearned(id);
  if (kind === "dishaTest") return restoreTest(id);
  const t = tables[kind];
  const done = await db
    .update(t)
    .set({ status: sql`coalesce(${t.trashedFrom}, 'draft')`, trashedAt: null, trashedBy: null, trashedFrom: null })
    .where(and(eq(t.id, id), isNotNull(t.trashedAt)))
    .returning({ id: t.id });
  return done.length > 0;
}

/** Erase for good (only something already in the bin). */
export async function purgeItem(kind: Binned | "disha" | "dishaTest", id: string): Promise<boolean> {
  if (kind === "disha") return (await purgeLearned({ id })) > 0;
  if (kind === "dishaTest") return (await purgeTests({ id })) > 0;
  if (kind === "article") {
    const [row] = await db.delete(articles).where(and(eq(articles.id, id), isNotNull(articles.trashedAt))).returning({ postId: articles.postId });
    if (row) await afterVersionDeleted(row.postId);
    return !!row;
  }
  if (kind === "document") {
    const [row] = await db.delete(documents).where(and(eq(documents.id, id), isNotNull(documents.trashedAt))).returning({ fileKey: documents.fileKey });
    if (row?.fileKey) {
      await deleteObject("public", row.fileKey).catch(() => {});
      await db.delete(media).where(eq(media.key, row.fileKey));
    }
    return !!row;
  }
  const done = await db.delete(quotes).where(and(eq(quotes.id, id), isNotNull(quotes.trashedAt))).returning({ id: quotes.id });
  return done.length > 0;
}

/** A writer's own deleted comment: back to visible (inside the 30 days). */
export async function restoreMyComment(userId: string, id: string): Promise<boolean> {
  const [row] = await db
    .update(comments)
    .set({ status: "visible", deletedAt: null })
    .where(and(eq(comments.id, id), eq(comments.userId, userId), eq(comments.status, "deleted"), isNotNull(comments.deletedAt)))
    .returning({ articleId: comments.articleId, lessonId: comments.lessonId, courseId: comments.courseId });
  if (row) await syncCommentCounts([row.articleId]);
  if (row) await forgetCourseQa([row]);
  return !!row;
}

const noReplies = sql`not exists (select 1 from comments r where r.parent_id = ${comments.id})`;

/**
 * Erase deleted comments matching `where`. One with replies keeps an empty "deleted" placeholder
 * (and leaves the bin) so other people's replies aren't erased with it.
 */
async function eraseComments(where: SQL): Promise<number> {
  const gone = await db.delete(comments).where(and(where, noReplies)).returning({ id: comments.id });
  const kept = await db.update(comments).set({ body: "", deletedAt: null }).where(where).returning({ id: comments.id });
  return gone.length + kept.length;
}

/** Erase a writer's own deleted comment. */
export async function purgeMyComment(userId: string, id: string): Promise<boolean> {
  return (await eraseComments(and(eq(comments.id, id), eq(comments.userId, userId), eq(comments.status, "deleted"), isNotNull(comments.deletedAt))!)) > 0;
}

export type TrashRow = {
  kind: TrashKind;
  id: string;
  title: string;
  detail: string | null;
  trashedAt: Date;
  by: string | null;
  /** For a thread: "question" or "post". */
  sub?: string | null;
};

/** The signed-in member's bin: everything of their own they deleted in the last 30 days. */
export async function myTrash(userId: string): Promise<TrashRow[]> {
  const [posts, cs, rest] = await Promise.all([
    db
      .select({ id: articles.id, title: articles.title, at: articles.trashedAt, section: sections.nameBn, sectionEn: sections.nameEn, category: categories.nameBn })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(and(eq(articles.authorId, userId), eq(articles.trashedBy, userId), isNotNull(articles.trashedAt)))
      .orderBy(desc(articles.trashedAt))
      .limit(200),
    db
      .select({ id: comments.id, body: comments.body, at: comments.deletedAt, on: sql<string | null>`coalesce(${articles.title}, ${courseLessons.title})` })
      .from(comments)
      .leftJoin(articles, eq(articles.id, comments.articleId))
      .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
      .where(and(eq(comments.userId, userId), eq(comments.status, "deleted"), isNotNull(comments.deletedAt)))
      .orderBy(desc(comments.deletedAt))
      .limit(200),
    memberTrash(userId),
  ]);
  return [
    ...rest.map((r) => ({ ...r, by: null })),
    ...posts.map((p) => ({ kind: "article" as const, id: p.id, title: p.title, detail: p.category ?? p.section, trashedAt: p.at!, by: null })),
    ...cs.map((c) => ({ kind: "comment" as const, id: c.id, title: c.body.slice(0, 200), detail: c.on, trashedAt: c.at!, by: null })),
  ].sort((a, b) => b.trashedAt.getTime() - a.trashedAt.getTime());
}

/** The staff bin: every binned article, blog post, document and quote. */
export async function adminTrash(): Promise<TrashRow[]> {
  const who = (col: typeof articles.trashedBy) => sql<string | null>`(select u.name from ${users} u where u.id = ${col})`;
  const [as, ds, qs, da, dt] = await Promise.all([
    db
      .select({ id: articles.id, title: articles.title, at: articles.trashedAt, by: who(articles.trashedBy), section: sections.nameEn })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .where(isNotNull(articles.trashedAt))
      .orderBy(desc(articles.trashedAt))
      .limit(300),
    db
      .select({ id: documents.id, title: documents.titleEn, at: documents.trashedAt, by: sql<string | null>`(select u.name from ${users} u where u.id = ${documents.trashedBy})`, file: documents.fileName })
      .from(documents)
      .where(isNotNull(documents.trashedAt))
      .limit(300),
    db
      .select({ id: quotes.id, title: quotes.text, at: quotes.trashedAt, by: sql<string | null>`(select u.name from ${users} u where u.id = ${quotes.trashedBy})`, author: quotes.author })
      .from(quotes)
      .where(isNotNull(quotes.trashedAt))
      .limit(300),
    db
      .select({ id: sathiAnswers.id, title: sathiAnswers.question, at: sathiAnswers.trashedAt, by: sql<string | null>`(select u.name from ${users} u where u.id = ${sathiAnswers.trashedBy})`, answer: sql<string>`left(${sathiAnswers.answers}->>0, 120)` })
      .from(sathiAnswers)
      .where(isNotNull(sathiAnswers.trashedAt))
      .limit(300),
    db
      .select({ id: dishaTests.id, title: dishaTests.question, at: dishaTests.trashedAt, by: sql<string | null>`(select u.name from ${users} u where u.id = ${dishaTests.trashedBy})` })
      .from(dishaTests)
      .where(isNotNull(dishaTests.trashedAt))
      .limit(300),
  ]);
  return [
    ...dt.map((r) => ({ kind: "dishaTest" as const, id: r.id, title: r.title, detail: null, trashedAt: r.at!, by: r.by })),
    ...da.map((r) => ({ kind: "disha" as const, id: r.id, title: r.title, detail: r.answer, trashedAt: r.at!, by: r.by })),
    ...as.map((r) => ({ kind: "article" as const, id: r.id, title: r.title, detail: r.section, trashedAt: r.at!, by: r.by })),
    ...ds.map((r) => ({ kind: "document" as const, id: r.id, title: r.title, detail: r.file, trashedAt: r.at!, by: r.by })),
    ...qs.map((r) => ({ kind: "quote" as const, id: r.id, title: r.title.slice(0, 200), detail: r.author, trashedAt: r.at!, by: r.by })),
  ].sort((a, b) => b.trashedAt.getTime() - a.trashedAt.getTime());
}

/** Erase everything binned more than 30 days ago. */
export async function purgeExpiredTrash(now = Date.now()) {
  const before = new Date(now - TRASH_DAYS * 86_400_000);
  const oldArticles = await db.select({ id: articles.id }).from(articles).where(lt(articles.trashedAt, before)).limit(200);
  for (const a of oldArticles) await purgeItem("article", a.id);
  const oldDocs = await db.select({ id: documents.id }).from(documents).where(lt(documents.trashedAt, before)).limit(200);
  for (const d of oldDocs) await purgeItem("document", d.id);
  const q = await db.delete(quotes).where(lt(quotes.trashedAt, before)).returning({ id: quotes.id });
  const c = await eraseComments(and(eq(comments.status, "deleted"), lt(comments.deletedAt, before))!);
  const answers = await purgeLearned({ before });
  await purgeTests({ before });
  const member = await purgeExpiredMemberTrash(now);
  return { dishaAnswers: answers, articles: oldArticles.length, documents: oldDocs.length, quotes: q.length, comments: c, ...member };
}
