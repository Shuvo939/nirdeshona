import "server-only";

import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";

import { coachStats } from "@/lib/coach";
import { db } from "@/lib/db";
import { courses, enrollments, examAttempts, levels, subjects } from "@/lib/db/schema";
import { myClass } from "@/lib/prefs";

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

export async function mineOf(userId: string) {
  const [cls, stats, running, exam] = await Promise.all([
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
    examUntil(userId),
  ]);
  const weak = (stats?.weak ?? []).slice(0, 5);
  const ids = [...new Set(weak.map((w) => w.subjectId))];
  const names = ids.length ? await db.select({ id: subjects.id, slug: subjects.slug, level: levels.slug }).from(subjects).innerJoin(levels, eq(levels.id, subjects.levelId)).where(inArray(subjects.id, ids)) : [];
  return {
    level: cls?.level ?? null,
    group: cls?.group ?? null,
    subjects: cls?.subjects ?? [],
    weak: weak.flatMap((w) => {
      const s = names.find((x) => x.id === w.subjectId);
      return s ? [{ level: s.level, subject: s.slug, chapter: w.chapterId ?? null }] : [];
    }),
    courses: running.flatMap((c) => (c.builtin === "ict" ? [{ level: "hsc", subject: "ict" }] : c.builtin === "eng2" || c.builtin === "eng1" ? [{ level: "hsc", subject: "english" }] : c.subject ? [{ level: c.level, subject: c.subject }] : [])),
    examUntil: exam,
  };
}
