import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitHome } from "@/components/course-kit/pages/home";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: L.name, description: L.text, alternates: { canonical: `/${lang}/ict`, languages: { bn: "/bn/ict", en: "/en/ict" } } };
}

export default async function IctHome({ params }: PageProps<"/[lang]/ict">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitHome course={await kitContent("ict")} lang={lang} />;
}
