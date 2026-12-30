import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitCheck } from "@/components/course-kit/pages/check";
import { kitContent } from "@/lib/course-kit/all";
import { unitBySlug } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { unitNo } from "@/lib/course-kit/numbers";
import { formatNumber, isLocale } from "@/lib/i18n/config";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/[chapter]/test">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const course = await kitContent("eng1");
  const c = unitBySlug(course, chapter);
  if (!c || !isLocale(lang)) return {};
  const T = course.labels(lang).chapterCheck;
  return kitMeta(course, lang, `/${c.slug}/test`, `${T.title.replace("{n}", formatNumber(unitNo(course.kit, c.n), lang))}: ${c.title} — ${course.labels("en").name}`, T.text);
}

export default async function EnglishFirstCheck({ params }: PageProps<"/[lang]/english-1st/[chapter]/test">) {
  const { lang, chapter } = await params;
  const course = await kitContent("eng1");
  const c = unitBySlug(course, chapter);
  if (!isLocale(lang) || !c?.lessons.length) notFound();
  return <KitCheck course={course} unit={c} lang={lang} />;
}
