import { CourseColumns } from "@/components/course-kit/course-right";
import { ArrowRight, BookOpen, ClipboardList, FileText } from "@/components/icons";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { LessonBar } from "@/components/course-kit/lesson-bar";
import { KnowledgeCheck } from "@/components/course-kit/lesson-client";
import Link from "@/components/ui/link";
import { Crumbs } from "@/components/ui/page-hero";
import { checkKey, pickChecks } from "@/lib/ict/chapter-check";
import { formatNumber } from "@/lib/i18n/config";
import { href } from "@/lib/utils";
import type { ReactNode } from "react";

import { writtenUnits, type KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { lockedPage, openChecks } from "@/lib/course-kit/access";
import { ProGate } from "@/components/course-kit/pro-gate";
import type { Chapter } from "@/lib/ict/types";

/** A unit's last step: questions from every lesson, timed tests, and the way on to the next chapter. */
export async function KitCheck({ course, unit: c, lang, tests }: { course: KitContent; unit: Chapter; lang: Locale; tests?: ReactNode }) {
  const L = course.labels(lang);
  const units = writtenUnits(course);
  // Questions of the lessons everyone may open; with Pro lessons in the unit a Pro learner gets the whole check from the server.
  const { course: row } = await lockedPage(course, { check: c.n });
  const free = openChecks(course, row, c.n, "free");
  const locked = free.length < c.lessons.length;
  const own = free.length ? <KnowledgeCheck checks={pickChecks(free)} lesson={checkKey(c.n, course.kit.unit)} L={L} locale={lang} /> : null;
  const T = L.chapterCheck;
  const base = href(lang, course.kit.path);
  const num = (n: number) => formatNumber(n, lang);
  const next = units[units.indexOf(c) + 1] ?? null;
  const nextHref = next ? `${base}/${next.slug}/${next.lessons[0].slug}` : `${base}/tests`;
  const nextLabel = next ? T.startNext.replace("{n}", num(next.n)) : T.lastGo;
  const step = {
    prev: `${base}/${c.slug}/${c.lessons[c.lessons.length - 1].slug}`,
    next: nextHref,
    labels: { prev: L.prev, next: nextLabel, prevShort: L.prevShort, nextShort: next ? L.nextShort : L.app.test, tutor: L.tutor, contents: L.shell.contents, more: L.shell.more, qa: L.shell.qa, search: L.tools.search },
  };
  return (
    <CourseColumns step={step} course={course} locale={lang}>
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 sm:pb-16 sm:pt-6 lg:px-6">
      <Crumbs items={[{ label: L.title, href: base }, { label: `${L.chapter} ${num(c.n)}`, href: `${base}/${c.slug}` }, { label: L.assessShort }]} className="max-sm:hidden" />
      <div className="mt-3 flex flex-col gap-6">
        <header>
          <p className="text-sm font-semibold text-muted-foreground">{c.title}</p>
          <h1 className="mt-1 font-display text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{T.title.replace("{n}", num(c.n))}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{T.text}</p>
        </header>

        {locked ? <ProGate part={`check:${c.n}`} locale={lang} title={ICT_PRO[lang].checkTitle} teaser={own} /> : own}

        {tests && (
          <section>
            <GroupTitle>{T.timed}</GroupTitle>
            {tests}
          </section>
        )}

        <section>
          <GroupTitle>{T.written}</GroupTitle>
          <AppList>
            {!!c.cq?.length && <AppRow href={`${base}/${c.slug}#cq`} lead={<RowIcon><FileText /></RowIcon>} title={L.bank.cqTitle} />}
            {!!c.short?.length && <AppRow href={`${base}/${c.slug}#short`} lead={<RowIcon><ClipboardList /></RowIcon>} title={L.bank.shortTitle} />}
            <AppRow href={`${base}/${c.slug}`} lead={<RowIcon><BookOpen /></RowIcon>} title={`${L.homeChapterPage}: ${L.chapter} ${num(c.n)}`} />
          </AppList>
        </section>

        <section className="rounded-3xl bg-foreground p-5 text-background sm:p-6">
          <p className="text-sm font-semibold opacity-75">{next ? T.nextTitle.replace("{n}", num(next.n)) : T.lastTitle}</p>
          <p className="mt-1 text-xl font-bold leading-snug">{next ? next.title : T.lastText}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={nextHref} className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-go px-5 text-[15px] font-semibold text-white transition hover:opacity-90 active:scale-95">
              {nextLabel} <ArrowRight className="size-4" />
            </Link>
            {next && (
              <Link href={`${base}/${next.slug}`} className="inline-flex min-h-11 items-center rounded-2xl bg-background/15 px-5 text-[15px] font-semibold transition hover:bg-background/25 active:scale-95">
                {L.homeChapterPage}
              </Link>
            )}
          </div>
        </section>

        <LessonBar {...step} />
      </div>
    </div>
    </CourseColumns>
  );
}
