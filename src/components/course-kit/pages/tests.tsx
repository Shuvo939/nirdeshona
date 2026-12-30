import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { Segments } from "@/components/course-kit/segments";
import { SetList } from "@/components/course-kit/set-list";
import { PartGate } from "@/components/course-kit/tool-gate";
import { PageHero } from "@/components/ui/page-hero";
import { lockedPage } from "@/lib/course-kit/access";
import type { KitContent } from "@/lib/course-kit/content";
import { itemOfUnit, practiceRows, type findSet } from "@/lib/course-kit/sets";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { href } from "@/lib/utils";

/** Practice for the paper: sets for each question, and the parts that are still being made, said plainly (KitDef.papers). */
export function KitTests({ course, lang }: { course: KitContent; lang: Locale }) {
  const L = course.labels(lang);
  const bn = lang === "bn";
  const base = href(lang, course.kit.path);
  const marks = (n: number) => {
    const m = course.marks?.[n - course.kit.first];
    return m ? (bn ? `${formatNumber(m, lang)} নম্বর` : `${m} marks`) : undefined;
  };
  const panel = (from: number, to: number) => {
    const units = course.units.filter((u) => u.n >= from && u.n <= to);
    const coming = units.filter((u) => !itemOfUnit(course.sets, u.n));
    const ready = units.length > coming.length;
    const list = (
      <AppList cols>
        {coming.map((u) => (
          <AppRow key={u.n} title={bn ? u.title : u.en} sub={marks(u.n)} trail={<span className="shrink-0 text-sm text-muted-foreground">{L.soon}</span>} />
        ))}
      </AppList>
    );
    if (!ready) return list;
    return (
      <div className="flex flex-col gap-8">
        {units.map((u) => {
          const item = itemOfUnit(course.sets, u.n);
          return item ? (
            <section key={u.n}>
              <GroupTitle note={marks(u.n)}>{bn ? u.title : u.en}</GroupTitle>
              <SetList rows={practiceRows(item)} base={base} locale={lang} item={item} />
            </section>
          ) : null;
        })}
        {coming.length > 0 && (
          <section>
            <GroupTitle>{bn ? "যে সেটগুলো তৈরি হচ্ছে" : "Sets being made"}</GroupTitle>
            {list}
          </section>
        )}
      </div>
    );
  };
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.testsPage.title} text={L.testsPage.text} />
        <Segments
          label={L.testsPage.title}
          items={(course.papers ?? []).map((p) => ({ id: p.id, label: p[lang], panel: "from" in p ? panel(p.from, p.to) : <p className="rounded-3xl bg-card p-8 text-center shadow-soft">{p.soon[lang]}</p> }))}
        />
      </div>
    </CourseColumns>
  );
}

/** One full practice set. The page holds the paper only (not even that when the set is Pro); the answers come from the server after it is handed in. */
export async function KitSet({ course, set, found: f, lang }: { course: KitContent; set: string; found: NonNullable<ReturnType<typeof findSet>>; lang: Locale }) {
  const { open } = await course.sets!.paper(set);
  const bn = lang === "bn";
  const n = (x: number) => formatNumber(x, lang);
  const { locked, course: row } = await lockedPage(course, { set: f.row.n });
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-4">
        <PageHero
          compact
          className="max-sm:mt-0"
          title={f.row.title}
          text={f.item.write ? (bn ? `${f.item.name}, বিষয় ${n(f.row.n)}। ধারণা থেকে পুরো লেখা, ধাপে ধাপে।` : `${f.item.name}, topic ${f.row.n}. From ideas to the full text, step by step.`) : bn ? `${f.item.name}, সেট ${n(f.row.n)}। বোর্ড-ধাঁচ, ${n(open.marks)} নম্বর, ১০ মিনিটে শেষ করার চেষ্টা করো।` : `${f.item.name}, set ${n(f.row.n)}. In the board's style, ${n(open.marks)} marks; try to finish in 10 minutes.`}
        />
        <PartGate course={course} part={`set:${set}`} locale={lang} title={ICT_PRO[lang].setTitle} teaser={locked !== "pro" ? null : <p className="mb-4 rounded-3xl bg-card p-4 text-[15px] shadow-soft">{ICT_PRO[lang].setText.replace("{n}", n(row.freeSets))}</p>} />
      </div>
    </CourseColumns>
  );
}
