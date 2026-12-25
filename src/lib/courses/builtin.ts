import { ictLessonPath } from "@/lib/ict/course-rows";

/*
 * Courses whose lessons live in code: their lesson pages are their own (the course player of that
 * course), so links to a lesson go there instead of /courses/<slug>/learn/<id>.
 */

/** The page of a built-in lesson, or null when the lesson is an ordinary one. */
export function builtinLessonPath(builtin: string | null | undefined, builtinKey: string | null | undefined): string | null {
  if (!builtin || !builtinKey) return null;
  if (builtin === "ict") return ictLessonPath(builtinKey);
  return null;
}

/** The course's own home inside its player (built-in courses), else null. */
export function builtinHome(builtin: string | null | undefined): string | null {
  return builtin === "ict" ? "/ict" : null;
}
