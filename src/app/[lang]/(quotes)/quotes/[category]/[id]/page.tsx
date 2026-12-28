import type { Metadata } from "next";

import { QuotePage, quoteMetadata } from "@/components/quotes/quote-page";

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/[category]/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  return quoteMetadata(lang, id);
}

/** One quote, addressed by its id. */
export default async function Page({ params }: PageProps<"/[lang]/quotes/[category]/[id]">) {
  const { lang, category, id } = await params;
  return <QuotePage lang={lang} category={category} id={id} />;
}
