import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { QuotesHome } from "@/components/quotes/quotes-home";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/all">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").quotes;
  return { title: L.allQuotes, description: L.space.tagline, alternates: { canonical: absoluteUrl(isLocale(lang) ? lang : "bn", "/quotes/all"), languages: { bn: "/bn/quotes/all", en: "/en/quotes/all" } } };
}

/** Every quote, newest first, with search and filters. */
export default async function AllQuotesPage({ params }: PageProps<"/[lang]/quotes/all">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <QuotesHome locale={lang} view="all" />;
}
