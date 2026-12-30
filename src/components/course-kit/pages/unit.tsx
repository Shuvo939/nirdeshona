import { CourseColumns } from "@/components/course-kit/course-right";
import { PartGate } from "@/components/course-kit/tool-gate";
import { ArrowLeft, ArrowRight, CircleCheck, FlaskConical, Target } from "@/components/icons";
import { LessonBar } from "@/components/course-kit/lesson-bar";
import { LessonTick } from "@/components/course-kit/lesson-client";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { ChapterGo } from "@/components/course-kit/home-client";
import { Segments } from "@/components/course-kit/segments";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { checkKey, CHECK_SLUG } from "@/lib/ict/chapter-check";
import { UnitName } from "@/components/course-kit/unit-order";
import { unitNo } from "@/lib/course-kit/numbers";
import { formatNumber } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { cn, href } from "@/lib/utils";
import type { ReactNode } from "react";

import { worthOf } from "@/lib/course-kit/papers";
import { checkRounds, findSet } from "@/lib/course-kit/sets";
import { HALL } from "@/lib/i18n/hall";
import { checkSize, lessonKeyIn, writtenUnits, type KitContent, type Unit } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";

/** One unit: introduction, objectives, its lessons in order, labs, MCQ practice, CQ practice and an assessment. */
export function KitUnit({ course, unit: c, lang, tests }: { course: KitContent; unit: Unit; lang: Locale; /** The unit's timed tests. */ tests?: ReactNode }) {
  const L = course.labels(lang);
  const units = writtenUnits(course);
  const at = units.indexOf(c);
  const base = href(lang, course.kit.path);
  // What its check is: a whole question of the paper, or questions from its lessons.
  const round = checkRounds(course, c.n)?.[0];
  const checkLine = round ? HALL[lang].checkLine.replace("{n}", formatNumber(round.reduce((n, s) => n + worthOf(course, findSet(course.sets, s)!.item), 0), lang)) : L.chapterCheck.wholeText.replace("{n}", formatNumber(checkSize(c), lang));
  const lessons = c.lessons.map((l) => ({ key: lessonKeyIn(course.kit, c, l), href: `${base}/${c.slug}/${l.slug}`, title: l.title }));
  const minutes = L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((s, l) => s + l.minutes, 0), lang));
  // The course is one line: the previous chapter's check, this page, its first lesson.
  const before = units[at - 1];
  // Beside the lessons on wide screens (the right column), under them elsewhere.
  const side = (
    <>
      {c.labs.length > 0 && <section>
        <GroupTitle>{L.labs}</GroupTitle>
        <AppList>
          {c.labs.map((id) => (
            <AppRow key={id} href={`${base}/lab/${id}`} lead={<RowIcon><FlaskConical /></RowIcon>} title={L.labNames[id]} />
          ))}
        </AppList>
      </section>}
      <section className="rounded-3xl bg-card p-4 shadow-soft">
        <h2 className="flex items-center gap-2 font-bold">
          <Target className="size-5" /> {L.objectives}
        </h2>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[15px]">
          {c.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </section>
    </>
  );
  const step = {
    prev: before ? `${base}/${before.slug}/${CHECK_SLUG}` : base,
    next: lessons[0].href,
    labels: { prev: before ? L.chapterCheck.title.replace("{n}", formatNumber(unitNo(course.kit, before.n), lang)) : L.shell.home, next: lessons[0].title, prevShort: before ? L.prevShort : L.shell.homeShort, nextShort: L.nextShort, tutor: L.tutor, contents: L.shell.contents, more: L.shell.more, qa: L.shell.qa, search: L.tools.search },
  };
  return (
    <CourseColumns step={step} course={course} locale={lang} side={side}>
      <PageHero
        className="max-sm:mb-0 max-sm:mt-0 max-sm:border-b-0 sm:mb-0"
        compact
        title={c.title}
        text={c.intro}
        eyebrow={
          <span className="text-sm font-semibold text-muted-foreground">
            {L.lessonsN.replace("{n}", formatNumber(c.lessons.length, lang))}, {minutes}
          </span>
        }
      >
        <ChapterGo lessons={lessons} locale={lang} labels={{ start: L.start, continue: L.app.go, again: L.app.again, done: L.app.doneOf }} />
      </PageHero>

      <div className="mx-auto w-full max-w-6xl px-4 pb-12">
        <Segments
          label={L.app.parts}
          items={[
            {
              id: "lessons",
              label: L.lessons,
              panel: (
                <div className="grid gap-6">
                  <AppList ordered>
                    {c.lessons.map((l, i) => (
                      <AppRow
                        key={l.slug}
                        href={lessons[i].href}
                        lead={<span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold tabular-nums">{formatNumber(i + 1, lang)}</span>}
                        title={l.title}
                        sub={`${L.minutesN.replace("{n}", formatNumber(l.minutes, lang))}, ${L.level[l.level]}${l.extra ? `, ${L.extra}` : ""}`}
                        trail={<LessonTick lesson={lessons[i].key} />}
                      />
                    ))}
                    <AppRow
                      href={`${base}/${c.slug}/${CHECK_SLUG}`}
                      lead={<span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background"><CircleCheck className="size-5" /></span>}
                      title={L.chapterCheck.title.replace("{n}", formatNumber(unitNo(course.kit, c.n), lang))}
                      sub={checkLine}
                      trail={<LessonTick lesson={checkKey(c.n, course.kit.unit)} />}
                    />
                  </AppList>
                  <aside className="grid gap-6 sm:grid-cols-2 xl:hidden">{side}</aside>
                </div>
              ),
            },
            ...(c.cq ? [{ id: "cq", label: L.app.cq, panel: <PartGate course={course} part={`cq:${c.n}`} locale={lang} title={ICT_PRO[lang].bankTitle} /> }] : []),
            ...(c.short ? [{ id: "short", label: L.app.short, panel: <PartGate course={course} part={`short:${c.n}`} locale={lang} title={ICT_PRO[lang].bankTitle} /> }] : []),
            {
              id: "assessment",
              label: L.app.test,
              panel: (
                <div className="flex flex-col gap-6">
                  <AppList>
                    <AppRow href={`${base}/${c.slug}/${CHECK_SLUG}`} lead={<RowIcon><CircleCheck /></RowIcon>} title={L.chapterCheck.whole} sub={checkLine} trail={<LessonTick lesson={checkKey(c.n, course.kit.unit)} />} />
                  </AppList>
                  {tests && (
                    <section>
                      <GroupTitle>{L.chapterCheck.timed}</GroupTitle>
                      {tests}
                    </section>
                  )}
                </div>
              ),
            },
          ]}
        />
        {/* From chapter to chapter. */}
        <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label={L.chapters}>
          {[units[at - 1], units[at + 1]].map((x, i) =>
            x ? (
              <Link key={x.n} href={`${base}/${x.slug}`} className={cn("flex min-h-16 items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-soft transition hover:shadow-hover active:scale-[0.99]", i === 1 && "flex-row-reverse text-right sm:col-start-2")}>
                {i === 0 ? <ArrowLeft className="size-5 shrink-0 text-muted-foreground" /> : <ArrowRight className="size-5 shrink-0 text-muted-foreground" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-muted-foreground">
                    <UnitName n={x.n} word={L.chapter} locale={lang} />
                  </span>
                  <span className="block truncate text-[15px] font-semibold">{x.title}</span>
                </span>
              </Link>
            ) : null,
          )}
        </nav>
        <LessonBar {...step} />
      </div>
    </CourseColumns>
  );
}
