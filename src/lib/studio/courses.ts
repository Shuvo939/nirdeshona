import "server-only";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { canEditCourse } from "@/lib/auth/ownership";
import type { SessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { courseLessons, courses, enrollments, exams } from "@/lib/db/schema";

/*
 * Studio's course reads. Changes go through app/actions/course-admin.ts (the same actions as the
 * console), which check ownership on every call; these reads only decide what the pages show.
 */

type Who = Pick<SessionUser, "id" | "role" | "instructorOnly">;

/** My courses (made by me or taught by me), archived ones last, with lessons and learners. */
export async function myCourses(userId: string) {
  const rows = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      locale: courses.locale,
      title: courses.title,
      status: courses.status,
      updatedAt: courses.updatedAt,
      lessons: sql<number>`(select count(*)::int from ${courseLessons} l where l.course_id = ${courses.id})`,
      minutes: sql<number>`(select coalesce(sum(l.minutes), 0)::int from ${courseLessons} l where l.course_id = ${courses.id})`,
    })
    .from(courses)
    .where(sql`(${courses.createdBy} = ${userId} or ${courses.instructorId} = ${userId})`)
    .orderBy(sql`${courses.status} = 'archived'`, desc(courses.updatedAt))
    .limit(100);
  const ids = rows.map((r) => r.id);
  const enrol = ids.length
    ? await db
        .select({ courseId: enrollments.courseId, n: sql<number>`count(*)::int`, done: sql<number>`count(${enrollments.completedAt})::int` })
        .from(enrollments)
        .where(inArray(enrollments.courseId, ids))
        .groupBy(enrollments.courseId)
    : [];
  const by = new Map(enrol.map((e) => [e.courseId, e]));
  return rows.map((r) => ({ ...r, students: by.get(r.id)?.n ?? 0, finished: by.get(r.id)?.done ?? 0 }));
}

/** One course for its editor, or null when it isn't mine (the page says not found). */
export async function studioCourse(user: Who, id: string) {
  if (!(await canEditCourse(user, id))) return null;
  const { getCourseAdmin } = await import("@/lib/admin/queries");
  return getCourseAdmin(id);
}

/** One lesson of a course I may edit. */
export async function studioLesson(user: Who, courseId: string, lessonId: string) {
  if (!(await canEditCourse(user, courseId))) return null;
  const [row] = await db.select().from(courseLessons).where(and(eq(courseLessons.id, lessonId), eq(courseLessons.courseId, courseId)));
  return row ?? null;
}

/** Exams a quiz lesson may use: an instructor's own; staff pick from every public exam. */
export async function quizExamsFor(user: Who) {
  return db
    .select({ id: exams.id, title: exams.title, status: exams.status })
    .from(exams)
    .where(and(eq(exams.custom, false), user.instructorOnly ? eq(exams.createdBy, user.id) : undefined))
    .orderBy(asc(exams.title))
    .limit(500);
}
