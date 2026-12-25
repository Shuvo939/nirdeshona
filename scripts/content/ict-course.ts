/*
 * Keeps the HSC ICT course rows in step with the lessons in code (src/lib/ict). Runs with the content
 * seed on every deploy. The course row is created once and then left to the admin (status, access,
 * price, Pro tools, cover); modules and lessons follow the code (title, minutes, order) but keep
 * their admin settings (pro, preview). A lesson removed from the code stays, so progress is kept.
 */
import { and, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../src/lib/db/schema";
import { ICT_BUILTIN, ictCourseRow, ictLessonRows, ictModuleRows } from "../../src/lib/ict/course-rows";

type DB = PostgresJsDatabase<typeof s>;

export async function syncIctCourse(db: DB, ownerId: string | null) {
  let [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, ICT_BUILTIN));
  if (!course) {
    const [lvl] = await db.select({ id: s.levels.id }).from(s.levels).where(eq(s.levels.slug, "hsc"));
    const [sub] = lvl ? await db.select({ id: s.subjects.id }).from(s.subjects).where(and(eq(s.subjects.levelId, lvl.id), eq(s.subjects.slug, "ict"))) : [];
    [course] = await db
      .insert(s.courses)
      .values({
        ...ictCourseRow,
        levelId: lvl?.id ?? null,
        subjectId: sub?.id ?? null,
        status: "published",
        access: "free",
        featured: true,
        certificate: true,
        instructorId: ownerId,
        instructorName: "নির্দেশনা টিম",
        createdBy: ownerId,
        publishedAt: new Date(),
      })
      .onConflictDoNothing()
      .returning({ id: s.courses.id });
    if (!course) [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, ICT_BUILTIN));
    if (!course) throw new Error("ict course: could not create");
  }
  const courseId = course.id;

  const mods = new Map<string, string>();
  for (const m of ictModuleRows()) {
    const [row] = await db
      .insert(s.courseModules)
      .values({ courseId, builtinKey: m.builtinKey, title: m.title, sort: m.sort })
      .onConflictDoUpdate({ target: [s.courseModules.courseId, s.courseModules.builtinKey], set: { title: m.title, sort: m.sort } })
      .returning({ id: s.courseModules.id });
    mods.set(m.builtinKey, row.id);
  }
  let n = 0;
  for (const l of ictLessonRows()) {
    const moduleId = mods.get(l.moduleKey)!;
    await db
      .insert(s.courseLessons)
      .values({ courseId, moduleId, builtinKey: l.builtinKey, title: l.title, kind: "text", body: l.body, minutes: l.minutes, sort: l.sort })
      .onConflictDoUpdate({ target: [s.courseLessons.courseId, s.courseLessons.builtinKey], set: { moduleId, title: l.title, body: l.body, minutes: l.minutes, sort: l.sort } });
    n++;
  }
  console.log(`✓ HSC ICT course in step (${mods.size} modules, ${n} lessons)`);
}
