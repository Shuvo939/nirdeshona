import { Suspense, type ReactNode } from "react";

import { CourseColumns } from "@/components/course-kit/course-right";
import { ExamCentre, type CentreItem, type CentreModel, type CentreTab } from "@/components/course-kit/exam-centre";
import { OwnExam } from "@/components/course-kit/own-exam";
import { PartGate } from "@/components/course-kit/tool-gate";
import { PageHero } from "@/components/ui/page-hero";
import { lockedPage } from "@/lib/course-kit/access";
import type { KitContent, ModelGroup } from "@/lib/course-kit/content";
import { worthOf } from "@/lib/course-kit/papers";
import { itemOfUnit, modelSets, practiceRows, findSet } from "@/lib/course-kit/sets";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { ICT_PRO } from "@/lib/i18n/ict-pro";

/** The course's items with sets, as the exam pages in the browser need them. */
const centreItems = (course: KitContent, lang: Locale): (CentreItem & { module: number })[] =>
  (course.sets?.items ?? [])
    .filter((i) => practiceRows(i).length)
    .map((i) => {
      const u = course.units.find((x) => x.n === i.module)!;
      return { id: i.id, name: i.name, unit: lang === "bn" ? u.title : u.en, module: i.module, worth: worthOf(course, i), each: i.each, ...(i.marks ? { marks: true as const } : {}), ...(i.write ? { write: true as const } : {}), ...(i.parts ? { parts: true as const } : {}), ...(i.mcq ? { mcq: true as const } : {}), ...(i.pace ? { pace: i.pace } : {}), rows: practiceRows(i) };
    });

/** What a model paper is out of; of its questions in parts only so many are answered. */
function marksOf(course: KitContent, m: ModelGroup) {
  const first = modelSets(course, m.id, 1) ?? [];
  const items = first.map((slug) => findSet(course.sets, slug)!.item);
  const parts = items.filter((i) => i.parts);
  return [...items.filter((i) => !i.parts), ...(m.choose ? parts.slice(0, m.choose) : parts)].reduce((s, i) => s + worthOf(course, i), 0);
}

/** The exam centre: go on, four ways to sit an exam, last results, and every question of the paper with its sets. What is still being made is said plainly. */
export function KitTests({ course, lang, tabs, itemsLabel, itemsEnd }: { course: KitContent; lang: Locale; /** Tabs of the course's own, and what stands under its questions. */ tabs?: CentreTab[]; itemsLabel?: string; itemsEnd?: ReactNode }) {
  const L = course.labels(lang);
  const items = centreItems(course, lang);
  const soon = (course.papers ?? []).flatMap((p) => course.units.filter((u) => u.n >= p.from && u.n <= p.to && !itemOfUnit(course.sets, u.n)));
  const models: CentreModel[] = (course.models ?? []).map((m) => ({
    id: m.id,
    name: m[lang],
    minutes: m.minutes,
    marks: marksOf(course, m),
    ...(m.names ? { names: m.names.map((x) => x[lang]) } : {}),
    ...(m.choose ? { choose: m.choose } : {}),
    ...(m.quiet ? { quiet: true as const } : {}),
    // Only those that are whole.
    count: Array.from({ length: m.count }, (_, i) => i + 1).filter((n) => modelSets(course, m.id, n)).length,
  }));
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.testsPage.title} text={L.testsPage.text} />
        <ExamCentre items={items} models={models.filter((m) => m.count > 0)} tabs={tabs} itemsLabel={itemsLabel} itemsEnd={itemsEnd} soon={soon.map((u) => ({ title: lang === "bn" ? u.title : u.en, marks: course.marks?.[u.n - course.kit.first] ?? 0 }))} locale={lang} />
      </div>
    </CourseColumns>
  );
}

/** An exam of the learner's own: one page for everybody, which exam it is stands in the address. */
export function KitOwnExam({ course, lang }: { course: KitContent; lang: Locale }) {
  const items = centreItems(course, lang);
  const groups = (course.papers ?? []).map((p) => ({ id: p.id, name: p[lang], items: items.filter((i) => i.module >= p.from && i.module <= p.to) })).filter((g) => g.items.length);
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={CENTRE[lang].ownTitle} />
        <Suspense>
          <OwnExam groups={groups} models={(course.models ?? []).some((m) => modelSets(course, m.id, 1))} locale={lang} />
        </Suspense>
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
          text={f.item.write ? (bn ? `${f.item.name}, বিষয় ${n(f.row.n)}। ধারণা থেকে পুরো লেখা, ধাপে ধাপে।` : `${f.item.name}, topic ${f.row.n}. From ideas to the full text, step by step.`) : bn ? `${f.item.name}, সেট ${n(f.row.n)}। বোর্ড-ধাঁচ, ${n(open.marks)} নম্বর, ${n(f.item.minutes ?? 10)} মিনিটে শেষ করার চেষ্টা করো।` : `${f.item.name}, set ${n(f.row.n)}. In the board's style, ${n(open.marks)} marks; try to finish in ${n(f.item.minutes ?? 10)} minutes.`}
        />
        <PartGate course={course} part={`set:${set}`} locale={lang} title={ICT_PRO[lang].setTitle} teaser={locked !== "pro" ? null : <p className="mb-4 rounded-3xl bg-card p-4 text-[15px] shadow-soft">{ICT_PRO[lang].setText.replace("{n}", n(row.freeSets))}</p>} />
      </div>
    </CourseColumns>
  );
}
