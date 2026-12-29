"use server";

import { LessonBody } from "@/components/course-kit/lesson-body";
import { getSessionUser, sessionCheckFailed } from "@/lib/auth/session";
import { kitLessonFor } from "@/lib/course-kit/access";
import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import { readKey } from "@/lib/course-kit/kit";
import { isLocale } from "@/lib/i18n/config";

/**
 * A Pro lesson's body for a learner who may open it: rendered on the server and streamed to the
 * page, so the static page never carries the Pro content. Null when the learner may not open it,
 * "later" when that can't be known just now.
 */
export async function loadProLesson(lang: string, key: string) {
  if (!isLocale(lang) || typeof key !== "string") return null;
  const at = readKey(key);
  if (!at) return null;
  const content = await kitContent(at.kit.id);
  const found = byKeyIn(content, key);
  if (!found) return null;
  const user = await getSessionUser().catch(() => null);
  if (!user) return (await sessionCheckFailed()) ? "later" : null;
  const open = await kitLessonFor(content, user.id, key);
  if (open !== "open") return open === "unknown" ? "later" : null;
  return <LessonBody course={content} chapterSlug={found.chapter.slug} lessonSlug={found.lesson.slug} locale={lang} />;
}
