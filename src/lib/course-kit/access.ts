import "server-only";

import { and, eq } from "drizzle-orm";

import { completeLesson, enroll, getEnrollment, touchLesson } from "@/lib/courses";
import { courseTier, lessonOpen, toolOpen, type CourseAccess, type ProTool, type Tier } from "@/lib/courses/access";
import { newestNews } from "@/lib/courses/news";
import { db } from "@/lib/db";
import { certificates, courseLessons, courses } from "@/lib/db/schema";
import { checkChapter } from "@/lib/ict/chapter-check";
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
  /** Practice sets of each item that stay free when the course's tests are Pro. */
  freeSets: number;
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
    .select({ id: courses.id, slug: courses.slug, status: courses.status, access: courses.access, proTools: courses.proFeatures, freeSets: courses.freeSets, priceBdt: courses.priceBdt, compareBdt: courses.compareBdt, certificate: courses.certificate })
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
  return { id: c.id, slug: c.slug, access: c.access, proTools: c.access === "mixed" ? c.proTools : c.access === "pro" ? ["labs", "challenges", "playground", "tests", "tutor"] : [], freeSets: c.freeSets, proLessons: pro, previewLessons: preview, priceBdt: c.priceBdt, compareBdt: c.compareBdt, popup: c.popup, newsAt: c.newsAt };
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

/** What is asked for. Every entrance of every course (lib/course-kit/doors.ts) asks with one of these; no course has a check of its own. */
export type Ask =
  | { lesson: string }
  | { tool: ProTool }
  /** A practice set, by its place in its item (1 = the first). */
  | { set: number }
  /** The check at a unit's end: open when some of the unit's lessons are; its questions come from those only (openChecks). */
  | { check: number };

/** What a lesson's or a unit check's key asks for ("ch3/conversion", "ch3/test"). */
export function askOf(key: string): Ask {
  const n = checkChapter(key);
  return n === null ? { lesson: key } : { check: n };
}

/** The one place where it is decided. */
export function kitVerdict(k: KitContent, c: KitCourse | null, ask: Ask, tier: Tier): Verdict {
  if (!c) return "unknown";
  if (c.access === "free" || tier === "pro") return "open";
  if ("tool" in ask) return toolOpen(c.access, c.proTools, ask.tool, tier) ? "open" : "pro";
  // The first few of each item are open to everyone; the rest go with the course's tests.
  if ("set" in ask) return ask.set >= 1 && ask.set <= c.freeSets ? "open" : kitVerdict(k, c, { tool: "tests" }, tier);
  if ("check" in ask) {
    const all = unitVerdicts(k, c, ask.check, tier);
    return all.includes("open") ? "open" : all.includes("unknown") || !all.length ? "unknown" : "pro";
  }
  const l = c.lessons.get(ask.lesson);
  return !l ? "unknown" : lessonOpen(c.access, l, tier) ? "open" : "pro";
}

const unitVerdicts = (k: KitContent, c: KitCourse, n: number, tier: Tier) => (k.units.find((u) => u.n === n)?.lessons ?? []).map((l) => kitVerdict(k, c, { lesson: `${k.kit.unit}${n}/${l.slug}` }, tier));

/** The lessons of a unit whose questions may be shown at this tier. */
export function openChecks(k: KitContent, c: KitCourse | null, n: number, tier: Tier) {
  const lessons = k.units.find((u) => u.n === n)?.lessons ?? [];
  return lessons.filter((l) => kitVerdict(k, c, { lesson: `${k.kit.unit}${n}/${l.slug}` }, tier) === "open");
}

export type Asked = { verdict: Verdict; course: KitCourse | null; tier: Tier };

/** The same for one learner: reads the course and, only when it matters, their tier; a failed read is "unknown". */
export async function kitAsk(k: KitContent, userId: string | null | undefined, ask: Ask): Promise<Asked> {
  try {
    const course = await kitCourse(k);
    if (!course) return { verdict: "unknown", course, tier: "free" };
    const free = kitVerdict(k, course, ask, "free");
    // Open to everyone: no need to know who asks. (A unit's check may still be longer for a Pro learner.)
    if ((free === "open" && !("check" in ask && openChecks(k, course, ask.check, "free").length < openChecks(k, course, ask.check, "pro").length)) || !userId) return { verdict: free, course, tier: "free" };
    const tier = await kitTier(userId, course);
    return { verdict: kitVerdict(k, course, ask, tier), course, tier };
  } catch (err) {
    console.error(`[course ${k.kit.id}] access unknown:`, err instanceof Error ? err.message : err);
    return { verdict: "unknown", course: null, tier: "free" };
  }
}
export const kitMay = async (k: KitContent, userId: string | null | undefined, ask: Ask): Promise<Verdict> => (await kitAsk(k, userId, ask)).verdict;

/** For a page made the same for everyone: is it Pro for free learners? Facts that can't be read fail the page, so its last good copy stays. */
export async function lockedPage(k: KitContent, ask: Ask): Promise<{ locked: boolean; course: KitCourse }> {
  const course = await kitCourse(k);
  const v = kitVerdict(k, course, ask, "free");
  if (!course || v === "unknown") throw new Error(`${k.kit.id}: who may open ${JSON.stringify(ask)} is not known`);
  return { locked: v === "pro", course };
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
