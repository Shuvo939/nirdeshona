import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitLabs } from "@/components/course-kit/pages/labs";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/lab">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng2");
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(course, lang, "/lab", `${L.labs} — ${L.name}`, L.labsText);
}

export default async function EnglishLabs({ params }: PageProps<"/[lang]/english-2nd/lab">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("eng2");
  return <KitLabs course={course} lang={lang} />;
}
