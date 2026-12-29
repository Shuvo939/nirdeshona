import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { Segments } from "@/components/course-kit/segments";
import { SetList } from "@/components/eng2/set-list";
import { PageHero } from "@/components/ui/page-hero";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { itemOfUnit } from "@/lib/course-kit/sets";
import { MODULE_MARKS } from "@/lib/eng2/marks";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/tests">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng2");
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(course, lang, "/tests", `${L.testsPage.title} — HSC English 2nd Paper`, L.testsPage.text);
}

/** Practice for the paper: sets for each grammar question, and the parts that are still being made, said plainly. */
export default async function EnglishTests({ params }: PageProps<"/[lang]/english-2nd/tests">) {
  const { lang } = await params;
  const course = await kitContent("eng2");
  if (!isLocale(lang)) notFound();
  const L = course.labels(lang);
  const bn = lang === "bn";
  const base = href(lang, course.kit.path);
  const marks = (n: number) => (bn ? `${formatNumber(MODULE_MARKS[n], lang)} নম্বর` : `${MODULE_MARKS[n]} marks`);
  const grammar = course.units.filter((u) => u.n >= 1 && u.n <= 12);
  const writing = course.units.filter((u) => u.n >= 13 && u.n <= 16);
  const coming = (units: typeof grammar) => (
    <AppList cols>
      {units.map((u) => (
        <AppRow key={u.n} title={bn ? u.title : u.en} sub={marks(u.n)} trail={<span className="shrink-0 text-sm text-muted-foreground">{L.soon}</span>} />
      ))}
    </AppList>
  );
  const soon = (text: string) => <p className="rounded-3xl bg-card p-8 text-center shadow-soft">{text}</p>;
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.testsPage.title} text={L.testsPage.text} crumbs={[{ label: L.title, href: base }, { label: L.testsPage.title }]} />
        <Segments
          label={L.testsPage.title}
          items={[
            {
              id: "grammar",
              label: bn ? "ব্যাকরণ" : "Grammar",
              panel: (
                <div className="flex flex-col gap-8">
                  {grammar.map((u) => {
                    const item = itemOfUnit(course.sets, u.n);
                    return item ? (
                      <section key={u.n}>
                        <GroupTitle note={marks(u.n)}>{bn ? u.title : u.en}</GroupTitle>
                        <SetList rows={item.rows} base={base} locale={lang} each={item.each} />
                      </section>
                    ) : null;
                  })}
                  <section>
                    <GroupTitle>{bn ? "যে সেটগুলো তৈরি হচ্ছে" : "Sets being made"}</GroupTitle>
                    {coming(grammar.filter((u) => !itemOfUnit(course.sets, u.n)))}
                  </section>
                </div>
              ),
            },
            { id: "writing", label: bn ? "লেখা" : "Writing", panel: coming(writing) },
            { id: "model", label: bn ? "মডেল" : "Model", panel: soon(bn ? "১০০ নম্বরের পূর্ণ মডেল টেস্ট তৈরি হচ্ছে।" : "Full model tests of 100 marks are being made.") },
            { id: "board", label: bn ? "বোর্ড" : "Board", panel: soon(bn ? "আসল প্রশ্নপত্র মিলিয়ে বোর্ড প্রশ্ন যোগ করা হবে।" : "Board questions will be added once checked against the real papers.") },
          ]}
        />
      </div>
    </CourseColumns>
  );
}
