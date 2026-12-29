"use server";

import { LessonBody } from "@/components/course-kit/lesson-body";
import { getSessionUser } from "@/lib/auth/session";
import { byKey } from "@/lib/ict/content";
import { ictCourse, ictLessonOpen, ictTier } from "@/lib/ict/course";
import { isLocale } from "@/lib/i18n/config";

/**
 * A Pro lesson's body for a learner who may open it: rendered on the server and streamed to the
 * page, so the static page never carries the Pro content. Null when the learner may not open it.
 */
export async function loadProLesson(lang: string, key: string) {
  if (!isLocale(lang) || typeof key !== "string") return null;
  const found = byKey(key);
  if (!found) return null;
  const user = await getSessionUser().catch(() => null);
  if (!user) return null;
  const course = await ictCourse().catch(() => null);
  if (!ictLessonOpen(course, key, await ictTier(user.id, course))) return null;
  return <LessonBody chapterSlug={found.chapter.slug} lessonSlug={found.lesson.slug} locale={lang} />;
}
