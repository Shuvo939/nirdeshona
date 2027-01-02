"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { forumThreads, reports, threadBookmarks } from "@/lib/db/schema";
import { rateLimited } from "@/lib/edge";
import { flagForReview, screen } from "@/lib/moderation";
import {
  createThread,
  editThread,
  setThreadFlags,
  setThreadStatus,
  toggleFollow,
  vote,
  type ForumError,
} from "@/lib/forum";
import { setMembership } from "@/lib/forum/groups";
import { setThreadReaction, threadReactionSummary } from "@/lib/forum/reactions";
import { isReaction } from "@/lib/community/reaction-kinds";
import type { ReactionSummary } from "@/lib/community/reactions";
import { BODY_MAX } from "@/lib/forum/rules";
import { stripPersonal } from "@/lib/help/agent-core";
import { formatNumber, type Locale } from "@/lib/i18n/config";

/*
 * Group posts. Members act on their own items; teachers and up moderate.
 * Every staff mutation is logged.
 */

type Result = { ok: true; id?: string; value?: number | boolean } | { ok?: false; error: string };

const Id = z.uuid();
const loc = (l: string): Locale => (l === "en" ? "en" : "bn");

const messages: Record<ForumError | "login" | "invalid" | "rate" | "body", { bn: string; en: string }> = {
  login: { bn: "আগে লগইন করুন।", en: "Please log in first." },
  invalid: { bn: "তথ্যগুলো ঠিক নেই।", en: "Something is missing or wrong." },
  rate: { bn: "একটু ধীরে — কিছুক্ষণ পরে আবার চেষ্টা করুন।", en: "Slow down a little — try again shortly." },
  body: { bn: "আরও একটু লিখুন।", en: "Write a little more." },
  bad_words: { bn: "অশালীন শব্দ বাদ দিয়ে লিখুন।", en: "Please remove the offensive words." },
  not_found: { bn: "এটি আর পাওয়া যাচ্ছে না।", en: "This is no longer available." },
  forbidden: { bn: "এটি করার অনুমতি নেই।", en: "You can't do that." },
  slow: { bn: "স্লো মোড: ৩০ সেকেন্ড পরে আবার পোস্ট করুন।", en: "Slow mode: post again in 30 seconds." },
  duplicate: { bn: "এটি আগেই পোস্ট করেছেন।", en: "You already posted this." },
  not_member: { bn: "পোস্ট করতে আগে গ্রুপে যোগ দিন।", en: "Join the group to post." },
};
const err = (code: keyof typeof messages, locale: string): Result => ({ error: messages[code][locale === "en" ? "en" : "bn"] });

/** The content filter (lib/moderation): null = fine, otherwise the explanation to show. */
async function check(u: { id: string; staff: boolean }, text: string, locale: string) {
  return screen({ userId: u.id, staff: u.staff, surface: "post", text, locale: loc(locale) });
}

async function me() {
  const u = await getSessionUser();
  return u ? { id: u.id, name: u.name, staff: roleAtLeast(u.role, "teacher") } : null;
}

/** The member's groups for the feed composer's "where to post" choice, in their own order. */
export async function composerGroups(locale: string): Promise<{ id: string; name: string }[]> {
  const u = await me();
  if (!u) return [];
  const { myGroups } = await import("@/lib/forum/groups");
  const { personalGroups } = await import("@/lib/feed/learn");
  const rows = await myGroups(u.id).catch(() => []);
  const ordered = await personalGroups(u.id, rows.map((r) => ({ ...r, memberCount: 0, postCount: 0, joined: true }))).catch(() => rows);
  return ordered.map((g) => ({ id: g.id, name: locale === "en" ? g.nameEn : g.nameBn }));
}

const Post = z.object({ groupId: z.uuid(), body: z.string().trim().min(2).max(BODY_MAX), anonymous: z.boolean().default(false) });

export async function createGroupPost(input: z.input<typeof Post>, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  const p = Post.safeParse(input);
  if (!p.success) return err("body", locale);
  if (await rateLimited("normal", `post:${u.id}`)) return err("rate", locale);
  const mod = await check(u, p.data.body, locale);
  if (!mod.ok) return { error: mod.error };
  const r = await createThread(u, { body: p.data.body, groupId: p.data.groupId, anonymous: p.data.anonymous, locale: loc(locale) });
  if (r.ok && mod.flag) await flagForReview("thread", r.id);
  return r.ok ? { ok: true, id: r.id } : err(r.error, locale);
}

export type AskedBefore = { title: string; path: string; replies: number; repliesBn: string };

