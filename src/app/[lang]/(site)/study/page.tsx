import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudyHub } from "@/components/study/study-hub";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export async function generateMetadata({ params }: PageProps<"/[lang]/study">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study;
  return { title: t.hub.title, description: t.hub.text, alternates: { canonical: `/${lang}/study`, languages: { bn: "/bn/study", en: "/en/study" } } };
}

export default async function StudyPage({ params }: PageProps<"/[lang]/study">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <StudyHub lang={lang} />;
}
