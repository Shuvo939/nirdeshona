import "server-only";

import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";

import { coachStats } from "@/lib/coach";
import { kitSubject } from "@/lib/course-kit/kit";
import { db } from "@/lib/db";
import { courses, enrollments, examAttempts, levels, subjects } from "@/lib/db/schema";
import { stuckOf } from "@/lib/feed/activity";
import { learnsFrom } from "@/lib/feed/learn";
import { myClass } from "@/lib/prefs";

import { subjectOfStuck } from "./chat-signals";
import { readStyle } from "./style";

/*
 * What decides which public files a member's browser loads (lib/help/shard-rules.ts): class, group, chosen
 * subjects, weak chapters, running courses. Slugs only: no name, no marks. It goes to that member's own browser
 * and nowhere else, never into a public file.
 */

/** Until when an exam of theirs runs (ms), or null. */
export async function examUntil(userId: string): Promise<number | null> {
  const [row] = await db
    .select({ at: examAttempts.expiresAt })
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress"), gt(examAttempts.expiresAt, new Date())))
    .orderBy(desc(examAttempts.expiresAt))
    .limit(1);
  return row?.at.getTime() ?? null;
}

/** Asked for every few minutes: whether an exam runs, and how they like her answers (changed on another device, perhaps). One read. */
export async function lightOf(userId: string) {
  const [row] = await db.execute<{ at: string | null; style: unknown }>(sql`
    select (select max(expires_at) from exam_attempts where user_id = ${userId} and status = 'in_progress' and expires_at > now()) as at,
           (select prefs->'disha' from profiles where user_id = ${userId}) as style`);
  return { examUntil: row?.at ? new Date(row.at).getTime() : null, style: readStyle(row?.style) };
}

export async function mineOf(userId: string) {
  const [cls, stats, running, light, stuck] = await Promise.all([
    myClass(userId),
    coachStats(userId, "bn").catch(() => null),
    db
      .select({ level: levels.slug, subject: subjects.slug, builtin: courses.builtin })
      .from(enrollments)
      .innerJoin(courses, eq(courses.id, enrollments.courseId))
      .leftJoin(levels, eq(levels.id, courses.levelId))
      .leftJoin(subjects, eq(subjects.id, courses.subjectId))
      .where(and(eq(enrollments.userId, userId), isNull(enrollments.completedAt)))
      .orderBy(sql`coalesce(${enrollments.lastSeenAt}, ${enrollments.enrolledAt}) desc`)
      .limit(5),
    lightOf(userId),
    learnsFrom(userId).then((on) => (on ? stuckOf(userId) : [])).catch(() => [] as string[]),
  ]);
  const weak = (stats?.weak ?? []).slice(0, 5);
  const ids = [...new Set(weak.map((w) => w.subjectId))];
  const names = ids.length ? await db.select({ id: subjects.id, slug: subjects.slug, level: levels.slug }).from(subjects).innerJoin(levels, eq(levels.id, subjects.levelId)).where(inArray(subjects.id, ids)) : [];
  return {
    level: cls?.level ?? null,
    group: cls?.group ?? null,
    subjects: cls?.subjects ?? [],
    weak: [...weak.flatMap((w) => {
      const s = names.find((x) => x.id === w.subjectId);
      return s ? [{ level: s.level, subject: s.slug, chapter: w.chapterId ?? null }] : [];
    }), ...stuck.slice(0, 3).map((k) => ({ level: null, subject: subjectOfStuck(k), chapter: null }))],
    courses: running.flatMap((c) => (kitSubject(c.builtin) ? [{ level: "hsc", subject: kitSubject(c.builtin)! }] : c.subject ? [{ level: c.level, subject: c.subject }] : [])),
    ...light,
  };
}
