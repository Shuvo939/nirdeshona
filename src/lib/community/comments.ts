import "server-only";

import { and, asc, count, eq, gt, inArray, ne } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { articles, categories, comments, sections, users } from "@/lib/db/schema";

import { notify } from "./notify";

export const CommentBody = z.string().trim().min(2, "মন্তব্য অন্তত ২ অক্ষরের হতে হবে").max(2000, "মন্তব্য ২০০০ অক্ষরের মধ্যে রাখুন");

export type CommentView = {
  id: string;
  parentId: string | null;
  body: string;
  status: "visible" | "hidden" | "deleted";
  createdAt: string;
  edited: boolean;
  author: { id: string; name: string; image: string | null; role: string };
  replies: CommentView[];
};

const RATE_WINDOW = 2 * 60_000;
const RATE_MAX = 5;
export const EDIT_WINDOW_MS = 15 * 60_000;

/**
 * Visible comments for an article as a two-level tree (replies to replies attach to the
 * top-level comment). A removed comment that still has replies stays as a placeholder.
 */
export async function listComments(articleId: string): Promise<CommentView[]> {
  const rows = await db
    .select({ c: comments, name: users.name, image: users.image, role: users.role })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .where(eq(comments.articleId, articleId))
    .orderBy(asc(comments.createdAt))
    .limit(500);

  const byId = new Map<string, CommentView>();
  for (const r of rows) {
    byId.set(r.c.id, {
      id: r.c.id,
      parentId: r.c.parentId,
      body: r.c.status === "visible" ? r.c.body : "",
      status: r.c.status,
      createdAt: r.c.createdAt.toISOString(),
      edited: r.c.updatedAt.getTime() - r.c.createdAt.getTime() > 1000,
      author: { id: r.c.userId, name: r.name, image: r.image, role: r.role },
      replies: [],
    });
  }
  const top: CommentView[] = [];
  for (const c of byId.values()) {
    const parent = c.parentId ? byId.get(c.parentId) : undefined;
    if (parent) parent.replies.push(c);
    else top.push(c);
  }
  // Drop removed comments unless they hold visible replies; never show removed replies.
  return top
    .map((c) => ({ ...c, replies: c.replies.filter((r) => r.status === "visible") }))
    .filter((c) => c.status === "visible" || c.replies.length > 0);
}

export async function countComments(articleId: string): Promise<number> {
  const [{ n }] = await db.select({ n: count() }).from(comments).where(and(eq(comments.articleId, articleId), eq(comments.status, "visible")));
  return n;
}

type AddResult = { ok: true; id: string } | { ok: false; error: "rate_limited" | "duplicate" | "not_found" | "invalid_parent" };

export async function addComment(user: { id: string; name: string }, articleId: string, body: string, parentId: string | null, locale: string): Promise<AddResult> {
  const [article] = await db
    .select({ id: articles.id, slug: articles.slug, title: articles.title, section: sections.slug, category: categories.slug })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(articles.id, articleId), eq(articles.status, "published")));
  if (!article) return { ok: false, error: "not_found" };

  const since = new Date(Date.now() - RATE_WINDOW);
  const recent = await db.select({ body: comments.body }).from(comments).where(and(eq(comments.userId, user.id), gt(comments.createdAt, since)));
  if (recent.length >= RATE_MAX) return { ok: false, error: "rate_limited" };
  if (recent.some((r) => r.body === body)) return { ok: false, error: "duplicate" };

  // Replies are flattened to two levels: a reply to a reply hangs off the top comment.
  let threadId: string | null = null;
  let notifyUser: string | null = null;
  if (parentId) {
    const [parent] = await db.select({ id: comments.id, parentId: comments.parentId, userId: comments.userId, articleId: comments.articleId, status: comments.status }).from(comments).where(eq(comments.id, parentId));
    if (!parent || parent.articleId !== articleId || parent.status !== "visible") return { ok: false, error: "invalid_parent" };
    threadId = parent.parentId ?? parent.id;
    notifyUser = parent.userId;
  }

  const [row] = await db.insert(comments).values({ articleId, userId: user.id, parentId: threadId, body }).returning({ id: comments.id });

  const path = `/${article.section}/${article.category ?? "general"}/${article.slug}#c-${row.id}`;
  if (notifyUser && notifyUser !== user.id) {
    await notify(notifyUser, {
      kind: "comment_reply",
      title: locale === "en" ? `${user.name} replied to your comment` : `${user.name} আপনার মন্তব্যের উত্তর দিয়েছেন`,
      body: `${article.title}: ${body.slice(0, 140)}`,
      href: path,
    });
  }
  return { ok: true, id: row.id };
}

/** Own comment, within the edit window. */
export async function editComment(userId: string, id: string, body: string): Promise<boolean> {
  const [c] = await db.select({ userId: comments.userId, createdAt: comments.createdAt, status: comments.status }).from(comments).where(eq(comments.id, id));
  if (!c || c.userId !== userId || c.status !== "visible" || Date.now() - c.createdAt.getTime() > EDIT_WINDOW_MS) return false;
  await db.update(comments).set({ body, updatedAt: new Date() }).where(eq(comments.id, id));
  return true;
}

/** Authors delete their own; staff hide others' (both reversible by staff). */
export async function removeComment(actor: { id: string; staff: boolean }, id: string): Promise<"deleted" | "hidden" | null> {
  const [c] = await db.select({ userId: comments.userId, status: comments.status }).from(comments).where(eq(comments.id, id));
  if (!c || c.status !== "visible") return null;
  if (c.userId === actor.id) {
    await db.update(comments).set({ status: "deleted" }).where(eq(comments.id, id));
    return "deleted";
  }
  if (!actor.staff) return null;
  await db.update(comments).set({ status: "hidden" }).where(eq(comments.id, id));
  return "hidden";
}

export async function setCommentStatus(ids: string[], status: "visible" | "hidden") {
  if (!ids.length) return;
  await db.update(comments).set({ status }).where(and(inArray(comments.id, ids), ne(comments.status, status)));
}
