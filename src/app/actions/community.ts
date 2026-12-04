"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { ActionError, actionUser, type ActionState } from "@/lib/auth/action";
import { roleAtLeast, type SessionUser } from "@/lib/auth/session";
import { addComment, CommentBody, editComment, removeComment, setCommentStatus } from "@/lib/community/comments";
import { markAllRead } from "@/lib/community/notify";
import { isReaction } from "@/lib/community/reaction-kinds";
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

const errors: Record<string, string> = {
  rate_limited: "একটু ধীরে — কিছুক্ষণ পরে আবার মন্তব্য করুন।",
  duplicate: "এই মন্তব্যটি আগেই পাঠানো হয়েছে।",
  not_found: "লেখাটি পাওয়া যায়নি।",
  invalid_parent: "যে মন্তব্যের উত্তর দিচ্ছেন সেটি আর নেই।",
};

export async function postComment(articleId: string, body: string, parentId: string | null, locale: string): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(articleId).success || (parentId && !Id.safeParse(parentId).success)) return { error: "invalid" };
  const parsed = CommentBody.safeParse(body);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const res = await addComment(user, articleId, parsed.data, parentId, locale === "en" ? "en" : "bn");
  if (!res.ok) return { error: errors[res.error] ?? res.error };
  revalidatePath("/[lang]/[section]/[category]/[slug]", "page");
  return { ok: true, id: res.id };
}

export async function updateComment(id: string, body: string): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  const parsed = CommentBody.safeParse(body);
  if (!Id.safeParse(id).success) return { error: "invalid" };
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await editComment(user.id, id, parsed.data))) return { error: "এই মন্তব্য আর সম্পাদনা করা যাবে না।" };
  revalidatePath("/[lang]/[section]/[category]/[slug]", "page");
  return { ok: true };
}

export async function deleteComment(id: string): Promise<ActionState> {
  const user = await signedIn();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(id).success) return { error: "invalid" };
  const staff = roleAtLeast(user.role, "editor");
  const done = await removeComment({ id: user.id, staff }, id);
  if (!done) return { error: "forbidden" };
  if (done === "hidden") await logActivity(user.id, "comment.hide", { type: "comment", id });
  revalidatePath("/[lang]/[section]/[category]/[slug]", "page");
  return { ok: true };
}

/** Admin moderation (bulk). */
export async function moderateComments(ids: string[], status: "visible" | "hidden"): Promise<ActionState> {
  const me = await actionUser("editor");
  const valid = ids.filter((i) => Id.safeParse(i).success).slice(0, 200);
  if (!valid.length || (status !== "visible" && status !== "hidden")) return { error: "invalid" };
  await setCommentStatus(valid, status);
  await logActivity(me.id, `comment.${status === "hidden" ? "hide" : "show"}`, { type: "comment", id: valid[0] }, { count: valid.length });
  revalidatePath("/[lang]/admin/comments", "page");
  return { ok: true };
}

/** Sets the viewer's reaction on an article (null removes it) and returns the fresh summary. */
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
