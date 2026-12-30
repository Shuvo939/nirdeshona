import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitUnit } from "@/components/course-kit/pages/unit";
import { SetList } from "@/components/course-kit/set-list";
import { kitContent } from "@/lib/course-kit/all";
import { unitBySlug } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { itemOfUnit, practiceRows } from "@/lib/course-kit/sets";
import { isLocale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const course = await kitContent("eng1");
  const c = unitBySlug(course, chapter);
  return c ? kitMeta(course, lang, `/${c.slug}`, `${c.title} — ${course.labels("en").name}`, c.blurb) : {};
}

export default async function EnglishFirstUnit({ params }: PageProps<"/[lang]/english-1st/[chapter]">) {
  const { lang, chapter } = await params;
  const course = await kitContent("eng1");
  const c = unitBySlug(course, chapter);
  if (!isLocale(lang) || !c?.lessons.length) notFound();
  const item = itemOfUnit(course.sets, c.n);
  const rows = item ? practiceRows(item) : [];
  return <KitUnit course={course} unit={c} lang={lang} tests={item && rows.length ? <SetList rows={rows} base={href(lang, course.kit.path)} locale={lang} item={item} /> : undefined} />;
}
