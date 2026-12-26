import "server-only";

import { and, eq } from "drizzle-orm";

import { completeLesson, enroll, getEnrollment, touchLesson } from "@/lib/courses";
import { courseTier, lessonOpen, toolOpen, type CourseAccess, type ProTool, type Tier } from "@/lib/courses/access";
import { newestNews } from "@/lib/courses/news";
import { db } from "@/lib/db";
import { certificates, courseLessons, courses } from "@/lib/db/schema";
import { setting } from "@/lib/settings";

import { ICT_BUILTIN, lessonKeyOfRow } from "./course-rows";

/*
 * The HSC ICT course row (created by the content seed) and who may open what in it. The lesson
 * pages are static and the same for everyone; this decides on the server what each learner gets.
 */

export type IctCourse = {
  id: string;
  slug: string;
  status: string;
  access: CourseAccess;
  proTools: string[];
  priceBdt: number | null;
  compareBdt: number | null;
  certificate: boolean;
  /** Q&A and notes open in a popup (Admin → Settings), or the old section under the lesson. */
  popup: boolean;
  /** When the newest announcement was posted. */
  newsAt: string | null;
  lessons: Map<string, { id: string; pro: boolean; preview: boolean }>;
};

let cached: { at: number; value: IctCourse | null } | null = null;

/** Read at most once a minute per Worker: access settings change rarely and only by staff. */
export async function ictCourse(): Promise<IctCourse | null> {
  if (cached && Date.now() - cached.at < 60_000) return cached.value;
  const [c] = await db
    .select({ id: courses.id, slug: courses.slug, status: courses.status, access: courses.access, proTools: courses.proFeatures, priceBdt: courses.priceBdt, compareBdt: courses.compareBdt, certificate: courses.certificate })
    .from(courses)
    .where(eq(courses.builtin, ICT_BUILTIN));
  let value: IctCourse | null = null;
  if (c) {
    const rows = await db.select({ id: courseLessons.id, key: courseLessons.builtinKey, pro: courseLessons.pro, preview: courseLessons.preview }).from(courseLessons).where(eq(courseLessons.courseId, c.id));
    const [popup, newsAt] = await Promise.all([setting("courses.popup"), newestNews(c.id).catch(() => null)]);
    value = { ...c, popup: popup > 0, newsAt, lessons: new Map(rows.filter((r) => r.key).map((r) => [lessonKeyOfRow(r.key!), { id: r.id, pro: r.pro, preview: r.preview }])) };
  }
  cached = { at: Date.now(), value };
  return value;
}

/** What the browser needs to draw locks and badges (the same for everyone). */
export function publicCourse(c: IctCourse | null) {
  if (!c) return null;
  const pro: string[] = [];
  const preview: string[] = [];
  for (const [k, l] of c.lessons) {
    if (l.preview) preview.push(k);
    if (!lessonOpen(c.access, l, "free")) pro.push(k);
  }
  return { id: c.id, slug: c.slug, access: c.access, proTools: c.access === "mixed" ? c.proTools : c.access === "pro" ? ["labs", "challenges", "playground", "tests", "tutor"] : [], proLessons: pro, previewLessons: preview, priceBdt: c.priceBdt, compareBdt: c.compareBdt, popup: c.popup, newsAt: c.newsAt };
}

export async function ictTier(userId: string | null | undefined, c: IctCourse | null): Promise<Tier> {
  if (!c || !userId) return "free";
  return courseTier(userId, c.id);
}

export function ictLessonOpen(c: IctCourse | null, key: string, tier: Tier): boolean {
  if (!c) return true;
  const l = c.lessons.get(key);
  return l ? lessonOpen(c.access, l, tier) : true;
}

export function ictToolOpen(c: IctCourse | null, tool: ProTool, tier: Tier): boolean {
  return !c ? true : toolOpen(c.access, c.proTools, tool, tier);
}

/** The learner's place in the course: enrolled?, certificate serial. */
export async function ictEnrolment(userId: string, c: IctCourse | null) {
  if (!c) return { enrolled: false, completed: false, serial: null as string | null };
  const [e, [cert]] = await Promise.all([
    getEnrollment(userId, c.id),
    db.select({ serial: certificates.serial }).from(certificates).where(and(eq(certificates.userId, userId), eq(certificates.courseId, c.id))),
  ]);
  return { enrolled: !!e, completed: !!e?.completedAt, serial: cert?.serial ?? null };
}

/** A finished lesson counts in the course system too: enrol on first use, mark it, issue the certificate at the end. */
export async function ictCompleteLesson(userId: string, key: string) {
  const c = await ictCourse();
  const l = c?.lessons.get(key);
  if (!c || !l || c.status !== "published") return null;
  await enroll(userId, c.id);
  const r = await completeLesson(userId, l.id);
  return r.ok ? { courseDone: r.courseDone, serial: r.serial } : null;
}

/** True when this tool is Pro in the course and the learner hasn't got Pro. */
export async function ictToolLocked(userId: string, tool: ProTool): Promise<boolean> {
  const c = await ictCourse().catch(() => null);
  if (!c || c.access === "free") return false;
  return !ictToolOpen(c, tool, await ictTier(userId, c));
}

/** Remember the lesson the learner opened (only for enrolled learners; enrolling is their choice). */
export async function ictTouchLesson(userId: string, key: string) {
  const c = await ictCourse();
  const l = c?.lessons.get(key);
  if (c && l) await touchLesson(userId, c.id, l.id);
}
