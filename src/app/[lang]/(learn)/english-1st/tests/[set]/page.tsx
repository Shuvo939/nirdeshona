import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitSet } from "@/components/course-kit/pages/tests";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { practiceSet } from "@/lib/course-kit/sets";
import { isLocale } from "@/lib/i18n/config";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/tests/[set]">): Promise<Metadata> {
  const { lang, set } = await params;
  const course = await kitContent("eng1");
  const f = practiceSet(course.sets, set);
  if (!f) return {};
  const { open } = await course.sets!.paper(set);
  return kitMeta(course, lang, `/tests/${set}`, `${f.row.title}: ${f.item.name}, set ${f.row.n} — ${course.labels("en").name}`, `${f.item.name}, ${open.cues.length ? `${open.cues.length} answers, ` : ""}${open.marks} marks`);
}

export default async function EnglishFirstSet({ params }: PageProps<"/[lang]/english-1st/tests/[set]">) {
  const { lang, set } = await params;
  const course = await kitContent("eng1");
  const found = practiceSet(course.sets, set);
  if (!isLocale(lang) || !found) notFound();
  return <KitSet course={course} set={set} found={found} lang={lang} />;
}
