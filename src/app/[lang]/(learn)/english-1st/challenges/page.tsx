import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitSoon } from "@/components/course-kit/pages/soon";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/challenges">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng1");
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(course, lang, "/challenges", `${L.challenges} — ${L.name}`, L.challengesText);
}

export default async function EnglishFirstChallenges({ params }: PageProps<"/[lang]/english-1st/challenges">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("eng1");
  const L = course.labels(lang);
  return <KitSoon course={course} lang={lang} title={L.challenges} text={L.challengesText} />;
}