/** Up to three open posts that ask about the same (lib/meaning). Nothing of the draft is kept. */
export async function askedBefore(text: string, locale: string): Promise<AskedBefore[]> {
  const u = await me();
  const q = z.string().trim().min(10).max(200).safeParse(text);
  if (!u || !q.success || (await rateLimited("strict", `asked-before:${u.id}`))) return [];
  const { findByMeaning } = await import("@/lib/meaning");
  const near = await findByMeaning(stripPersonal(q.data), { lang: loc(locale), kinds: ["post"], limit: 3, least: 0.6 });
  if (!near.length) return [];
  const rows = await db
    .select({ id: forumThreads.id, n: forumThreads.commentCount })
    .from(forumThreads)
    .where(and(inArray(forumThreads.id, near.map((x) => x.ref)), inArray(forumThreads.status, ["open", "closed"])));
  return near.flatMap((x) => {
    const row = rows.find((r) => r.id === x.ref);
    return row ? [{ title: x.title, path: `/${loc(locale)}${x.path}`, replies: row.n, repliesBn: formatNumber(row.n, "bn") }] : [];
  });
}

const Edit = z.object({ body: z.string().trim().min(2).max(BODY_MAX), tags: z.string().max(200).optional() });

export async function updateThread(id: string, input: z.input<typeof Edit>, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  const p = Edit.safeParse(input);
  if (!Id.safeParse(id).success || !p.success) return err("invalid", locale);
  const mod = await check(u, p.data.body, locale);
  if (!mod.ok) return { error: mod.error };
  const r = await editThread(u, id, p.data);
  if (r.ok && mod.flag) await flagForReview("thread", id);
  return r.ok ? { ok: true } : err(r.error, locale);
}

export async function deleteThread(id: string, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  if (!Id.safeParse(id).success) return err("invalid", locale);
  return (await setThreadStatus(u, id, "deleted")) ? { ok: true } : err("forbidden", locale);
}

/** Like a post (or take the like back). */
export async function likeThread(id: string, on: boolean, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  if (!Id.safeParse(id).success) return err("invalid", locale);
  if (await rateLimited("bulk", `vote:${u.id}`)) return err("rate", locale);
  const r = await vote(u.id, id, on ? 1 : 0);
  return r.ok ? { ok: true, value: on } : err(r.error, locale);
}

export async function followThread(threadId: string, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  if (!Id.safeParse(threadId).success) return err("invalid", locale);
  return { ok: true, value: await toggleFollow(u.id, threadId) };
}

/** React to a post (the six reactions); returns the live summary for the bar. */
export async function reactThread(threadId: string, kind: string | null): Promise<{ error?: string; summary?: ReactionSummary }> {
  const u = await me();
  if (!u) return { error: "unauthorized" };
  if (!Id.safeParse(threadId).success || (kind !== null && !isReaction(kind))) return { error: "invalid" };
  if (await rateLimited("bulk", `vote:${u.id}`)) return { error: "rate" };
  const r = await setThreadReaction(u.id, threadId, kind);
  if (!r.ok) return { error: r.error };
  return { summary: await threadReactionSummary(threadId, u.id) };
}

/** The live reactions, saved state and comment count of a post (read in the browser; pages are cached). */
export async function threadCommunity(threadId: string): Promise<{ total: number; reactions: ReactionSummary } | null> {
  if (!Id.safeParse(threadId).success) return null;
  const u = await me();
  const [reactions, [row]] = await Promise.all([
    threadReactionSummary(threadId, u?.id ?? null),
    db.select({ n: forumThreads.commentCount }).from(forumThreads).where(eq(forumThreads.id, threadId)),
  ]);
  return { total: row?.n ?? 0, reactions };
}

/** Save a post for later (or take it out of Saved). Returns the new state. */
export async function toggleThreadSave(threadId: string, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  if (!Id.safeParse(threadId).success) return err("invalid", locale);
  const gone = await db.delete(threadBookmarks).where(and(eq(threadBookmarks.userId, u.id), eq(threadBookmarks.threadId, threadId))).returning({ id: threadBookmarks.threadId });
  if (gone.length) return { ok: true, value: false };
  const [t] = await db.select({ id: forumThreads.id }).from(forumThreads).where(and(eq(forumThreads.id, threadId), sql`${forumThreads.status} in ('open', 'closed')`));
  if (!t) return err("invalid", locale);
  await db.insert(threadBookmarks).values({ userId: u.id, threadId }).onConflictDoNothing();
  return { ok: true, value: true };
}

