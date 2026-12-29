import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitLesson } from "@/components/course-kit/pages/lesson";
import { findIn, lessonKeyIn } from "@/lib/course-kit/content";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that isn't in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/[chapter]/[lesson]">): Promise<Metadata> {
  const { lang, chapter, lesson } = await params;
  const course = await kitContent("eng2");
  const f = findIn(course, chapter, lesson);
  if (!f) return {};
  const { objectives } = await course.lesson(lessonKeyIn(course.kit, f.chapter, f.lesson));
  return kitMeta(course, lang, `/${f.chapter.slug}/${f.lesson.slug}`, `${f.lesson.title} — HSC English 2nd Paper`, objectives.join(" · "));
}

export default async function LessonPage({ params }: PageProps<"/[lang]/english-2nd/[chapter]/[lesson]">) {
  const { lang, chapter, lesson } = await params;
  const course = await kitContent("eng2");
  const f = findIn(course, chapter, lesson);
  if (!isLocale(lang) || !f) notFound();
  return <KitLesson course={course} found={f} lang={lang} />;
}
