import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChapterTests } from "@/components/course-kit/chapter-tests";
import { KitUnit } from "@/components/course-kit/pages/unit";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { chapterBySlug, CHAPTERS } from "@/lib/ict/content";
import { unitBySlug } from "@/lib/course-kit/content";
import { ICT } from "@/lib/ict/kit";

export const dynamicParams = false;
// As lessons: a page made just before staff changed who may open it heals by itself.
export const revalidate = 300;
export const generateStaticParams = () => LOCALES.flatMap((lang) => CHAPTERS.map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = chapterBySlug(chapter);
  if (!c) return {};
  return { title: `${c.title} — HSC ICT অধ্যায় ${c.n}`, description: c.blurb, alternates: { canonical: `/${lang}/ict/${c.slug}` } };
}

export default async function ChapterPage({ params }: PageProps<"/[lang]/ict/[chapter]">) {
  const { lang, chapter } = await params;
  if (!isLocale(lang)) notFound();
  const c = chapterBySlug(chapter);
  if (!c) notFound();
  return <KitUnit course={ICT} unit={unitBySlug(ICT, c.slug)!} lang={lang} tests={<ChapterTests chapter={c.n} locale={lang} L={ICT.labels(lang)} />} />;
}
