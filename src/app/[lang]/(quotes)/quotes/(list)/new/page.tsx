import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { SendQuote } from "@/components/quotes/send-quote";
import { getCategories, getSection } from "@/lib/content/queries";
import { isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { quoteAuthors } from "@/lib/quotes/queries";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/new">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").quotes;
  return { title: `${L.send.link} · ${L.space.name}`, robots: { index: false } };
}

/** Members send a quote in. Staff look at each one before it is shown. */
export default async function SendPage({ params }: PageProps<"/[lang]/quotes/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).quotes;
  const section = await getSection("quotes").catch(() => null);
  const [topics, authors] = await Promise.all([section ? getCategories(section.id) : [], quoteAuthors(lang, 500).catch(() => [])]);
  return (
    <QuotesFrame locale={lang} title={L.send.title} text={L.send.text}>
      <SendQuote locale={lang} labels={L} topics={topics.map((c) => ({ id: c.id, name: pick(c, "name", lang) }))} authors={[...new Set(authors.map((a) => a.author))]} />
    </QuotesFrame>
  );
}
