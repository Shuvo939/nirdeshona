import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChapterTests } from "@/components/course-kit/chapter-tests";
import { KitCheck } from "@/components/course-kit/pages/check";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { chapterBySlug, CHAPTERS } from "@/lib/ict/content";
import { unitBySlug } from "@/lib/course-kit/content";
import { ICT } from "@/lib/ict/kit";

export const dynamicParams = false;
// As lessons: a page made just before staff changed who may open it heals by itself.
export const revalidate = 300;
export const generateStaticParams = () => LOCALES.flatMap((lang) => CHAPTERS.map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]/test">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = chapterBySlug(chapter);
  if (!c || !isLocale(lang)) return {};
  const T = getDict(lang).ict.chapterCheck;
  return { title: `${T.title.replace("{n}", formatNumber(c.n, lang))}: ${c.title} — HSC ICT`, description: T.text, alternates: { canonical: `/${lang}/ict/${c.slug}/test` } };
}

export default async function ChapterCheckPage({ params }: PageProps<"/[lang]/ict/[chapter]/test">) {
  const { lang, chapter } = await params;
  if (!isLocale(lang)) notFound();
  const c = chapterBySlug(chapter);
  if (!c) notFound();
  return <KitCheck course={ICT} unit={unitBySlug(ICT, c.slug)!} lang={lang} tests={<ChapterTests chapter={c.n} locale={lang} L={ICT.labels(lang)} />} />;
}
