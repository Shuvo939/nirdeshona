/*
 * Keeps the rows of the built-in courses in step with their lessons in code (src/lib/ict, src/lib/eng2). Runs with the content
 * seed on every deploy. The course row is created once and then left to the admin (status, access,
 * price, Pro tools, cover); modules and lessons follow the code (title, minutes, order) but keep
 * their admin settings (pro, preview). A lesson removed from the code stays, so progress is kept.
 */
import { and, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../src/lib/db/schema";
import { eng2CourseRow, eng2LessonRows, eng2ModuleRows } from "../../src/lib/eng2/course-rows";
import { ictCourseRow, ictLessonRows, ictModuleRows } from "../../src/lib/ict/course-rows";

type DB = PostgresJsDatabase<typeof s>;

type Built = {
  row: typeof ictCourseRow;
  subject: string;
  /** Status and front-page place of a new row; afterwards they are the admin's. */
  start: { status: "draft" | "published"; featured: boolean };
  modules: { builtinKey: string; title: string; sort: number }[];
  lessons: { builtinKey: string; moduleKey: string; title: string; minutes: number; sort: number; body: string }[];
};

export const syncIctCourse = (db: DB, ownerId: string | null) => sync(db, ownerId, { row: ictCourseRow, subject: "ict", start: { status: "published", featured: true }, modules: ictModuleRows(), lessons: ictLessonRows() });

/** Starts as a draft: Shuvo publishes it and sets its price in the admin (docs/ENGLISH2.md). */
export const syncEnglishCourse = (db: DB, ownerId: string | null) => sync(db, ownerId, { row: eng2CourseRow, subject: "english", start: { status: "draft", featured: false }, modules: eng2ModuleRows(), lessons: eng2LessonRows() });

async function sync(db: DB, ownerId: string | null, b: Built) {
  let [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, b.row.builtin));
  if (!course) {
    const [lvl] = await db.select({ id: s.levels.id }).from(s.levels).where(eq(s.levels.slug, "hsc"));
    const [sub] = lvl ? await db.select({ id: s.subjects.id }).from(s.subjects).where(and(eq(s.subjects.levelId, lvl.id), eq(s.subjects.slug, b.subject))) : [];
    [course] = await db
      .insert(s.courses)
      .values({
        ...b.row,
        levelId: lvl?.id ?? null,
        subjectId: sub?.id ?? null,
        ...b.start,
        access: "free",
        certificate: true,
        instructorId: ownerId,
        instructorName: "নির্দেশনা টিম",
        createdBy: ownerId,
        publishedAt: b.start.status === "published" ? new Date() : null,
      })
      .onConflictDoNothing()
      .returning({ id: s.courses.id });
    if (!course) [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, b.row.builtin));
    if (!course) throw new Error(`${b.row.slug}: could not create`);
  }
  const courseId = course.id;

  const mods = new Map<string, string>();
  for (const m of b.modules) {
    const [row] = await db
      .insert(s.courseModules)
      .values({ courseId, builtinKey: m.builtinKey, title: m.title, sort: m.sort })
      .onConflictDoUpdate({ target: [s.courseModules.courseId, s.courseModules.builtinKey], set: { title: m.title, sort: m.sort } })
      .returning({ id: s.courseModules.id });
    mods.set(m.builtinKey, row.id);
  }
  let n = 0;
  for (const l of b.lessons) {
    const moduleId = mods.get(l.moduleKey)!;
    await db
      .insert(s.courseLessons)
      .values({ courseId, moduleId, builtinKey: l.builtinKey, title: l.title, kind: "text", body: l.body, minutes: l.minutes, sort: l.sort })
      .onConflictDoUpdate({ target: [s.courseLessons.courseId, s.courseLessons.builtinKey], set: { moduleId, title: l.title, body: l.body, minutes: l.minutes, sort: l.sort } });
    n++;
  }
  console.log(`✓ ${b.row.slug} in step (${mods.size} modules, ${n} lessons)`);
}
