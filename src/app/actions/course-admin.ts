"use server";

import { and, asc, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { ActionError, actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { courseCapacity } from "@/lib/auth/capacity";
import { canEditCourse, courseOfLesson, courseOfModule, NOT_YOURS } from "@/lib/auth/ownership";
import { db } from "@/lib/db";
import { courseLessons, courseModules, courseReviews, courses, enrollments, exams, media } from "@/lib/db/schema";
import { slugify } from "@/lib/slug";

/*
 * Course builder (teacher+): course details, modules and lessons.
 * A course with students is archived, never deleted.
 */

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));
const uuidOrNull = z
  .string()
  .optional()
  .transform((v) => (v ? v : null))
  .pipe(z.uuid().nullable());
const lines = (max: number) =>
  z
    .string()
    .max(4000)
    .optional()
    .transform((v) =>
      (v ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, max),
    );
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

function refresh() {
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
}

async function ownCourse(courseId: string) {
  const [c] = await db.select({ id: courses.id, slug: courses.slug, title: courses.title }).from(courses).where(eq(courses.id, courseId));
  if (!c) throw new ActionError("Course not found");
  return c;
}
async function touch(courseId: string) {
  await db.update(courses).set({ updatedAt: new Date() }).where(eq(courses.id, courseId));
}

/* ------------------------------------------------------------------ course */

const CourseInput = z.object({
  id: uuidOrNull,
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().max(80).optional(),
  locale: z.enum(["bn", "en"]),
  subtitle: opt(300),
  description: z.string().max(40000).optional().default(""),
  coverKey: opt(300),
  levelId: uuidOrNull,
  subjectId: uuidOrNull,
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  category: z.enum(["basic", "school", "hsc", "admission", "jobs", "skills"]).default("basic"),
  status: z.enum(["draft", "published", "archived"]),
  instructorName: opt(120),
  outcomes: lines(20),
  requirements: lines(12),
  certificate: checkbox,
  featured: checkbox,
  sequential: checkbox,
  passPercent: z.coerce.number().int().min(0).max(100),
});

export async function saveCourse(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("teacher");
  const parsed = CourseInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  if (d.id && !(await canEditCourse(user, d.id))) return { error: NOT_YOURS };
  const cap = await courseCapacity(user, { creating: !d.id, status: d.status });
  if (cap) return { error: cap };
  const slug = slugify(d.slug || d.title);
  if (!slug) return { fieldErrors: { slug: "Give an English slug" } };
  const clash = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.slug, slug), d.id ? ne(courses.id, d.id) : undefined));
  if (clash.length) return { fieldErrors: { slug: "Slug already used" } };
  if (d.coverKey) {
    const [m] = await db.select({ key: media.key }).from(media).where(eq(media.key, d.coverKey));
    if (!m) return { fieldErrors: { coverKey: "Upload not found" } };
  }

  let publishedAt: Date | null | undefined;
  if (d.status === "published") {
    const [old] = d.id ? await db.select({ publishedAt: courses.publishedAt }).from(courses).where(eq(courses.id, d.id)) : [];
    publishedAt = old?.publishedAt ?? new Date();
    if (d.id) {
      const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(courseLessons).where(eq(courseLessons.courseId, d.id));
      if (!n?.n) return { error: "Add at least one lesson before publishing." };
    } else return { error: "Save as draft first, add lessons, then publish." };
  }

  const values = {
    slug,
    locale: d.locale,
    title: d.title,
    subtitle: d.subtitle,
    description: d.description.trim(),
    coverKey: d.coverKey,
    levelId: d.levelId,
    subjectId: d.subjectId,
    difficulty: d.difficulty,
    category: d.category,
    status: d.status,
    instructorName: d.instructorName,
    outcomes: d.outcomes,
    requirements: d.requirements,
    certificate: d.certificate,
    featured: d.featured,
    sequential: d.sequential,
    passPercent: d.passPercent,
    ...(publishedAt !== undefined ? { publishedAt } : {}),
    updatedAt: new Date(),
  };
  let id = d.id;
  if (id) await db.update(courses).set(values).where(eq(courses.id, id));
  else [{ id }] = await db.insert(courses).values({ ...values, instructorId: user.id, createdBy: user.id }).returning({ id: courses.id });
  await logActivity(user.id, d.id ? "course.update" : "course.create", { type: "course", id: id! }, { title: d.title, status: d.status });
  refresh();
  return { ok: true, id: id! };
}

export async function deleteCourse(id: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditCourse(user, id))) return { error: NOT_YOURS };
  const c = await ownCourse(id);
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(enrollments).where(eq(enrollments.courseId, id));
  if (n?.n) {
    await db.update(courses).set({ status: "archived", updatedAt: new Date() }).where(eq(courses.id, id));
    await logActivity(user.id, "course.archive", { type: "course", id }, { title: c.title, reason: "has students" });
    refresh();
    return { ok: true, error: "Students are enrolled, so the course was archived instead of deleted." };
  }
  await db.delete(courses).where(eq(courses.id, id));
  await logActivity(user.id, "course.delete", { type: "course", id }, { title: c.title });
  refresh();
  return { ok: true };
}

