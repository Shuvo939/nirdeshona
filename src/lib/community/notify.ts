import "server-only";

import { and, count, desc, eq, isNotNull, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";

export type NotificationKind = "comment_reply" | "result_ready" | "message" | "system";

/** Best-effort: a failed notification never breaks the action that caused it. */
export async function notify(userId: string, n: { kind: NotificationKind; title: string; body?: string | null; href?: string | null }) {
  try {
    await db.insert(notifications).values({ userId, kind: n.kind, title: n.title.slice(0, 200), body: n.body?.slice(0, 300) ?? null, href: n.href ?? null });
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
}

export async function markRead(userId: string, id: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), eq(notifications.id, id), isNull(notifications.readAt)));
}

export async function removeNotification(userId: string, id: string) {
  await db.delete(notifications).where(and(eq(notifications.userId, userId), eq(notifications.id, id)));
}

/** Delete everything already read. */
export async function clearRead(userId: string) {
  await db.delete(notifications).where(and(eq(notifications.userId, userId), isNotNull(notifications.readAt)));
}
