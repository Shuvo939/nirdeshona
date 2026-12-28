import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SetTiles } from "@/components/quotes/my-sets";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { SavedQuotes } from "@/components/quotes/saved-quotes";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/collections">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").quotes;
  return { title: `${L.space.sets} · ${L.space.name}`, robots: { index: false } };
}

/** What the reader saved. The page is the same for everyone; their own quotes load in the browser. */
export default async function CollectionsPage({ params }: PageProps<"/[lang]/quotes/collections">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).quotes;
  return (
    <QuotesFrame locale={lang} title={L.space.sets} text={L.setsText}>
      <div className="flex flex-col gap-2 sm:gap-4">
        <SetTiles locale={lang} labels={L} />
        <SavedQuotes locale={lang} labels={L} />
      </div>
    </QuotesFrame>
  );
}
