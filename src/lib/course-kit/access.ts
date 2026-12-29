import "server-only";

import { and, eq } from "drizzle-orm";

import { completeLesson, enroll, getEnrollment, touchLesson } from "@/lib/courses";
import { courseTier, lessonOpen, toolOpen, type CourseAccess, type ProTool, type Tier } from "@/lib/courses/access";
import { newestNews } from "@/lib/courses/news";
import { db } from "@/lib/db";
import { certificates, courseLessons, courses } from "@/lib/db/schema";
import { setting } from "@/lib/settings";

import { allLessons, rowKeyIn, type KitContent } from "./content";

/*
 * A kit course's row (created by the content seed) and who may open what in it. The lesson
 * pages are static and the same for everyone; this decides on the server what each learner gets.
 */

export type KitCourse = {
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

const cache = new Map<string, { at: number; value: KitCourse }>();

/** Read at most once a minute per Worker: access settings change rarely and only by staff. Throws when it can't be read; null = no such row. */
export async function kitCourse(k: KitContent): Promise<KitCourse | null> {
  const cached = cache.get(k.kit.id);
  if (cached && Date.now() - cached.at < 60_000) return cached.value;
  const [c] = await db
    .select({ id: courses.id, slug: courses.slug, status: courses.status, access: courses.access, proTools: courses.proFeatures, priceBdt: courses.priceBdt, compareBdt: courses.compareBdt, certificate: courses.certificate })
    .from(courses)
    .where(eq(courses.builtin, k.kit.id));
  // Not remembered: the row may come any moment (the content seed).
  if (!c) return null;
  const rows = await db.select({ id: courseLessons.id, key: courseLessons.builtinKey, pro: courseLessons.pro, preview: courseLessons.preview }).from(courseLessons).where(eq(courseLessons.courseId, c.id));
  const [popup, newsAt] = await Promise.all([setting("courses.popup"), newestNews(c.id).catch(() => null)]);
  // A renamed lesson keeps its old row.
  const keyOf = new Map(allLessons(k).map((x) => [rowKeyIn(k.kit, x.chapter, x.lesson), x.key]));
  const value: KitCourse = { ...c, popup: popup > 0, newsAt, lessons: new Map(rows.filter((r) => r.key).map((r) => [keyOf.get(r.key!) ?? r.key!, { id: r.id, pro: r.pro, preview: r.preview }])) };
  cache.set(k.kit.id, { at: Date.now(), value });
  return value;
}

/** What the browser needs to draw locks and badges (the same for everyone). */
export function publicCourse(c: KitCourse | null) {
  if (!c) return null;
  const pro: string[] = [];
  const preview: string[] = [];
  for (const [k, l] of c.lessons) {
    if (l.preview) preview.push(k);
    if (!lessonOpen(c.access, l, "free")) pro.push(k);
  }
  return { id: c.id, slug: c.slug, access: c.access, proTools: c.access === "mixed" ? c.proTools : c.access === "pro" ? ["labs", "challenges", "playground", "tests", "tutor"] : [], proLessons: pro, previewLessons: preview, priceBdt: c.priceBdt, compareBdt: c.compareBdt, popup: c.popup, newsAt: c.newsAt };
}

export async function kitTier(userId: string | null | undefined, c: KitCourse | null): Promise<Tier> {
  if (!c || !userId) return "free";
  return courseTier(userId, c.id);
}

/**
 * May it be opened? "unknown" = the course's facts are missing (couldn't be read, no row yet): nothing Pro may go out then, and
 * nobody is told to buy either; pages fail (the last good one stays), APIs say "try again" (closedBy). A course known to be free is never closed.
 */
export type Verdict = "open" | "pro" | "unknown";

export function kitLessonVerdict(c: KitCourse | null, key: string, tier: Tier): Verdict {
  if (!c) return "unknown";
  if (c.access === "free" || tier === "pro") return "open";
  const l = c.lessons.get(key);
  return !l ? "unknown" : lessonOpen(c.access, l, tier) ? "open" : "pro";
}

export function kitToolVerdict(c: KitCourse | null, tool: ProTool, tier: Tier): Verdict {
  return !c ? "unknown" : toolOpen(c.access, c.proTools, tool, tier) ? "open" : "pro";
}

/** The same for one learner: reads the course and their tier; a failed read is "unknown". */
export async function kitLessonFor(k: KitContent, userId: string | null | undefined, key: string): Promise<Verdict> {
  return verdictFor(k, userId, (c, tier) => kitLessonVerdict(c, key, tier));
}
export async function kitToolFor(k: KitContent, userId: string | null | undefined, tool: ProTool): Promise<Verdict> {
  return verdictFor(k, userId, (c, tier) => kitToolVerdict(c, tool, tier));
}
async function verdictFor(k: KitContent, userId: string | null | undefined, ask: (c: KitCourse, tier: Tier) => Verdict): Promise<Verdict> {
  try {
    const c = await kitCourse(k);
    if (!c) return "unknown";
    const free = ask(c, "free");
    // Open to everyone: no need to know who asks.
    return free === "open" || !userId ? free : ask(c, await kitTier(userId, c));
  } catch (err) {
    console.error(`[course ${k.kit.id}] access unknown:`, err instanceof Error ? err.message : err);
    return "unknown";
  }
}

/** The learner's place in the course: enrolled?, certificate serial. */
export async function kitEnrolment(userId: string, c: KitCourse | null) {
  if (!c) return { enrolled: false, completed: false, serial: null as string | null };
  const [e, [cert]] = await Promise.all([
    getEnrollment(userId, c.id),
    db.select({ serial: certificates.serial }).from(certificates).where(and(eq(certificates.userId, userId), eq(certificates.courseId, c.id))),
  ]);
  return { enrolled: !!e, completed: !!e?.completedAt, serial: cert?.serial ?? null };
}

/** A finished lesson counts in the course system too: enrol on first use, mark it, issue the certificate at the end. */
export async function kitCompleteLesson(k: KitContent, userId: string, key: string) {
  const c = await kitCourse(k);
  const l = c?.lessons.get(key);
  if (!c || !l || c.status !== "published") return null;
  await enroll(userId, c.id);
  const r = await completeLesson(userId, l.id);
  return r.ok ? { courseDone: r.courseDone, serial: r.serial } : null;
}

/** Remember the lesson the learner opened (only for enrolled learners; enrolling is their choice). */
export async function kitTouchLesson(k: KitContent, userId: string, key: string) {
  const c = await kitCourse(k);
  const l = c?.lessons.get(key);
  if (c && l) await touchLesson(userId, c.id, l.id);
}
