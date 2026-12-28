"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { ActionError, actionUser, type ActionState } from "@/lib/auth/action";
import { roleAtLeast, type SessionUser } from "@/lib/auth/session";
import {
  addComment,
  CommentBody,
  dismissReports,
  editComment,
  listThread,
  removeComment,
  setCommentReaction,
  setCommentStatus,
  type CommentItem,
} from "@/lib/community/comments";
import { markAllRead, markRead, removeNotifications } from "@/lib/community/notify";
import { isReaction, type Reaction } from "@/lib/community/reaction-kinds";
import { forgetGuestCache, rateLimited } from "@/lib/edge";
import { flagForReview, screenFor } from "@/lib/moderation";
import { env } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import { reactionSummary, setReaction, toggleBookmark, type ReactionSummary } from "@/lib/community/reactions";

const Id = z.uuid();

async function signedIn(): Promise<SessionUser | null> {
  try {
    return await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return null;
    throw e;
  }
}

const Target = z.object({ kind: z.enum(["article", "lesson", "thread", "course", "quote"]), id: z.uuid() });

const errors: Record<string, { bn: string; en: string }> = {
  rate_limited: { bn: "একটু ধীরে — কিছুক্ষণ পরে আবার মন্তব্য করুন।", en: "Slow down a little — try again in a few minutes." },
  slow: { bn: "স্লো মোড চালু: পরের মন্তব্যের আগে ২০ সেকেন্ড অপেক্ষা করুন।", en: "Slow mode is on: wait 20 seconds before your next comment." },
  duplicate: { bn: "এই মন্তব্যটি আগেই পাঠানো হয়েছে।", en: "You already posted this comment." },
  not_found: { bn: "লেখাটি পাওয়া যায়নি।", en: "This page is not available." },
  invalid_parent: { bn: "যে মন্তব্যের উত্তর দিচ্ছেন সেটি আর নেই।", en: "The comment you are replying to is gone." },
  bad_words: { bn: "অশালীন শব্দ বাদ দিয়ে লিখুন।", en: "Please remove the offensive words." },
  forbidden: { bn: "এই মন্তব্য আর সম্পাদনা করা যাবে না।", en: "This comment can no longer be changed." },
};
const msg = (code: string, locale: string) => errors[code]?.[locale === "en" ? "en" : "bn"] ?? code;
const loc = (l: string): Locale => (l === "en" ? "en" : "bn");

/** New comment: drop the cached guest copies of this thread (and the article's counts). */
async function forgetThreadCache(target: { kind: string; id: string }) {
  const origin = env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com";
  const urls = ["bn", "en"].map((l) => `${origin}/api/comments?target=${target.kind}&id=${target.id}&lang=${l}`);
  if (target.kind === "article") urls.push(`${origin}/api/articles/${target.id}/community`);
  await forgetGuestCache(urls);
}

type CommentResult = { ok: true; comment: CommentItem } | { ok?: false; error: string };

export async function postComment(target: { kind: string; id: string }, body: string, parentId: string | null, locale: string): Promise<CommentResult> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  const t = Target.safeParse(target);
  if (!t.success || (parentId && !Id.safeParse(parentId).success)) return { error: "invalid" };
  const parsed = CommentBody.safeParse(body);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (await rateLimited("normal", `comment:${user.id}`)) return { error: msg("rate_limited", locale) };
  const mod = await screenFor(user, "comment", parsed.data, locale);
  if (!mod.ok) return { error: mod.error };
  const res = await addComment({ id: user.id, name: user.name, staff: roleAtLeast(user.role, "teacher") }, t.data, parsed.data, parentId, loc(locale));
  if (!res.ok) return { error: msg(res.error, locale) };
  if (mod.flag) await flagForReview("comment", res.id);
  await forgetThreadCache(t.data);
  const [comment] = await listThread(t.data, user.id, loc(locale), res.id);
  return { ok: true, comment };
}

export async function updateComment(id: string, body: string, locale = "bn"): Promise<{ ok: true; editedAt: string } | { ok?: false; error: string }> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  const parsed = CommentBody.safeParse(body);
  if (!Id.safeParse(id).success) return { error: "invalid" };
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const mod = await screenFor(user, "comment", parsed.data, locale);
  if (!mod.ok) return { error: mod.error };
  const res = await editComment(user.id, id, parsed.data);
  if (res.ok && mod.flag) await flagForReview("comment", id);
  return res.ok ? res : { error: msg(res.error, locale) };
}

export async function deleteComment(id: string): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(id).success) return { error: "invalid" };
  const staff = roleAtLeast(user.role, "editor");
  const done = await removeComment({ id: user.id, staff }, id);
  if (!done) return { error: "forbidden" };
  if (done === "hidden") await logActivity(user.id, "comment.hide", { type: "comment", id });
  return { ok: true };
}

/** Admin moderation (bulk): hide, show, or dismiss the reports on comments. */
export async function moderateComments(ids: string[], status: "visible" | "hidden" | "dismiss"): Promise<ActionState> {
  const me = await actionUser("editor");
  const valid = ids.filter((i) => Id.safeParse(i).success).slice(0, 200);
  if (!valid.length || !["visible", "hidden", "dismiss"].includes(status)) return { error: "invalid" };
  if (status === "dismiss") await dismissReports(valid);
  else await setCommentStatus(valid, status);
  const action = status === "dismiss" ? "comment.dismiss_reports" : `comment.${status === "hidden" ? "hide" : "show"}`;
  await logActivity(me.id, action, { type: "comment", id: valid[0] }, { count: valid.length });
  revalidatePath("/[lang]/admin/comments", "page");
  return { ok: true };
}

export async function reactToComment(id: string, kind: string | null): Promise<{ ok: true; total: number; top: Reaction[]; mine: Reaction | null } | { ok?: false; error: string }> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(id).success || (kind !== null && !isReaction(kind))) return { error: "invalid" };
  const res = await setCommentReaction(user.id, id, kind);
  return res ? { ok: true, ...res } : { error: "not_found" };
}

export async function react(articleId: string, kind: string | null): Promise<{ error?: string; summary?: ReactionSummary }> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(articleId).success || (kind !== null && !isReaction(kind))) return { error: "invalid" };
  await setReaction(articleId, user.id, kind);
  return { summary: await reactionSummary(articleId, user.id) };
}

export async function bookmark(articleId: string): Promise<{ error?: string; saved?: boolean }> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(articleId).success) return { error: "invalid" };
  return { saved: await toggleBookmark(articleId, user.id) };
}

export async function readAllNotifications(): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  await markAllRead(user.id);
  return { ok: true };
}

/** Mark one notification read (when opened). */
export async function updateNotification(op: "read", id: string): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (op !== "read" || !Id.safeParse(id).success) return { error: "invalid" };
  await markRead(user.id, id);
  return { ok: true };
}

/** Move the chosen notifications (one or several) to the person's Trash. */
export async function deleteNotifications(ids: string[]): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  const parsed = z.array(Id).min(1).max(200).safeParse(ids);
  if (!parsed.success) return { error: "invalid" };
  await removeNotifications(user.id, parsed.data);
  return { ok: true };
}
