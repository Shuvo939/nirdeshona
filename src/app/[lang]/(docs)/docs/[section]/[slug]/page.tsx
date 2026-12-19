import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { readDoc } from "@/lib/docs/server";
import { DocView } from "@/components/docs/doc-view";
import { DOC_SECTIONS, getDoc, neighbours, pagesOf } from "@/lib/docs";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

// Public docs are built at deploy and served from cache: no database, no session.
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) =>
    DOC_SECTIONS.filter((s) => !s.team).flatMap((s) =>
      pagesOf(lang, s.id).map((p) => ({ lang, section: s.id, slug: p.slug })),
    ),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/docs/[section]/[slug]">): Promise<Metadata> {
  const { lang, section, slug } = await params;
  if (!isLocale(lang)) return {};
  const d = getDoc(lang, section, slug);
  if (!d) return {};
  const path = `/docs/${section}/${slug}`;
  return {
    title: `${d.page.title} · ${getDict(lang).docs.title}`,
    description: d.page.description,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { bn: `/bn${path}`, en: `/en${path}` },
    },
  };
}

export default async function DocPageRoute({
  params,
}: PageProps<"/[lang]/docs/[section]/[slug]">) {
  const { lang, section, slug } = await params;
  if (
    !isLocale(lang) ||
    DOC_SECTIONS.find((s) => s.id === section)?.team !== false
  )
    notFound();
  const d = getDoc(lang, section, slug);
  if (!d) notFound();
  const { prev, next } = neighbours(lang, d.page);
  return (
    <DocView
      locale={lang}
      page={await readDoc(d.page)}
      fallback={d.fallback}
      prev={prev}
      next={next}
    />
  );
}
