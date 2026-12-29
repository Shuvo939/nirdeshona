import { KITS } from "@/lib/course-kit/kit";

/*
 * A course row's key and its lesson page, for the browser: course-rows.ts knows the same but brings
 * every chapter's text with it.
 */
export const CHAPTER_SLUGS = KITS.ict.units;
export { lessonPathOf } from "@/lib/course-kit/kit";
