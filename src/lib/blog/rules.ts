/*
 * Blog rules in one place (pure, tested). Who may write, who may edit which post, what a
 * writer's "send" does, and how a republished source is credited.
 *
 *   member ──apply──► application (pending) ──editor──► approved writer (users.writer_since)
 *   writer: draft ──submit──► review ──editor publishes──► published
 *                                  └──editor sends back (note)──► draft
 *   staff (editor+): draft ──publish──► published (no review)
 */

import { roleAtLeast, type Role } from "@/lib/auth/roles";

export const BLOG_SECTION = "blog";

/** Folder in R2 for blog images (cover and inline); writers may upload here. */
export const BLOG_UPLOAD_FOLDER = "blog";

export type Writer = { role: Role; writerSince: Date | string | null };

/** Editors and above write without applying; members need an approved application. */
export function canWrite(u: Writer | null | undefined): boolean {
  if (!u) return false;
  return roleAtLeast(u.role, "editor") || !!u.writerSince;
}

/** Staff publish directly; approved writers send each post to an editor. */
export function publishesDirectly(u: Writer): boolean {
  return roleAtLeast(u.role, "editor");
}

export type PostState = { authorId: string | null; status: string };

/**
 * A writer edits only their own post, and only while it is a draft or waiting for review
 * (editing it in review keeps it in review). Once published, changes go through an editor.
 * Staff may edit any blog post.
 */
export function canEditPost(u: Writer & { id: string }, post: PostState): boolean {
  if (roleAtLeast(u.role, "editor")) return true;
  return post.authorId === u.id && (post.status === "draft" || post.status === "review");
}

/** Status after the writer presses the main button ("send for review" / "publish"). */
export function statusOnSubmit(u: Writer): "review" | "published" {
  return publishesDirectly(u) ? "published" : "review";
}

/** A member may apply when they aren't a writer yet and have no application waiting. */
export function canApply(u: Writer | null, latest: { status: string } | null): boolean {
  if (!u || canWrite(u)) return false;
  return latest?.status !== "pending";
}

/** Only http(s) links are accepted as a source; anything else is dropped. */
export function cleanSourceUrl(raw: string | null | undefined): string | null {
  const v = raw?.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** A short label for a source link when no name was given ("facebook.com"). */
export function sourceLabel(name: string | null | undefined, url: string | null | undefined): string | null {
  if (name?.trim()) return name.trim();
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\.|^m\./, "");
  } catch {
    return null;
  }
}

/** Slug that doesn't clash: `base`, then `base-2`, `base-3` … (`taken` holds slugs already used). */
export function freeSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let i = 2; i < 1000; i++) if (!used.has(`${base}-${i}`)) return `${base}-${i}`;
  return `${base}-${Date.now().toString(36)}`;
}