/* ------------------------------------------------------------------ modules */

export async function addModule(courseId: string, title: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  await ownCourse(courseId);
  const t = title.trim().slice(0, 200);
  if (t.length < 2) return { error: "Module title is too short" };
  const [max] = await db.select({ s: sql<number>`coalesce(max(${courseModules.sort}), -1)::int` }).from(courseModules).where(eq(courseModules.courseId, courseId));
  const [m] = await db.insert(courseModules).values({ courseId, title: t, sort: (max?.s ?? -1) + 1 }).returning({ id: courseModules.id });
  await touch(courseId);
  await logActivity(user.id, "course.module.create", { type: "course", id: courseId }, { module: t });
  refresh();
  return { ok: true, id: m.id };
}

export async function renameModule(moduleId: string, title: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfModule(moduleId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  const t = title.trim().slice(0, 200);
  if (t.length < 2) return { error: "Module title is too short" };
  const [m] = await db.update(courseModules).set({ title: t }).where(eq(courseModules.id, moduleId)).returning({ courseId: courseModules.courseId });
  if (!m) return { error: "Module not found" };
  await touch(m.courseId);
  await logActivity(user.id, "course.module.update", { type: "course", id: m.courseId }, { module: t });
  refresh();
  return { ok: true };
}

export async function deleteModule(moduleId: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfModule(moduleId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  const [m] = await db.select().from(courseModules).where(eq(courseModules.id, moduleId));
  if (!m) return { error: "Module not found" };
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(courseLessons).where(eq(courseLessons.moduleId, moduleId));
  if (n?.n) return { error: "Move or delete this module's lessons first." };
  await db.delete(courseModules).where(eq(courseModules.id, moduleId));
  await touch(m.courseId);
  await logActivity(user.id, "course.module.delete", { type: "course", id: m.courseId }, { module: m.title });
  refresh();
  return { ok: true };
}

/** Swap a module with its neighbour. */
export async function moveModule(moduleId: string, dir: -1 | 1): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfModule(moduleId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  const [m] = await db.select().from(courseModules).where(eq(courseModules.id, moduleId));
  if (!m) return { error: "Module not found" };
  const all = await db.select().from(courseModules).where(eq(courseModules.courseId, m.courseId)).orderBy(asc(courseModules.sort), asc(courseModules.title));
  const i = all.findIndex((x) => x.id === moduleId);
  const j = i + dir;
  if (j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  await db.transaction(async (tx) => {
    for (const [k, x] of all.entries()) await tx.update(courseModules).set({ sort: k }).where(eq(courseModules.id, x.id));
  });
  await touch(m.courseId);
  await logActivity(user.id, "course.module.move", { type: "course", id: m.courseId }, { module: m.title });
  refresh();
  return { ok: true };
}

/* ------------------------------------------------------------------ lessons */

/** Renumber a course's lessons in module order so `sort` is global (used for prev/next). */
async function renumber(courseId: string) {
  const rows = await db
    .select({ id: courseLessons.id })
    .from(courseLessons)
    .innerJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
    .where(eq(courseLessons.courseId, courseId))
    .orderBy(asc(courseModules.sort), asc(courseLessons.sort));
  await db.transaction(async (tx) => {
    for (const [k, r] of rows.entries()) await tx.update(courseLessons).set({ sort: k }).where(eq(courseLessons.id, r.id));
  });
}

export async function addLesson(moduleId: string, title: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfModule(moduleId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  const [m] = await db.select().from(courseModules).where(eq(courseModules.id, moduleId));
  if (!m) return { error: "Module not found" };
  const t = title.trim().slice(0, 200);
  if (t.length < 2) return { error: "Lesson title is too short" };
  const [max] = await db.select({ s: sql<number>`coalesce(max(${courseLessons.sort}), -1)::int` }).from(courseLessons).where(eq(courseLessons.moduleId, moduleId));
  const [l] = await db
    .insert(courseLessons)
    .values({ courseId: m.courseId, moduleId, title: t, sort: (max?.s ?? -1) + 1 })
    .returning({ id: courseLessons.id });
  await renumber(m.courseId);
  await touch(m.courseId);
  await logActivity(user.id, "course.lesson.create", { type: "course", id: m.courseId }, { lesson: t });
  refresh();
  return { ok: true, id: l.id };
}

const LessonInput = z
  .object({
    id: z.uuid(),
    moduleId: z.uuid(),
    title: z.string().trim().min(2).max(200),
    kind: z.enum(["text", "video", "pdf", "quiz"]),
    body: z.string().max(60000).optional().default(""),
    videoUrl: opt(500),
    fileKey: opt(300),
    examId: uuidOrNull,
    minutes: z.coerce.number().int().min(1).max(600),
    preview: checkbox,
    requireExercises: checkbox,
    resources: z
      .string()
      .optional()
      .transform((v, ctx) => {
        try {
          return z
            .array(z.object({ title: z.string().trim().min(1).max(200), key: z.string().max(300).optional(), url: z.url().max(500).optional() }).refine((r) => !!(r.key || r.url)))
            .max(20)
            .parse(v ? JSON.parse(v) : []);
        } catch {
          ctx.addIssue({ code: "custom", message: "Check the resources: each needs a title and a file or link" });
          return z.NEVER;
        }
      }),
  })
  .superRefine((d, ctx) => {
    if (d.kind === "video" && !d.videoUrl) ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "Give a YouTube/Vimeo link or a video URL" });
    if (d.kind === "video" && d.videoUrl && !/^(https:\/\/|\/)/.test(d.videoUrl)) ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "Must start with https://" });
    if (d.kind === "pdf" && !d.fileKey) ctx.addIssue({ code: "custom", path: ["fileKey"], message: "Upload the PDF" });
    if (d.kind === "quiz" && !d.examId) ctx.addIssue({ code: "custom", path: ["examId"], message: "Pick the exam for this quiz" });
    if (d.kind === "text" && d.body.trim().length < 10) ctx.addIssue({ code: "custom", path: ["body"], message: "Write the lesson" });
  });

