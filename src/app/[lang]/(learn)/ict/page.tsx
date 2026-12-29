import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitHome } from "@/components/course-kit/pages/home";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { ICT } from "@/lib/ict/kit";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: L.name, description: L.text, alternates: { canonical: `/${lang}/ict`, languages: { bn: "/bn/ict", en: "/en/ict" } } };
}

export default async function IctHome({ params }: PageProps<"/[lang]/ict">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitHome course={ICT} lang={lang} />;
}
