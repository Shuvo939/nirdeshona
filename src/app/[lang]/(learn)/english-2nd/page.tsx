import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitHome } from "@/components/course-kit/pages/home";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { isLocale, LOCALES } from "@/lib/i18n/config";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd">): Promise<Metadata> {
  const { lang } = await params;
  const L = ENG2.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(ENG2, lang, "", L.name, L.text);
}

export default async function EnglishHome({ params }: PageProps<"/[lang]/english-2nd">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitHome course={ENG2} lang={lang} />;
}
