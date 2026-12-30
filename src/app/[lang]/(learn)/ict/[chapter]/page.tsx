import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChapterTests } from "@/components/course-kit/chapter-tests";
import { KitUnit } from "@/components/course-kit/pages/unit";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";
import { unitBySlug } from "@/lib/course-kit/content";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const course = await kitContent("ict");
  const c = unitBySlug(course, chapter);
  if (!c) return {};
  return { title: `${c.title} — HSC ICT অধ্যায় ${c.n}`, description: c.blurb, alternates: { canonical: `/${lang}/ict/${c.slug}` } };
}

export default async function ChapterPage({ params }: PageProps<"/[lang]/ict/[chapter]">) {
  const { lang, chapter } = await params;
  if (!isLocale(lang)) notFound();
  const course = await kitContent("ict");
  const c = unitBySlug(course, chapter);
  if (!c) notFound();
  return <KitUnit course={course} unit={c} lang={lang} tests={<ChapterTests chapter={c.n} locale={lang} L={course.labels(lang)} />} />;
}
