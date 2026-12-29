import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitCheck } from "@/components/course-kit/pages/check";
import { unitBySlug, writtenUnits } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";

export const dynamicParams = false;
// As lessons: a page made just before staff changed who may open it heals by itself.
export const revalidate = 300;
export const generateStaticParams = () => LOCALES.flatMap((lang) => writtenUnits(ENG2).map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/[chapter]/test">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = unitBySlug(ENG2, chapter);
  if (!c || !isLocale(lang)) return {};
  const T = ENG2.labels(lang).chapterCheck;
  return kitMeta(ENG2, lang, `/${c.slug}/test`, `${T.title.replace("{n}", formatNumber(c.n, lang))}: ${c.title} — HSC English 2nd Paper`, T.text);
}

export default async function ModuleCheckPage({ params }: PageProps<"/[lang]/english-2nd/[chapter]/test">) {
  const { lang, chapter } = await params;
  const c = unitBySlug(ENG2, chapter);
  if (!isLocale(lang) || !c?.lessons.length) notFound();
  return <KitCheck course={ENG2} unit={c} lang={lang} />;
}
