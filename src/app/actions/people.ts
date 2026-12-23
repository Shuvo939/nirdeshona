"use server";

import { z } from "zod";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { memberPosts } from "@/lib/feed/mixed";
import { rateLimited } from "@/lib/edge";
import { followCounts, followedIds, isFollowingUser, toggleFollowUser, threadLikers } from "@/lib/people/follows";

const Id = z.string().min(1).max(64);

/** The follow button's state for this viewer (pages are cached for everyone, so it is read in the browser). */
export async function followState(userId: string): Promise<{ following: boolean; followers: number; me: boolean }> {
  if (!Id.safeParse(userId).success) return { following: false, followers: 0, me: false };
  const u = await getSessionUser();
  const [counts, following] = await Promise.all([followCounts(userId), u && u.id !== userId ? isFollowingUser(u.id, userId) : false]);
  return { following, followers: counts.followers, me: u?.id === userId };
}

/** Follow or unfollow a person. */
export async function followUser(userId: string): Promise<{ ok: boolean; following?: boolean; login?: boolean; error?: string }> {
  const u = await getSessionUser();
  if (!u) return { ok: false, login: true };
  if (!Id.safeParse(userId).success) return { ok: false, error: "invalid" };
  if (await rateLimited("normal", `follow:${u.id}`)) return { ok: false, error: "rate" };
  const r = await toggleFollowUser({ id: u.id, name: u.name, username: u.username }, userId);
  return r.ok ? { ok: true, following: r.following } : { ok: false, error: r.error };
}

/** Everyone the signed-in reader follows (one call per page; cards use it for their "Follow" link). */
export async function myFollowing(): Promise<string[]> {
  const u = await getSessionUser();
  return u ? followedIds(u.id) : [];
}

/** Who liked a post (the like count on a card opens this list). */
export async function postLikers(threadId: string) {
  if (!z.string().uuid().safeParse(threadId).success) return [];
  return threadLikers(threadId);
}

/** The next page of a member's posts (infinite scroll on /u/<name>/posts), older than `before`. */
export async function moreMemberPosts(userId: string, before: string, locale: string) {
  if (!z.string().min(1).max(64).safeParse(userId).success) return [];
  const t = new Date(before);
  if (Number.isNaN(t.getTime())) return [];
  const viewer = await getSessionUser();
  return memberPosts(userId, viewer ? { id: viewer.id, staff: roleAtLeast(viewer.role, "teacher") } : null, locale === "en" ? "en" : "bn", 10, t).catch(() => []);
}
