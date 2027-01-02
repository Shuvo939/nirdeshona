import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitNotes, notesMeta } from "@/components/course-kit/pages/notes";
import { kitContent } from "@/lib/course-kit/all";
import { unitBySlug } from "@/lib/course-kit/content";
import { isLocale } from "@/lib/i18n/config";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/[chapter]/notes">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const course = await kitContent("eng2");
  const c = unitBySlug(course, chapter);
  return c ? notesMeta(course, c, lang) : {};
}

export default async function NotesPage({ params }: PageProps<"/[lang]/english-2nd/[chapter]/notes">) {
  const { lang, chapter } = await params;
  const course = await kitContent("eng2");
  const c = unitBySlug(course, chapter);
  if (!isLocale(lang) || !c?.lessons.length) notFound();
  return <KitNotes course={course} unit={c} lang={lang} />;
}