/** Staff: close / reopen / hide a thread, put it in the FAQ, pin it. */
export async function moderateThread(id: string, change: { status?: "open" | "closed" | "hidden"; faq?: boolean; pinned?: boolean }, locale: string): Promise<Result> {
  const u = await me();
  if (!u?.staff) return err("forbidden", locale);
  if (!Id.safeParse(id).success) return err("invalid", locale);
  if (change.status) await setThreadStatus(u, id, change.status);
  if (change.faq !== undefined || change.pinned !== undefined) await setThreadFlags(id, { faq: change.faq, pinned: change.pinned });
  if (change.faq !== undefined) revalidatePath("/[lang]/faq", "page");
  await logActivity(u.id, "forum.thread.moderate", { type: "thread", id }, change);
  return { ok: true };
}

/** Join or leave a discussion group. */
export async function joinGroup(groupId: string, join: boolean, locale: string): Promise<Result> {
  const u = await me();
  if (!u) return err("login", locale);
  if (!Id.safeParse(groupId).success) return err("invalid", locale);
  const r = await setMembership(u.id, groupId, join);
  return r === "ok" ? { ok: true, value: join } : err(r === "banned" ? "forbidden" : "not_found", locale);
}

const BULK = ["hide", "open", "close", "pin", "unpin", "faq", "unfaq", "dismiss"] as const;

/** Admin moderation hub: one action on many questions / posts. Hiding settles their open reports. */
export async function moderateThreadsBulk(ids: string[], action: (typeof BULK)[number]): Promise<{ ok?: true; error?: string }> {
  const u = await me();
  if (!u?.staff) return { error: "forbidden" };
  const valid = ids.filter((i) => Id.safeParse(i).success).slice(0, 200);
  if (!valid.length || !BULK.includes(action)) return { error: "invalid" };
  for (const id of valid) {
    if (action === "hide" || action === "open" || action === "close") await setThreadStatus(u, id, action === "hide" ? "hidden" : action === "open" ? "open" : "closed");
    else if (action === "pin" || action === "unpin") await setThreadFlags(id, { pinned: action === "pin" });
    else if (action === "faq" || action === "unfaq") await setThreadFlags(id, { faq: action === "faq" });
  }
  if (action === "hide" || action === "dismiss") {
    await db
      .update(reports)
      .set({ status: action === "hide" ? "resolved" : "dismissed", handledBy: u.id, handledAt: new Date() })
      .where(and(eq(reports.targetType, "thread"), inArray(reports.targetId, valid), inArray(reports.status, ["open", "reviewing"])));
  }
  if (action === "faq" || action === "unfaq") revalidatePath("/[lang]/faq", "page");
  revalidatePath("/[lang]/admin/community", "page");
  await logActivity(u.id, `forum.thread.${action}`, { type: "thread", id: valid[0] }, { count: valid.length });
  return { ok: true };
}

/** Admins set a group's cover or picture right on the group page (an upload from /api/upload, or null to remove). */
export async function setGroupImage(groupId: string, kind: "cover" | "avatar", mediaId: string | null): Promise<{ ok?: boolean; error?: string }> {
  const { actionUser } = await import("@/lib/auth/action");
  const { forumGroups, media } = await import("@/lib/db/schema");
  const { deleteObject } = await import("@/lib/storage/r2");
  const user = await actionUser("admin");
  if (!z.uuid().safeParse(groupId).success || (kind !== "cover" && kind !== "avatar")) return { error: "invalid" };
  let key: string | null = null;
  if (mediaId) {
    const [m] = await db.select({ key: media.key }).from(media).where(and(eq(media.id, mediaId), eq(media.uploadedBy, user.id)));
    if (!m || !m.key.startsWith(kind === "cover" ? "covers/" : "avatars/")) return { error: "invalid" };
    key = m.key;
  }
  const [g] = await db.select({ slug: forumGroups.slug, coverKey: forumGroups.coverKey, avatarKey: forumGroups.avatarKey }).from(forumGroups).where(eq(forumGroups.id, groupId));
  if (!g) return { error: "not_found" };
  const old = kind === "cover" ? g.coverKey : g.avatarKey;
  await db.update(forumGroups).set(kind === "cover" ? { coverKey: key } : { avatarKey: key }).where(eq(forumGroups.id, groupId));
  if (old && old !== key) {
    await deleteObject("public", old).catch(() => {});
    await db.delete(media).where(eq(media.key, old)).catch(() => {});
  }
  await logActivity(user.id, `forum.group.${kind}`, { type: "group", id: groupId }, { removed: !key });
  revalidatePath("/[lang]/community/groups/[slug]", "page");
  return { ok: true };
}
