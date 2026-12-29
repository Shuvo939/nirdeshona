import { KnowledgeCheck } from "@/components/course-kit/lesson-client";
import { lessonKeyIn, type KitContent, type SlimLesson } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import { checkKey, pickChecks } from "@/lib/ict/chapter-check";

/** The check at a unit's end, from the questions of these lessons: only those the gate said are open (openChecks). */
export async function UnitCheck({ course, n, lessons, locale }: { course: KitContent; n: number; lessons: SlimLesson[]; locale: Locale }) {
  const all = await Promise.all(lessons.filter((l) => !l.extra).map(async (l) => ({ checks: await course.checks(lessonKeyIn(course.kit, { n }, l)) })));
  return <KnowledgeCheck checks={pickChecks(all)} lesson={checkKey(n, course.kit.unit)} L={course.labels(locale)} locale={locale} />;
}
