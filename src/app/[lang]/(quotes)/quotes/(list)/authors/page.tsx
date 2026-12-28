import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthorList } from "@/components/quotes/author-list";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { quoteAuthors } from "@/lib/quotes/queries";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/authors">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").quotes;
  return { title: `${L.space.authors} · ${L.space.name}`, description: L.authorsText, alternates: { canonical: absoluteUrl(isLocale(lang) ? lang : "bn", "/quotes/authors"), languages: { bn: "/bn/quotes/authors", en: "/en/quotes/authors" } } };
}

/** Everyone whose words are here, by letter, with a search. */
export default async function AuthorsPage({ params }: PageProps<"/[lang]/quotes/authors">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).quotes;
  const authors = await quoteAuthors(lang, 1000).catch(() => []);
  return (
    <QuotesFrame locale={lang} title={L.space.authors} text={L.authorsText}>
      <AuthorList locale={lang} authors={authors} labels={L} />
    </QuotesFrame>
  );
}
