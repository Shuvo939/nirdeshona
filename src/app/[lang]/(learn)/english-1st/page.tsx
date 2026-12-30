import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitHome } from "@/components/course-kit/pages/home";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng1");
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(course, lang, "", L.name, L.text);
}

export default async function EnglishFirstHome({ params }: PageProps<"/[lang]/english-1st">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("eng1");
  return <KitHome course={course} lang={lang} />;
}
