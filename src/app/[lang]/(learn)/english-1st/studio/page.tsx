import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitSoon } from "@/components/course-kit/pages/soon";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/studio">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng1");
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(course, lang, "/studio", `${L.playground} — ${L.name}`, L.playgroundText);
}

export default async function EnglishFirstStudio({ params }: PageProps<"/[lang]/english-1st/studio">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("eng1");
  const L = course.labels(lang);
  return <KitSoon course={course} lang={lang} title={L.playground} text={L.playgroundText} />;
}
