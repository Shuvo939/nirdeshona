import "server-only";

import { and, count, desc, eq, isNotNull, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { addUnread, setUnread } from "@/lib/counters/user-state";
import { emailNotification, getPrefs } from "@/lib/notifications";
import { resolvePrefs, wants } from "@/lib/notifications/prefs";

export type NotificationKind = "comment_reply" | "result_ready" | "message" | "system" | "reminder";

/**
 * Best-effort: a failed notification never breaks the action that caused it.
 * Follows the person's preferences (lib/notifications): the bell, an e-mail, both or neither.
 */
export async function notify(userId: string, n: { kind: NotificationKind; title: string; body?: string | null; href?: string | null }) {
  try {
    const prefs = await getPrefs(userId).catch(() => resolvePrefs(null));
    let id: string | undefined;
    if (wants(prefs, n.kind, "app")) {
      const [row] = await db
        .insert(notifications)
        .values({ userId, kind: n.kind, title: n.title.slice(0, 200), body: n.body?.slice(0, 300) ?? null, href: n.href ?? null })
        .returning({ id: notifications.id });
      id = row?.id;
      await addUnread(userId, 1);
    }
    await emailNotification(userId, prefs, { ...n, id }).catch((err: unknown) => console.warn("[notify:email]", err instanceof Error ? err.message : err));
  } catch (err) {
    console.warn("[notify]", err instanceof Error ? err.message : err);
  }
}

export async function unreadCount(userId: string): Promise<number> {
  try {
    const [{ n }] = await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return n;
  } catch {
    return 0;
  }
}

export function listNotifications(userId: string, limit = 30) {
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit);
}

export async function markAllRead(userId: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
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

export async function removeNotification(userId: string, id: string) {
  const gone = await db.delete(notifications).where(and(eq(notifications.userId, userId), eq(notifications.id, id))).returning({ readAt: notifications.readAt });
  await addUnread(userId, -gone.filter((g) => !g.readAt).length);
}

/** Delete everything already read. */
export async function clearRead(userId: string) {
  await db.delete(notifications).where(and(eq(notifications.userId, userId), isNotNull(notifications.readAt)));
}
