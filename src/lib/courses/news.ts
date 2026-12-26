import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";
import { after } from "next/server";

import { addUnread } from "@/lib/counters/user-state";
import { db } from "@/lib/db";
import { courseAnnouncements, courses, enrollments, notificationPrefs, notifications, users } from "@/lib/db/schema";
import { clearShared, shared } from "@/lib/shared-cache";

import { builtinHome } from "./builtin-home";

/*
 * Course announcements: news from the course team to its learners. Everyone reads one shared copy
 * (lib/shared-cache); it is cleared the moment an announcement is written, changed or removed,
 * so the database is asked only after a change.
 */

export type Announcement = { id: string; title: string; body: string; pinned: boolean; by: string | null; createdAt: string; updatedAt: string };

const tag = (courseId: string) => `course-news:${courseId}`;
/** The bell is rung for at most this many learners (the most recently active); everyone sees the dot in the course. */
export const BELL_MAX = 800;

async function read(courseId: string) {
  const rows = await db
    .select({ id: courseAnnouncements.id, title: courseAnnouncements.title, body: courseAnnouncements.body, pinned: courseAnnouncements.pinned, by: users.name, created: courseAnnouncements.createdAt, updated: courseAnnouncements.updatedAt })
    .from(courseAnnouncements)
    .leftJoin(users, eq(users.id, courseAnnouncements.createdBy))
    .where(eq(courseAnnouncements.courseId, courseId))
    .orderBy(desc(courseAnnouncements.pinned), desc(courseAnnouncements.createdAt))
    .limit(200);
  return rows.map(({ created, updated, ...r }) => ({ ...r, on: created.toISOString(), changed: updated.toISOString() }));
}

/** Pinned first, then newest. */
export async function courseNews(courseId: string): Promise<Announcement[]> {
  const rows = await shared("course-news", [tag(courseId)], 86_400, read)(courseId);
  return rows.map(({ on, changed, ...r }) => ({ ...r, createdAt: on, updatedAt: changed }));
}

/** Straight from the database (the editors' own list). */
export async function courseNewsFresh(courseId: string): Promise<Announcement[]> {
  return (await read(courseId)).map(({ on, changed, ...r }) => ({ ...r, createdAt: on, updatedAt: changed }));
}

/** When the newest announcement was posted (for the "new" dot), or null. */
export async function newestNews(courseId: string): Promise<string | null> {
  const rows = await courseNews(courseId);
  return rows.reduce<string | null>((m, r) => (!m || r.createdAt > m ? r.createdAt : m), null);
}

export async function saveNews(by: string, courseId: string, input: { id: string | null; title: string; body: string; pinned: boolean }): Promise<string | null> {
  const { id, ...values } = input;
  const [row] = id
    ? await db
        .update(courseAnnouncements)
        .set({ ...values, updatedAt: new Date() })
        .where(and(eq(courseAnnouncements.id, id), eq(courseAnnouncements.courseId, courseId)))
        .returning({ id: courseAnnouncements.id })
    : await db
        .insert(courseAnnouncements)
        .values({ ...values, courseId, createdBy: by })
        .returning({ id: courseAnnouncements.id });
  clearShared(tag(courseId));
  return row?.id ?? null;
}

export async function removeNews(courseId: string, id: string): Promise<boolean> {
  const gone = await db
    .delete(courseAnnouncements)
    .where(and(eq(courseAnnouncements.id, id), eq(courseAnnouncements.courseId, courseId)))
    .returning({ id: courseAnnouncements.id });
  clearShared(tag(courseId));
  return gone.length > 0;
}

/**
 * Ring the learners' bells once for an announcement: one insert for everyone, no e-mail and no
 * browser push (cost first). People who turned site news off are left out. Returns how many.
 */
export async function ringNews(courseId: string, id: string, exceptUser: string): Promise<number> {
  const [first] = await db
    .update(courseAnnouncements)
    .set({ notifiedAt: new Date() })
    .where(and(eq(courseAnnouncements.id, id), eq(courseAnnouncements.courseId, courseId), sql`${courseAnnouncements.notifiedAt} is null`))
    .returning({ title: courseAnnouncements.title });
  if (!first) return 0;
  const [c] = await db.select({ title: courses.title, slug: courses.slug, builtin: courses.builtin }).from(courses).where(eq(courses.id, courseId));
  if (!c) return 0;
  const to = await db
    .select({ userId: enrollments.userId })
    .from(enrollments)
    .innerJoin(users, eq(users.id, enrollments.userId))
    .leftJoin(notificationPrefs, eq(notificationPrefs.userId, enrollments.userId))
    .where(and(eq(enrollments.courseId, courseId), eq(users.banned, false), sql`${enrollments.userId} <> ${exceptUser}`, sql`coalesce(${notificationPrefs.channels}->'system'->>'app', 'true') <> 'false'`))
    .orderBy(sql`${enrollments.lastSeenAt} desc nulls last`)
    .limit(BELL_MAX);
  if (!to.length) return 0;
  const title = c.title.slice(0, 200);
  const href = `${builtinHome(c.builtin) ?? `/courses/${c.slug}`}#news`;
  await db.insert(notifications).values(to.map((r) => ({ userId: r.userId, kind: "system", title, body: first.title.slice(0, 300), href })));
  const count = async () => {
    for (let i = 0; i < to.length; i += 40) await Promise.all(to.slice(i, i + 40).map((r) => addUnread(r.userId, 1, { title, body: first.title, href })));
  };
  try {
    after(count);
  } catch {
    await count();
  }
  return to.length;
}
