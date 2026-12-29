import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitSoon } from "@/components/course-kit/pages/soon";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { isLocale, LOCALES } from "@/lib/i18n/config";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/studio">): Promise<Metadata> {
  const { lang } = await params;
  const L = ENG2.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(ENG2, lang, "/studio", `${L.playground} — HSC English 2nd Paper`, L.playgroundText);
}

export default async function EnglishStudio({ params }: PageProps<"/[lang]/english-2nd/studio">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = ENG2.labels(lang);
  return <KitSoon course={ENG2} lang={lang} title={L.playground} text={L.playgroundText} />;
}
