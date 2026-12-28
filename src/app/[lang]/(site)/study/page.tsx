import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudyHub, type StudyPick } from "@/components/study/study-hub";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export async function generateMetadata({ params }: PageProps<"/[lang]/study">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study;
  return { title: t.hub.title, description: t.hub.text, alternates: { canonical: `/${lang}/study`, languages: { bn: "/bn/study", en: "/en/study" } } };
}

export default async function StudyPage({ params, searchParams }: PageProps<"/[lang]/study">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const pick: StudyPick = {};
  for (const k of ["level", "group", "subject", "kind", "q", "all"] as const) {
    const v = sp[k];
    if (typeof v === "string" && v.trim()) pick[k] = v.trim().slice(0, 60);
  }
  return <StudyHub lang={lang} pick={pick} />;
}
