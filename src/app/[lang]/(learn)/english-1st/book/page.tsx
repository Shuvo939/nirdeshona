import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitPart } from "@/components/course-kit/pages/part";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/book">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng1");
  const locale = isLocale(lang) ? lang : "bn";
  const part = course.kit.parts!.find((p) => p.id === "book")!;
  return kitMeta(course, lang, "/book", `${part[locale].title} — ${course.labels(locale).name}`, part[locale].text);
}

export default async function EnglishFirstBook({ params }: PageProps<"/[lang]/english-1st/book">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitPart course={await kitContent("eng1")} id="book" lang={lang} />;
}
