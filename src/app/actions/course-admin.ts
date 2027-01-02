"use server";

import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { ActionError, actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { courseCapacity } from "@/lib/auth/capacity";
import { canEditCourse, courseOfLesson, courseOfModule, NOT_YOURS } from "@/lib/auth/ownership";
import { NOT_TOLD, tellPages } from "@/lib/course-kit/renew";
import { db } from "@/lib/db";
import { courseGrants, courseLessons, courseModules, courseReviews, courses, enrollments, exams, media, users } from "@/lib/db/schema";
import { courseNewsFresh, removeNews, ringNews, saveNews, type Announcement } from "@/lib/courses/news";
import { isProTool, proSplit } from "@/lib/courses/access-rules";
import { videoEmbed } from "@/lib/courses/video";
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
/** Built-in courses (HSC ICT): chapters and lessons follow the code; only access settings are edited here. */
const BUILTIN = "This course's chapters and lessons come from the code (they follow every update). Only access, price and Pro settings can be changed here.";
async function builtinOf(courseId: string | null): Promise<string | null> {
  if (!courseId) return null;
  const [c] = await db.select({ b: courses.builtin }).from(courses).where(eq(courses.id, courseId));
  return c?.b ?? null;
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
  access: z.enum(["free", "pro", "mixed"]).default("free"),
  // Only built-in courses have the field; another course keeps its own.
  freeSets: z.coerce.number().int().min(0).max(100).optional(),
  priceBdt: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? Number(v) : null))
    .pipe(z.number().int().min(0).max(1_000_000).nullable()),
  compareBdt: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? Number(v) : null))
    .pipe(z.number().int().min(0).max(1_000_000).nullable()),
});

export async function saveCourse(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("teacher");
  const parsed = CourseInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  if (d.id && !(await canEditCourse(user, d.id))) return { error: NOT_YOURS };
  const builtin = await builtinOf(d.id);
  const proFeatures = [...new Set(form.getAll("proTools").map(String).filter(isProTool))];
  const cap = await courseCapacity(user, { creating: !d.id, status: d.status });
  if (cap) return { error: cap };
  const [current] = builtin && d.id ? await db.select({ slug: courses.slug }).from(courses).where(eq(courses.id, d.id)) : [];
  // A built-in course keeps its address (the code links to it).
  const slug = current?.slug ?? slugify(d.slug || d.title);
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
    access: d.access,
    priceBdt: d.priceBdt,
    compareBdt: d.compareBdt,
    proFeatures,
    ...(d.freeSets !== undefined ? { freeSets: d.freeSets } : {}),
    ...(publishedAt !== undefined ? { publishedAt } : {}),
    updatedAt: new Date(),
  };
  let id = d.id;
  if (id) await db.update(courses).set(values).where(eq(courses.id, id));
  else [{ id }] = await db.insert(courses).values({ ...values, instructorId: user.id, createdBy: user.id }).returning({ id: courses.id });
  await logActivity(user.id, d.id ? "course.update" : "course.create", { type: "course", id: id! }, { title: d.title, status: d.status });
  const told = await tellPages(builtin);
  refresh();
  return told ? { ok: true, id: id! } : { error: NOT_TOLD };
}

export async function deleteCourse(id: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditCourse(user, id))) return { error: NOT_YOURS };
  const c = await ownCourse(id);
  if (await builtinOf(id)) return { error: "A built-in course can't be deleted; set it to draft or archived to hide it." };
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

/* ------------------------------------------------------------------ announcements */

const News = z.object({ id: z.uuid().nullable(), title: z.string().trim().min(3).max(160), body: z.string().trim().max(8000), pinned: z.boolean(), notify: z.boolean() });
export type NewsResult = { ok: true; items: Announcement[]; rung: number } | { ok?: false; error: string };

