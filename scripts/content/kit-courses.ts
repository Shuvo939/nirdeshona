/*
 * Keeps the rows of the built-in courses in step with their lessons in code (src/lib/ict, src/lib/eng2, src/lib/eng1). Runs with the content
 * seed on every deploy. The course row is created once and then left to the admin (status, access,
 * price, Pro tools, cover); modules and lessons follow the code (title, minutes, order) but keep
 * their admin settings (pro, preview). A lesson removed from the code stays, so progress is kept.
 */
import { createHash } from "node:crypto";

import { and, eq, isNotNull, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../src/lib/db/schema";
import { eng1CourseRow, eng1LessonRows, eng1ModuleRows } from "../../src/lib/eng1/course-rows";
import { eng2CourseRow, eng2LessonRows, eng2ModuleRows } from "../../src/lib/eng2/course-rows";
import { ictCourseRow, ictLessonRows, ictModuleRows } from "../../src/lib/ict/course-rows";

type DB = PostgresJsDatabase<typeof s>;

type Built = {
  row: typeof ictCourseRow;
  subject: string;
  /**
   * A new row's status and front-page place; afterwards they are the admin's. The status alone decides where a course is
   * seen: a published one is on the course page under its class, in the sitemap and in search by itself; a draft nowhere.
   */
  start: { status: "draft" | "published"; featured: boolean };
  modules: { builtinKey: string; title: string; sort: number }[];
  lessons: { builtinKey: string; moduleKey: string; title: string; minutes: number; sort: number; body: string }[];
};

export const syncIctCourse = (db: DB, ownerId: string | null) => sync(db, ownerId, { row: ictCourseRow, subject: "ict", start: { status: "published", featured: true }, modules: ictModuleRows(), lessons: ictLessonRows() });

export const syncEnglishCourse = (db: DB, ownerId: string | null) => sync(db, ownerId, { row: eng2CourseRow, subject: "english", start: { status: "published", featured: false }, modules: eng2ModuleRows(), lessons: eng2LessonRows() });

/** Published when every lesson, set and model test was there (docs/EXAMS.md 3.3). */
export const syncEnglishFirstCourse = (db: DB, ownerId: string | null) => sync(db, ownerId, { row: eng1CourseRow, subject: "english", start: { status: "published", featured: false }, modules: eng1ModuleRows(), lessons: eng1LessonRows() });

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

  // Read once, write only what differs, in batches: a deploy that changes one lesson writes one row.
  const [haveMods, haveLessons] = await Promise.all([
    db.select({ id: s.courseModules.id, key: s.courseModules.builtinKey, title: s.courseModules.title, sort: s.courseModules.sort }).from(s.courseModules).where(and(eq(s.courseModules.courseId, courseId), isNotNull(s.courseModules.builtinKey))),
    db
      .select({ key: s.courseLessons.builtinKey, moduleId: s.courseLessons.moduleId, title: s.courseLessons.title, minutes: s.courseLessons.minutes, sort: s.courseLessons.sort, body: sql<string>`md5(${s.courseLessons.body})` })
      .from(s.courseLessons)
      .where(and(eq(s.courseLessons.courseId, courseId), isNotNull(s.courseLessons.builtinKey))),
  ]);
  const modNow = new Map(haveMods.map((m) => [m.key, m]));
  const newMods = b.modules.filter((m) => modNow.get(m.builtinKey)?.title !== m.title || modNow.get(m.builtinKey)?.sort !== m.sort);
  const mods = new Map(haveMods.map((m) => [m.key!, m.id]));
  if (newMods.length) {
    const rows = await db
      .insert(s.courseModules)
      .values(newMods.map((m) => ({ courseId, builtinKey: m.builtinKey, title: m.title, sort: m.sort })))
      .onConflictDoUpdate({ target: [s.courseModules.courseId, s.courseModules.builtinKey], set: { title: sql`excluded.title`, sort: sql`excluded.sort` } })
      .returning({ id: s.courseModules.id, key: s.courseModules.builtinKey });
    for (const r of rows) mods.set(r.key!, r.id);
  }
  const lessonNow = new Map(haveLessons.map((l) => [l.key, l]));
  const changed = b.lessons
    .map((l) => ({ courseId, moduleId: mods.get(l.moduleKey)!, builtinKey: l.builtinKey, title: l.title, kind: "text" as const, body: l.body, minutes: l.minutes, sort: l.sort }))
    .filter((l) => {
      const h = lessonNow.get(l.builtinKey);
      return !h || h.moduleId !== l.moduleId || h.title !== l.title || h.minutes !== l.minutes || h.sort !== l.sort || h.body !== createHash("md5").update(l.body).digest("hex");
    });
  for (let i = 0; i < changed.length; i += 100)
    await db
      .insert(s.courseLessons)
      .values(changed.slice(i, i + 100))
      .onConflictDoUpdate({
        target: [s.courseLessons.courseId, s.courseLessons.builtinKey],
        set: { moduleId: sql`excluded.module_id`, title: sql`excluded.title`, body: sql`excluded.body`, minutes: sql`excluded.minutes`, sort: sql`excluded.sort` },
      });
  console.log(`✓ ${b.row.slug} in step (${b.modules.length} modules, ${b.lessons.length} lessons; ${newMods.length + changed.length} rows written)`);
}
