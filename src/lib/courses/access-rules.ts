/*
 * Pure rules for who may open what in a course (tested in access-rules.test.ts; the database
 * side is in access.ts). A course is free, Pro, or mixed (free lessons with Pro ones in it).
 */

export type CourseAccess = "free" | "pro" | "mixed";
export type Tier = "free" | "pro";

/** The tools of a built-in course that can be made Pro, in the order the admin shows them. */
export const PRO_TOOLS = ["labs", "challenges", "playground", "tests", "tutor"] as const;
export type ProTool = (typeof PRO_TOOLS)[number];
export const isProTool = (k: string): k is ProTool => (PRO_TOOLS as readonly string[]).includes(k);

/** May a learner with this tier open the lesson? Free previews always open. */
export function lessonOpen(access: CourseAccess, lesson: { pro: boolean; preview: boolean }, tier: Tier): boolean {
  if (tier === "pro" || lesson.preview) return true;
  if (access === "free") return true;
  if (access === "pro") return false;
  return !lesson.pro;
}

/**
 * Without enrolling, only demo lessons open (Admin: "free preview"). When a course has none chosen its first ones are:
 * two of a longer course, one of a short one; never a Pro lesson or a quiz. Returns their places in the list.
 */
export function demoLessons(access: CourseAccess, lessons: readonly { pro: boolean; preview: boolean; quiz?: boolean }[]): number[] {
  const chosen = lessons.flatMap((l, i) => (l.preview ? [i] : []));
  if (chosen.length || access === "pro") return chosen;
  return lessons.flatMap((l, i) => (l.pro || l.quiz ? [] : [i])).slice(0, lessons.length >= 8 ? 2 : 1);
}

/** Is the lesson Pro for display (a lock badge), whoever looks? */
export function lessonIsPro(access: CourseAccess, lesson: { pro: boolean; preview: boolean }): boolean {
  return !lessonOpen(access, lesson, "free");
}

/** May the learner use a tool of a built-in course? A fully Pro course locks every tool for free learners. */
export function toolOpen(access: CourseAccess, proTools: readonly string[], tool: ProTool, tier: Tier): boolean {
  if (tier === "pro" || access === "free") return true;
  if (access === "pro") return false;
  return !proTools.includes(tool);
}

/** Does the course sell anything (shows a Pro badge and the price)? */
export function hasPro(access: CourseAccess, lessons: { pro: boolean }[], proTools: readonly string[]): boolean {
  if (access === "pro") return true;
  if (access === "free") return false;
  return lessons.some((l) => l.pro) || proTools.length > 0;
}

/** Which lessons become Pro when a course is split in one go: the first `free` of every chapter stay open, and the first chapter whole when asked. */
export function proSplit(chapters: readonly (readonly string[])[], free: number, firstWhole: boolean): string[] {
  return chapters.flatMap((lessons, i) => (i === 0 && firstWhole ? [] : lessons.slice(free)));
}
