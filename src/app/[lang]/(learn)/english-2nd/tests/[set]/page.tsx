import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CourseColumns } from "@/components/course-kit/course-right";
import { SetRunner } from "@/components/eng2/set-runner";
import { PageHero } from "@/components/ui/page-hero";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { findSet, setSlugs } from "@/lib/eng2/sets";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap((lang) => setSlugs().map((set) => ({ lang, set })));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/tests/[set]">): Promise<Metadata> {
  const { lang, set } = await params;
  const f = findSet(set);
  return f ? kitMeta(ENG2, lang, `/tests/${set}`, `${f.set.title}: ${f.item.name}, set ${f.n} — HSC English 2nd Paper`, `${f.item.name}, ${f.open.cues.length} answers, ${f.open.marks} marks`) : {};
}

/** One full practice set. The page holds the passage only; the answers come from the server after it is handed in. */
export default async function SetPage({ params }: PageProps<"/[lang]/english-2nd/tests/[set]">) {
  const { lang, set } = await params;
  const f = findSet(set);
  if (!isLocale(lang) || !f) notFound();
  const L = ENG2.labels(lang);
  const base = href(lang, ENG2.kit.path);
  const bn = lang === "bn";
  const n = (x: number) => formatNumber(x, lang);
  return (
    <CourseColumns course={ENG2} locale={lang}>
      <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-4">
        <PageHero
          compact
          className="max-sm:mt-0"
          title={f.set.title}
          text={bn ? `${f.item.name}, সেট ${n(f.n)}। বোর্ড-ধাঁচ, ${n(f.open.marks)} নম্বর, ১০ মিনিটে শেষ করার চেষ্টা করো।` : `${f.item.name}, set ${n(f.n)}. In the board's style, ${n(f.open.marks)} marks; try to finish in 10 minutes.`}
          crumbs={[{ label: L.title, href: base }, { label: L.testsPage.title, href: `${base}/tests` }, { label: f.item.name }]}
        />
        <SetRunner key={set} item={f.item.id} choices={f.item.choices} box={f.box ?? undefined} open={f.item.open} rewrite={f.item.rewrite} hunt={f.item.hunt} words={f.item.words} set={{ ...f.open, slug: set }} base={base} lessons={`${base}/${ENG2.units[f.item.module].slug}`} next={f.next} locale={lang} />
      </div>
    </CourseColumns>
  );
}
