import { PartGate } from "@/components/course-kit/tool-gate";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { IctMarkdown } from "@/components/course-kit/maths";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { PageHero } from "@/components/ui/page-hero";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/challenges/[key]">): Promise<Metadata> {
  const { lang, key } = await params;
  const course = await kitContent("ict");
  const c = course.challenges.find((x) => x.key === key);
  return c ? await kitMeta(await kitContent("ict"), lang, `/challenges/${c.key}`, `${c.title} — HSC ICT চ্যালেঞ্জ`, c.md) : {};
}

export default async function ChallengePage({ params }: PageProps<"/[lang]/ict/challenges/[key]">) {
  const { lang, key } = await params;
  const course = await kitContent("ict");
  const c = course.challenges.find((x) => x.key === key);
  if (!isLocale(lang) || !c) notFound();
  const L = getDict(lang).ict;
  return (
    <div data-course-col>
      <PageHero compact title={c.title} eyebrow={<span className="text-xs font-bold text-muted-foreground">{L.level[c.level]} · {{ c: "C", python: "Python", sql: "SQL", web: "HTML" }[c.lang]}</span>}>
        <IctMarkdown className="prose-nd mt-2 max-w-none">{c.md}</IctMarkdown>
      </PageHero>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-2">
        <PartGate course={course} part={`challenge:${c.key}`} locale={lang} title={ICT_PRO[lang].toolTitle} />
      </div>
    </div>
  );
}
