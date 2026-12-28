import "server-only";

import { and, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { after } from "next/server";

import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { addUnread, setUnread } from "@/lib/counters/user-state";
import { emailNotification, getPrefs } from "@/lib/notifications";
import { resolvePrefs, wants } from "@/lib/notifications/prefs";
import { sendPush } from "@/lib/push";

export type NotificationKind = "comment_reply" | "result_ready" | "message" | "system" | "reminder" | "quote";

/** Run after the response when possible (push sends shouldn't hold up the action). */
function later(fn: () => Promise<unknown>) {
  try {
    after(fn);
  } catch {
    void fn();
  }
}

/**
 * Best-effort: a failed notification never breaks the action that caused it.
 * Follows the person's preferences (lib/notifications): the bell, an e-mail, both or neither.
 * The bell updates live in open tabs; when no tab is open, a browser push goes out instead.
 * Messages never e-mail (push and the bell are enough, and cost nothing); `email: false` does the same for others.
 * `href` is locale-free ("/messages/…"): the bell and the e-mail add the language.
 * E-mails are English only: `email` carries the English title (and body) when `title` is Bengali.
 */
export async function notify(
  userId: string,
  n: { kind: NotificationKind; title: string; body?: string | null; href?: string | null; email?: { title: string; body?: string | null } },
  opts: { push?: boolean; email?: boolean } = {},
) {
  try {
    const prefs = await getPrefs(userId).catch(() => resolvePrefs(null));
    let id: string | undefined;
    if (wants(prefs, n.kind, "app")) {
      const [row] = await db
        .insert(notifications)
        .values({ userId, kind: n.kind, title: n.title.slice(0, 200), body: n.body?.slice(0, 300) ?? null, href: n.href ?? null })
        .returning({ id: notifications.id });
      id = row?.id;
      const tabs = await addUnread(userId, 1, { title: n.title, body: n.body ?? null, href: n.href ?? null });
      if (opts.push !== false && !tabs) later(() => sendPush(userId, { title: n.title, body: n.body, url: n.href ?? "/", tag: n.kind }));
    }
    if (n.kind === "message" || opts.email === false) return;
    await emailNotification(userId, prefs, { ...n, id }).catch((err: unknown) => console.warn("[notify:email]", err instanceof Error ? err.message : err));
  } catch (err) {
    console.warn("[notify]", err instanceof Error ? err.message : err);
  }
}

export async function unreadCount(userId: string): Promise<number> {
  try {
    const [{ n }] = await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt), isNull(notifications.deletedAt)));
    return n;
  } catch {
    return 0;
  }
}

export function listNotifications(userId: string, limit = 30) {
  return db.select().from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.deletedAt))).orderBy(desc(notifications.createdAt)).limit(limit);
}

export async function markAllRead(userId: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt), isNull(notifications.deletedAt)));
  await setUnread(userId, 0);
}

export async function markRead(userId: string, id: string) {
  const done = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), eq(notifications.id, id), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  await addUnread(userId, -done.length);
}

/**
 * Move the chosen notifications to the person's Trash (a deleted one counts as read, so the bell
 * number drops). They come back from the Trash read, and are erased after 30 days.
 */
export async function removeNotifications(userId: string, ids: string[]) {
  if (!ids.length) return 0;
  const gone = await db
    .update(notifications)
    .set({ deletedAt: new Date(), readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.userId, userId), inArray(notifications.id, ids.slice(0, 200)), isNull(notifications.deletedAt)))
    .returning({ id: notifications.id });
  const unread = await unreadCount(userId);
  await setUnread(userId, unread);
  return gone.length;
}
