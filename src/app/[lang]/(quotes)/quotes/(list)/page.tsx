import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { QuotesHome } from "@/components/quotes/quotes-home";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").quotes;
  return { title: L.space.name, description: L.space.tagline, alternates: { canonical: absoluteUrl(isLocale(lang) ? lang : "bn", "/quotes"), languages: { bn: "/bn/quotes", en: "/en/quotes" } } };
}

/** The quotes home: today's quote, then a mix for the reader. */
export default async function QuotesPage({ params }: PageProps<"/[lang]/quotes">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <QuotesHome locale={lang} view="home" />;
}
