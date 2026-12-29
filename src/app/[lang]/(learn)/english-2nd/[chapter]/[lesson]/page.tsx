import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitLesson } from "@/components/course-kit/pages/lesson";
import { allLessons, findIn } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { isLocale, LOCALES } from "@/lib/i18n/config";

export const dynamicParams = false;
// Static, refreshed when staff change who may open a lesson (and every five minutes).
export const revalidate = 300;
export const generateStaticParams = () => LOCALES.flatMap((lang) => allLessons(ENG2).map((x) => ({ lang, chapter: x.chapter.slug, lesson: x.lesson.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/[chapter]/[lesson]">): Promise<Metadata> {
  const { lang, chapter, lesson } = await params;
  const f = findIn(ENG2, chapter, lesson);
  return f ? kitMeta(ENG2, lang, `/${f.chapter.slug}/${f.lesson.slug}`, `${f.lesson.title} — HSC English 2nd Paper`, f.lesson.objectives.join(" · ")) : {};
}

export default async function LessonPage({ params }: PageProps<"/[lang]/english-2nd/[chapter]/[lesson]">) {
  const { lang, chapter, lesson } = await params;
  const f = findIn(ENG2, chapter, lesson);
  if (!isLocale(lang) || !f) notFound();
  return <KitLesson course={ENG2} found={f} lang={lang} />;
}