export async function saveLesson(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("teacher");
  const parsed = LessonInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const [old] = await db.select().from(courseLessons).where(eq(courseLessons.id, d.id));
  if (!old) return { error: "Lesson not found" };
  if (!(await canEditCourse(user, old.courseId))) return { error: NOT_YOURS };
  const [mod] = await db.select({ courseId: courseModules.courseId }).from(courseModules).where(eq(courseModules.id, d.moduleId));
  if (!mod || mod.courseId !== old.courseId) return { fieldErrors: { moduleId: "Pick a module of this course" } };
  if (d.examId) {
    const [e] = await db.select({ id: exams.id }).from(exams).where(eq(exams.id, d.examId));
    if (!e) return { fieldErrors: { examId: "Exam not found" } };
  }
  if (d.fileKey) {
    const [m] = await db.select({ key: media.key }).from(media).where(eq(media.key, d.fileKey));
    if (!m) return { fieldErrors: { fileKey: "Upload not found" } };
  }
  await db
    .update(courseLessons)
    .set({
      moduleId: d.moduleId,
      title: d.title,
      kind: d.kind,
      body: d.body.trim(),
      videoUrl: d.kind === "video" ? d.videoUrl : null,
      fileKey: d.kind === "pdf" ? d.fileKey : null,
      examId: d.kind === "quiz" ? d.examId : null,
      minutes: d.minutes,
      preview: d.preview,
      requireExercises: d.requireExercises,
      resources: d.resources,
      ...(d.moduleId !== old.moduleId ? { sort: 9999 } : {}),
    })
    .where(eq(courseLessons.id, d.id));
  if (d.moduleId !== old.moduleId) await renumber(old.courseId);
  await touch(old.courseId);
  await logActivity(user.id, "course.lesson.update", { type: "course", id: old.courseId }, { lesson: d.title, kind: d.kind });
  refresh();
  return { ok: true, id: d.id };
}

export async function moveLesson(lessonId: string, dir: -1 | 1): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfLesson(lessonId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  const [l] = await db.select().from(courseLessons).where(eq(courseLessons.id, lessonId));
  if (!l) return { error: "Lesson not found" };
  const all = await db.select({ id: courseLessons.id }).from(courseLessons).where(eq(courseLessons.moduleId, l.moduleId)).orderBy(asc(courseLessons.sort));
  const i = all.findIndex((x) => x.id === lessonId);
  const j = i + dir;
  if (j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  await db.transaction(async (tx) => {
    for (const [k, x] of all.entries()) await tx.update(courseLessons).set({ sort: k }).where(eq(courseLessons.id, x.id));
  });
  await renumber(l.courseId);
  await touch(l.courseId);
  await logActivity(user.id, "course.lesson.move", { type: "course", id: l.courseId }, { lesson: l.title });
  refresh();
  return { ok: true };
}

export async function deleteLesson(lessonId: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfLesson(lessonId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  const [l] = await db.delete(courseLessons).where(eq(courseLessons.id, lessonId)).returning();
  if (!l) return { error: "Lesson not found" };
  await renumber(l.courseId);
  await touch(l.courseId);
  await logActivity(user.id, "course.lesson.delete", { type: "course", id: l.courseId }, { lesson: l.title });
  refresh();
  return { ok: true };
}

/* ------------------------------------------------------------------ reviews */

export async function setReviewHidden(courseId: string, userId: string, hidden: boolean): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  await db
    .update(courseReviews)
    .set({ hidden })
    .where(and(eq(courseReviews.courseId, courseId), eq(courseReviews.userId, userId)));
  await logActivity(user.id, hidden ? "course.review.hide" : "course.review.show", { type: "course", id: courseId }, { reviewer: userId });
  refresh();
  return { ok: true };
}
