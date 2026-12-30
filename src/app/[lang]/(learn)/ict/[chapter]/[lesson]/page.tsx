import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { KitLesson } from "@/components/course-kit/pages/lesson";
import { findIn, lessonKeyIn, movedIn } from "@/lib/course-kit/content";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]/[lesson]">): Promise<Metadata> {
  const { lang, chapter, lesson } = await params;
  const course = await kitContent("ict");
  const f = findIn(course, chapter, lesson);
  if (!f) return {};
  const { objectives } = await course.lesson(lessonKeyIn(course.kit, f.chapter, f.lesson));
  return { title: `${f.lesson.title} — HSC ICT`, description: objectives.join(" · "), alternates: { canonical: `/${lang}/ict/${f.chapter.slug}/${f.lesson.slug}` } };
}

export default async function LessonPage({ params }: PageProps<"/[lang]/ict/[chapter]/[lesson]">) {
  const { lang, chapter, lesson } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("ict");
  const f = findIn(course, chapter, lesson);
  if (!f) {
    const moved = movedIn(course, chapter, lesson);
    if (moved) permanentRedirect(href(lang, `/ict/${moved.chapter.slug}/${moved.lesson.slug}`));
    notFound();
  }
  return <KitLesson course={course} found={f} lang={lang} />;
}
