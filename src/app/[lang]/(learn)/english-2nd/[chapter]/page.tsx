import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitUnit } from "@/components/course-kit/pages/unit";
import { unitBySlug, writtenUnits } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { isLocale, LOCALES } from "@/lib/i18n/config";

export const dynamicParams = false;
export const revalidate = 3600;
export const generateStaticParams = () => LOCALES.flatMap((lang) => writtenUnits(ENG2).map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = unitBySlug(ENG2, chapter);
  return c ? kitMeta(ENG2, lang, `/${c.slug}`, `${c.title} — HSC English 2nd Paper`, c.blurb) : {};
}

export default async function ModulePage({ params }: PageProps<"/[lang]/english-2nd/[chapter]">) {
  const { lang, chapter } = await params;
  const c = unitBySlug(ENG2, chapter);
  if (!isLocale(lang) || !c?.lessons.length) notFound();
  return <KitUnit course={ENG2} unit={c} lang={lang} />;
}
