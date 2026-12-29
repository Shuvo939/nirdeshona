import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { Segments } from "@/components/course-kit/segments";
import { SetList } from "@/components/eng2/set-list";
import { PageHero } from "@/components/ui/page-hero";
import { kitMeta } from "@/lib/course-kit/meta";
import { MODULE_MARKS } from "@/lib/eng2/content";
import { ENG2 } from "@/lib/eng2/kit";
import { itemOfModule, setRows } from "@/lib/eng2/sets";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/tests">): Promise<Metadata> {
  const { lang } = await params;
  const L = ENG2.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(ENG2, lang, "/tests", `${L.testsPage.title} — HSC English 2nd Paper`, L.testsPage.text);
}

/** Practice for the paper: sets for each grammar question, and the parts that are still being made, said plainly. */
export default async function EnglishTests({ params }: PageProps<"/[lang]/english-2nd/tests">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = ENG2.labels(lang);
  const bn = lang === "bn";
  const base = href(lang, ENG2.kit.path);
  const marks = (n: number) => (bn ? `${formatNumber(MODULE_MARKS[n], lang)} নম্বর` : `${MODULE_MARKS[n]} marks`);
  const grammar = ENG2.units.filter((u) => u.n >= 1 && u.n <= 12);
  const writing = ENG2.units.filter((u) => u.n >= 13 && u.n <= 16);
  const coming = (units: typeof grammar) => (
    <AppList cols>
      {units.map((u) => (
        <AppRow key={u.n} title={bn ? u.title : u.en} sub={marks(u.n)} trail={<span className="shrink-0 text-sm text-muted-foreground">{L.soon}</span>} />
      ))}
    </AppList>
  );
  const soon = (text: string) => <p className="rounded-3xl bg-card p-8 text-center shadow-soft">{text}</p>;
  return (
    <CourseColumns course={ENG2} locale={lang}>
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
                    const item = itemOfModule(u.n);
                    return item ? (
                      <section key={u.n}>
                        <GroupTitle note={marks(u.n)}>{bn ? u.title : u.en}</GroupTitle>
                        <SetList rows={setRows(item)} base={base} locale={lang} each={item.each} />
                      </section>
                    ) : null;
                  })}
                  <section>
                    <GroupTitle>{bn ? "যে সেটগুলো তৈরি হচ্ছে" : "Sets being made"}</GroupTitle>
                    {coming(grammar.filter((u) => !itemOfModule(u.n)))}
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
