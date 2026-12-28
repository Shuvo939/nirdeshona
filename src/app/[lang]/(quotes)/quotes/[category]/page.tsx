import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { QuotesHome } from "@/components/quotes/quotes-home";
import { getCategory, getSection } from "@/lib/content/queries";
import { isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

async function load(lang: string, slug: string) {
  if (!isLocale(lang)) notFound();
  const section = await getSection("quotes");
  if (!section?.isActive) notFound();
  const topic = await getCategory(section.id, slug);
  if (!topic?.isActive) notFound();
  return { locale: lang as Locale, topic };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/[category]">): Promise<Metadata> {
  const { lang, category } = await params;
  const { locale, topic } = await load(lang, category);
  const L = getDict(locale).quotes;
  return {
    title: `${pick(topic, "name", locale)} · ${L.space.name}`,
    description: pick(topic, "description", locale) || L.space.tagline,
    alternates: { canonical: absoluteUrl(locale, `/quotes/${category}`) },
  };
}

/** One topic's quotes. */
export default async function QuoteTopicPage({ params }: PageProps<"/[lang]/quotes/[category]">) {
  const { lang, category } = await params;
  const { locale, topic } = await load(lang, category);
  return <QuotesHome locale={locale} view="all" topic={{ slug: topic.slug, name: pick(topic, "name", locale), text: pick(topic, "description", locale) }} />;
}
