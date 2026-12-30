import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitLab } from "@/components/course-kit/pages/labs";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/lab/[lab]">): Promise<Metadata> {
  const { lang, lab } = await params;
  const course = await kitContent("eng1");
  const id = course.homeLabs.find((x) => x === lab);
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return id ? kitMeta(course, lang, `/lab/${id}`, `${L.labNames[id]} — ${L.name}`, L.labText[id] ?? "") : {};
}

export default async function EnglishFirstLab({ params }: PageProps<"/[lang]/english-1st/lab/[lab]">) {
  const { lang, lab } = await params;
  const course = await kitContent("eng1");
  const id = course.homeLabs.find((x) => x === lab);
  if (!isLocale(lang) || !id) notFound();
  return <KitLab course={course} id={id} lang={lang} />;
}
