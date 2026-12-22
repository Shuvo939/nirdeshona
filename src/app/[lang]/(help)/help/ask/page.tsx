import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SupportChat } from "@/components/help/support-chat";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export async function generateMetadata({ params }: PageProps<"/[lang]/help/ask">): Promise<Metadata> {
  const { lang } = await params;
  const A = getDict(isLocale(lang) ? lang : "bn").help.agent;
  return { title: `${A.name} · ${A.role}`, description: A.askText, alternates: { canonical: `/${lang}/help/ask` }, robots: { index: false, follow: true } };
}

/** The help centre's chat with Sathi: full height, no footer, its own composer. */
export default async function AskPage({ params, searchParams }: PageProps<"/[lang]/help/ask">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 600) : "";
  return (
    <>
      <style>{"[data-help-footer],[data-tabbar]{display:none}"}</style>
      <SupportChat key={q} locale={lang} labels={getDict(lang).help.agent} initial={q || undefined} />
    </>
  );
}
