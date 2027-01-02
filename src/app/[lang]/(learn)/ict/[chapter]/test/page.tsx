import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChapterTests } from "@/components/course-kit/chapter-tests";
import { KitCheck } from "@/components/course-kit/pages/check";
import { kitContent } from "@/lib/course-kit/all";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { kitMeta } from "@/lib/course-kit/meta";
import { getDict } from "@/lib/i18n/dict";
import { unitBySlug } from "@/lib/course-kit/content";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]/test">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const course = await kitContent("ict");
  const c = unitBySlug(course, chapter);
  if (!c || !isLocale(lang)) return {};
  const T = getDict(lang).ict.chapterCheck;
  return kitMeta(course, lang, `/${c.slug}/test`, `${T.title.replace("{n}", formatNumber(c.n, lang))}: ${c.title} — HSC ICT`, T.text);
}

export default async function ChapterCheckPage({ params }: PageProps<"/[lang]/ict/[chapter]/test">) {
  const { lang, chapter } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("ict");
  const c = unitBySlug(course, chapter);
  if (!c) notFound();
  return <KitCheck course={course} unit={c} lang={lang} tests={<ChapterTests chapter={c.n} locale={lang} L={course.labels(lang)} />} />;
}
