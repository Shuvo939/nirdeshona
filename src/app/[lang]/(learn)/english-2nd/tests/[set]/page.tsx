import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CourseColumns } from "@/components/course-kit/course-right";
import { PartGate } from "@/components/course-kit/tool-gate";
import { PageHero } from "@/components/ui/page-hero";
import { lockedPage } from "@/lib/course-kit/access";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { findSet } from "@/lib/course-kit/sets";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that isn't in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/tests/[set]">): Promise<Metadata> {
  const { lang, set } = await params;
  const course = await kitContent("eng2");
  const f = findSet(course.sets, set);
  if (!f) return {};
  const { open } = await course.sets!.paper(set);
  return kitMeta(course, lang, `/tests/${set}`, `${f.row.title}: ${f.item.name}, set ${f.row.n} — HSC English 2nd Paper`, `${f.item.name}, ${open.cues.length} answers, ${open.marks} marks`);
}

/** One full practice set. The page holds the passage only (not even that when the set is Pro); the answers come from the server after it is handed in. */
export default async function SetPage({ params }: PageProps<"/[lang]/english-2nd/tests/[set]">) {
  const { lang, set } = await params;
  const course = await kitContent("eng2");
  const f = findSet(course.sets, set);
  if (!isLocale(lang) || !f) notFound();
  const { open } = await course.sets!.paper(set);
  const L = course.labels(lang);
  const base = href(lang, course.kit.path);
  const bn = lang === "bn";
  const n = (x: number) => formatNumber(x, lang);
  const { course: row } = await lockedPage(course, { set: f.row.n });
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-4">
        <PageHero
          compact
          className="max-sm:mt-0"
          title={f.row.title}
          text={bn ? `${f.item.name}, সেট ${n(f.row.n)}। বোর্ড-ধাঁচ, ${n(open.marks)} নম্বর, ১০ মিনিটে শেষ করার চেষ্টা করো।` : `${f.item.name}, set ${n(f.row.n)}. In the board's style, ${n(open.marks)} marks; try to finish in 10 minutes.`}
          crumbs={[{ label: L.title, href: base }, { label: L.testsPage.title, href: `${base}/tests` }, { label: f.item.name }]}
        />
        <PartGate course={course} part={`set:${set}`} locale={lang} title={ICT_PRO[lang].setTitle} teaser={<p className="mb-4 rounded-3xl bg-card p-4 text-[15px] shadow-soft">{ICT_PRO[lang].setText.replace("{n}", n(row.freeSets))}</p>} />
      </div>
    </CourseColumns>
  );
}