/** Write or change an announcement; `notify` rings the enrolled learners' bells once (no e-mail). */
export async function saveAnnouncement(courseId: string, input: z.input<typeof News>): Promise<NewsResult> {
  const user = await actionUser("teacher");
  if (!z.uuid().safeParse(courseId).success || !(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  const p = News.safeParse(input);
  if (!p.success) return { error: "Title too short" };
  const { notify, ...values } = p.data;
  const id = await saveNews(user.id, courseId, values);
  if (!id) return { error: "Announcement not found" };
  const rung = notify ? await ringNews(courseId, id, user.id) : 0;
  await logActivity(user.id, p.data.id ? "course.news.update" : "course.news.create", { type: "course", id: courseId }, { title: p.data.title, notified: rung });
  // The "new" dot: tried again by itself every 3 hours.
  await tellPages(await builtinOf(courseId), "none");
  return { ok: true, items: await courseNewsFresh(courseId), rung };
}

export async function deleteAnnouncement(courseId: string, id: string): Promise<NewsResult> {
  const user = await actionUser("teacher");
  if (!z.uuid().safeParse(courseId).success || !z.uuid().safeParse(id).success || !(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  if (!(await removeNews(courseId, id))) return { error: "Announcement not found" };
  await logActivity(user.id, "course.news.delete", { type: "course", id: courseId }, { announcement: id });
  await tellPages(await builtinOf(courseId), "none");
  return { ok: true, items: await courseNewsFresh(courseId), rung: 0 };
}

/* ------------------------------------------------------------------ modules */

export async function addModule(courseId: string, title: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  await ownCourse(courseId);
  if (await builtinOf(courseId)) return { error: BUILTIN };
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
  if (await builtinOf(cid)) return { error: BUILTIN };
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
  if (await builtinOf(cid)) return { error: BUILTIN };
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
  if (await builtinOf(cid)) return { error: BUILTIN };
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
  if (await builtinOf(cid)) return { error: BUILTIN };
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
    pro: checkbox,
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
  // A lesson of a built-in course: only who may open it (free preview, Pro) and its video change.
  const builtinId = z.uuid().safeParse(form.get("id"));
  if (builtinId.success) {
    const [l] = await db.select({ courseId: courseLessons.courseId, title: courseLessons.title, builtinKey: courseLessons.builtinKey }).from(courseLessons).where(eq(courseLessons.id, builtinId.data));
    if (l?.builtinKey) {
      if (!(await canEditCourse(user, l.courseId))) return { error: NOT_YOURS };
      const flags = { preview: checkbox.parse(form.get("preview") ?? undefined), pro: checkbox.parse(form.get("pro") ?? undefined) };
      const videoUrl = String(form.get("videoUrl") ?? "").trim() || null;
      if (videoUrl && (videoUrl.length > 500 || !videoUrl.startsWith("https://") || !videoEmbed(videoUrl))) return { fieldErrors: { videoUrl: "Give a YouTube or Vimeo link, or a video file's address starting with https://" } };
      await db.update(courseLessons).set({ ...flags, videoUrl }).where(eq(courseLessons.id, builtinId.data));
      await touch(l.courseId);
      await logActivity(user.id, "course.lesson.access", { type: "course", id: l.courseId }, { lesson: l.title, ...flags, video: !!videoUrl });
      // Only the pages that show this lesson, and the course's page with its list.
      const told = await tellPages(await builtinOf(l.courseId), { row: l.builtinKey });
      revalidatePath("/[lang]/courses/[slug]", "page");
      clearShared(SHARED.content);
      revalidatePath("/[lang]/admin/courses", "layout");
      return told ? { ok: true, id: builtinId.data } : { error: NOT_TOLD };
    }
  }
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
      pro: d.pro,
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

/** Free and Pro lessons of a whole course in one go; null takes every Pro mark away. Free previews stay as they are. */
export async function splitCourse(courseId: string, how: { free: number; first: boolean } | null): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!z.uuid().safeParse(courseId).success || !(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  const d = z.object({ free: z.number().int().min(0).max(20), first: z.boolean() }).nullable().safeParse(how);
  if (!d.success) return { error: "Check the numbers" };
  const rows = await db
    .select({ id: courseLessons.id, module: courseLessons.moduleId })
    .from(courseLessons)
    .innerJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
    .where(eq(courseLessons.courseId, courseId))
    .orderBy(asc(courseModules.sort), asc(courseModules.title), asc(courseLessons.sort));
  const chapters = new Map<string, string[]>();
  for (const r of rows) chapters.set(r.module, [...(chapters.get(r.module) ?? []), r.id]);
  const pro = d.data ? proSplit([...chapters.values()], d.data.free, d.data.first) : [];
  // One statement, so nobody ever sees a course half split.
  await db.update(courseLessons).set({ pro: pro.length ? sql`${inArray(courseLessons.id, pro)}` : false }).where(eq(courseLessons.courseId, courseId));
  await touch(courseId);
  await logActivity(user.id, "course.lesson.split", { type: "course", id: courseId }, { ...d.data, pro: pro.length });
  const told = await tellPages(await builtinOf(courseId));
  refresh();
  return told ? { ok: true } : { error: NOT_TOLD };
}

export async function moveLesson(lessonId: string, dir: -1 | 1): Promise<ActionState> {
  const user = await actionUser("teacher");
  const cid = await courseOfLesson(lessonId);
  if (!cid || !(await canEditCourse(user, cid))) return { error: NOT_YOURS };
  if (await builtinOf(cid)) return { error: BUILTIN };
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
  if (await builtinOf(cid)) return { error: BUILTIN };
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

/* ------------------------------------------------------------------ Pro access to one course */

const GrantInput = z.object({
  courseId: z.uuid(),
  who: z.string().trim().min(2).max(200),
  days: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? Number(v) : null))
    .pipe(z.number().int().min(1).max(3650).nullable()),
  note: opt(300),
});

/** Give one learner (e-mail or @username) Pro access to this course, for some days or with no end. */
export async function grantCourse(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("admin");
  const parsed = GrantInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const who = d.who.replace(/^@/, "").toLowerCase();
  const [u] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(sql`lower(${users.email}) = ${who} or lower(${users.username}) = ${who}`)
    .limit(1);
  if (!u) return { fieldErrors: { who: "No member with that e-mail or username" } };
  const c = await ownCourse(d.courseId);
  const endsAt = d.days ? new Date(Date.now() + d.days * 86400_000) : null;
  await db
    .insert(courseGrants)
    .values({ userId: u.id, courseId: c.id, source: "admin", endsAt, grantedBy: user.id, note: d.note })
    .onConflictDoUpdate({ target: [courseGrants.userId, courseGrants.courseId], set: { endsAt, grantedBy: user.id, note: d.note, source: "admin", createdAt: new Date() } });
  await db.insert(enrollments).values({ userId: u.id, courseId: c.id }).onConflictDoNothing();
  await logActivity(user.id, "course.grant", { type: "course", id: c.id }, { member: u.id, days: d.days });
  refresh();
  return { ok: true };
}

export async function revokeCourse(courseId: string, userId: string): Promise<ActionState> {
  const user = await actionUser("admin");
  await db.delete(courseGrants).where(and(eq(courseGrants.courseId, courseId), eq(courseGrants.userId, userId)));
  await logActivity(user.id, "course.revoke", { type: "course", id: courseId }, { member: userId });
  refresh();
  return { ok: true };
}
