import "server-only";

import { and, eq } from "drizzle-orm";

import { completeLesson, enroll, getEnrollment, touchLesson } from "@/lib/courses";
import { courseTier, demoLessons, lessonOpen, toolOpen, type CourseAccess, type ProTool, type Tier } from "@/lib/courses/access";
import { db } from "@/lib/db";
import { certificates } from "@/lib/db/schema";
import { checkChapter } from "@/lib/ict/chapter-check";

import { allLessons, rowKeyIn, type KitContent } from "./content";
import { pageFacts, readFacts, type Facts } from "./facts";

/*
 * A kit course's facts (as staff set them; lib/course-kit/facts.ts) and who may open what in it. The lesson
 * pages are static and the same for everyone; this decides on the server what each learner gets. Whether a
 * learner has bought the course always comes from the database.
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

function courseFrom(k: KitContent, f: Facts | null): KitCourse | null {
  if (!f) return null;
  const { v: _v, lessons, ...c } = f;
  // A renamed lesson keeps its old row.
  const keyOf = new Map(allLessons(k).map((x) => [rowKeyIn(k.kit, x.chapter, x.lesson), x.key]));
  const rows = new Map(Object.entries(lessons).map(([key, l]) => [keyOf.get(key) ?? key, l]));
  // No demo lesson chosen: the first ones of the course, in its own order.
  const order = allLessons(k).flatMap(({ key }) => (rows.has(key) ? [key] : []));
  // A course not published yet (or taken back) has no demo lessons: only those who are in it read it, and only staff can get in (enroll).
  if (c.status !== "published") for (const [key, l] of rows) rows.set(key, { ...l, preview: false });
  else for (const i of demoLessons(c.access, order.map((key) => rows.get(key)!))) rows.set(order[i], { ...rows.get(order[i])!, preview: true });
  return { ...c, lessons: rows };
}

const memory = new Map<string, { at: number; facts: Facts }>();
/**
 * For APIs, whose answers are not kept: the course's facts, read at most once a minute per Worker (./facts.ts). Throws when they
 * can't be read; null = no such row. Pages are kept for long, so they ask lockedPage, which looks at the file itself.
 */
