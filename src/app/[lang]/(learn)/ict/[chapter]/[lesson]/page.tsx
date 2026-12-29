import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { KitLesson } from "@/components/course-kit/pages/lesson";
import { findIn } from "@/lib/course-kit/content";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { ALL_LESSONS, findLesson, lessonByOldSlug } from "@/lib/ict/content";
import { ICT } from "@/lib/ict/kit";
import { href } from "@/lib/utils";

export const dynamicParams = false;
// Static, refreshed when staff change who may open a lesson (and every five minutes).
export const revalidate = 300;
// Old addresses of lessons that were split or renamed (`row`) are built too, and redirect to the new page.
export const generateStaticParams = () =>
  LOCALES.flatMap((lang) =>
    ALL_LESSONS.flatMap((x) => [{ lang, chapter: x.chapter.slug, lesson: x.lesson.slug }, ...(x.lesson.row && x.lesson.row !== x.lesson.slug ? [{ lang, chapter: x.chapter.slug, lesson: x.lesson.row }] : [])]),
  );

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]/[lesson]">): Promise<Metadata> {
  const { lang, chapter, lesson } = await params;
  const f = findLesson(chapter, lesson);
  if (!f) return {};
  return { title: `${f.lesson.title} — HSC ICT`, description: f.lesson.objectives.join(" · "), alternates: { canonical: `/${lang}/ict/${f.chapter.slug}/${f.lesson.slug}` } };
}

export default async function LessonPage({ params }: PageProps<"/[lang]/ict/[chapter]/[lesson]">) {
  const { lang, chapter, lesson } = await params;
  if (!isLocale(lang)) notFound();
  const f = findLesson(chapter, lesson);
  if (!f) {
    const moved = lessonByOldSlug(chapter, lesson);
    if (moved) permanentRedirect(href(lang, `/ict/${moved.chapter.slug}/${moved.lesson.slug}`));
    notFound();
  }
  return <KitLesson course={ICT} found={findIn(ICT, chapter, lesson)!} lang={lang} />;
}
