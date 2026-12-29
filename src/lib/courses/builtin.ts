import { isKitId, keyOfKit, KITS, lessonPathOf } from "@/lib/course-kit/kit";
import { ictLessonPath } from "@/lib/ict/course-rows";

/*
 * Courses whose lessons live in code: their lesson pages are their own (the course player of that
 * course), so links to a lesson go there instead of /courses/<slug>/learn/<id>.
 */

/** The page of a built-in lesson, or null when the lesson is an ordinary one. */
export function builtinLessonPath(builtin: string | null | undefined, builtinKey: string | null | undefined): string | null {
  if (!builtin || !builtinKey) return null;
  if (builtin === "ict") return ictLessonPath(builtinKey);
  // Other courses of the kit: the row's key is the lesson's address.
  return isKitId(builtin) && keyOfKit(KITS[builtin], builtinKey) ? lessonPathOf(builtinKey) : null;
}

export { builtinHome } from "./builtin-home";