export async function kitCourse(k: KitContent): Promise<KitCourse | null> {
  const had = memory.get(k.kit.id);
  if (had && Date.now() - had.at < 60_000) return courseFrom(k, had.facts);
  const facts = await readFacts(k.kit.id);
  // Not remembered when missing: the row may come any moment (the content seed).
  if (facts) memory.set(k.kit.id, { at: Date.now(), facts });
  return courseFrom(k, facts);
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

/** Whoever asks: "guest" = not enrolled in the course (signed in or not), else what the enrolled learner has. */
export type Reader = "guest" | Tier;

/**
 * May it be opened? "enrol" = open to everyone who enrols (docs/DESKTOP_UI.md, part F: without enrolling only the demo lessons open, in a free course too). "unknown" = the course's facts are missing (couldn't be read, no row yet): nothing Pro may go out then, and
 * nobody is told to buy either; pages fail (the last good one stays), APIs say "try again" (closedBy).
 */
export type Verdict = "open" | "enrol" | "pro" | "unknown";

/** What is asked for. Every entrance of every course (lib/course-kit/doors.ts) asks with one of these; no course has a check of its own. */
export type Ask =
  | { lesson: string }
  /** To keep something the learner did in a lesson (progress, answers): enrolled learners only, also in a demo lesson. */
  | { keep: string }
  | { tool: ProTool }
  /** A practice set, by its place in its item (1 = the first). */
  | { set: number }
  /** The check at a unit's end: open when some of the unit's lessons are; its questions come from those only (openChecks). */
  | { check: number };

/** What saving the progress of a lesson or a unit check asks for ("ch3/conversion", "ch3/test"). */
export function askOf(key: string): Ask {
  const n = checkChapter(key);
  return n === null ? { keep: key } : { check: n };
}

/** The one place where it is decided. */
export function kitVerdict(k: KitContent, c: KitCourse | null, ask: Ask, tier: Reader): Verdict {
  if (!c) return "unknown";
  if (tier === "guest") {
    if ("lesson" in ask && c.lessons.get(ask.lesson)?.preview) return "open";
    const v = kitVerdict(k, c, ask, "free");
    return v === "open" ? "enrol" : v;
  }
  if ("keep" in ask) return kitVerdict(k, c, { lesson: ask.keep }, tier);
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

const unitVerdicts = (k: KitContent, c: KitCourse, n: number, tier: Reader) => (k.units.find((u) => u.n === n)?.lessons ?? []).map((l) => kitVerdict(k, c, { lesson: `${k.kit.unit}${n}/${l.slug}` }, tier));

/** The lessons of a unit whose questions may be shown at this tier. */
export function openChecks(k: KitContent, c: KitCourse | null, n: number, tier: Reader) {
  const lessons = k.units.find((u) => u.n === n)?.lessons ?? [];
  return lessons.filter((l) => kitVerdict(k, c, { lesson: `${k.kit.unit}${n}/${l.slug}` }, tier) === "open");
}

export type Asked = { verdict: Verdict; course: KitCourse | null; tier: Reader };

/** The same for one learner: reads the course and, only when it matters, their place in it and their tier; a failed read is "unknown". */
export async function kitAsk(k: KitContent, userId: string | null | undefined, ask: Ask): Promise<Asked> {
  try {
    const course = await kitCourse(k);
    const guest = kitVerdict(k, course, ask, "guest");
    // Nothing is known of the course, or it is open to everyone: no need to know who asks.
    if (!course || guest === "open" || !userId) return { verdict: guest, course, tier: "guest" };
    const enrolled = !!(await getEnrollment(userId, course.id));
    if (!enrolled && guest === "enrol") return { verdict: guest, course, tier: "guest" };
    const free = kitVerdict(k, course, ask, "free");
    // (A unit's check may still be longer for a Pro learner.)
    if (enrolled && free === "open" && !("check" in ask && openChecks(k, course, ask.check, "free").length < openChecks(k, course, ask.check, "pro").length)) return { verdict: free, course, tier: "free" };
    const tier = await kitTier(userId, course);
    // Bought, but not in the course yet: enrol, not buy.
    if (!enrolled) return { verdict: kitVerdict(k, course, ask, tier) === "open" ? "enrol" : guest, course, tier: "guest" };
    return { verdict: kitVerdict(k, course, ask, tier), course, tier };
  } catch (err) {
    console.error(`[course ${k.kit.id}] access unknown:`, err instanceof Error ? err.message : err);
    return { verdict: "unknown", course: null, tier: "guest" };
  }
}
export const kitMay = async (k: KitContent, userId: string | null | undefined, ask: Ask): Promise<Verdict> => (await kitAsk(k, userId, ask)).verdict;

/** The facts as they are this moment, for what is made once and kept. */
export const kitCourseNow = async (k: KitContent) => courseFrom(k, await pageFacts(k.kit.id));

/** Why a part isn't in the page itself: it opens by enrolling, or by buying. */
export type Lock = "enrol" | "pro";
/** For a page made the same for everyone: what must it leave out for those not enrolled? Null = nothing. Facts that can't be read fail the page, so its last good copy stays. */
export async function lockedPage(k: KitContent, ask: Ask): Promise<{ locked: Lock | null; course: KitCourse }> {
  const course = await kitCourseNow(k);
  const v = kitVerdict(k, course, ask, "guest");
  if (!course || v === "unknown") throw new Error(`${k.kit.id}: who may open ${JSON.stringify(ask)} is not known`);
  return { locked: v === "open" ? null : v, course };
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

/** A finished lesson counts in the course system too: mark it, issue the certificate at the end. (Only enrolled learners get here; the enrolment is made sure of.) */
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
