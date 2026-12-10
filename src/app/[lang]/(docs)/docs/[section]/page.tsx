import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SectionView } from "@/components/docs/doc-view";
import { DOC_SECTIONS, pagesOf, sectionOf } from "@/lib/docs";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) =>
    DOC_SECTIONS.filter((s) => !s.team).map((s) => ({ lang, section: s.id })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/docs/[section]">): Promise<Metadata> {
  const { lang, section } = await params;
  const s = sectionOf(section);
  if (!isLocale(lang) || !s) return {};
  return {
    title: `${s.title[lang]} · ${getDict(lang).docs.title}`,
    description: s.blurb[lang],
    alternates: { canonical: `/${lang}/docs/${section}` },
  };
}

export default async function DocSectionRoute({
  params,
}: PageProps<"/[lang]/docs/[section]">) {
  const { lang, section } = await params;
  const s = sectionOf(section);
  if (!isLocale(lang) || !s || s.team) notFound();
  return (
    <SectionView locale={lang} id={section} pages={pagesOf(lang, section)} />
  );
}
