import type { ReactNode } from "react";

import { moreCourseCards } from "@/app/actions/course-list";
import { moreExamCards } from "@/app/actions/exam-list";
import { AskClass } from "@/components/account/for-you-head";
import { CourseCard } from "@/components/course/course-card";
import { ExamCard } from "@/components/exam/exam-card";
import { DeskLink } from "@/components/help/desk-link";
import { DishaFace } from "@/components/help/disha-face";
import { ArrowRight, CalendarDays, ChartNoAxesColumn, ClipboardCheck, Flame, FolderOpen, GraduationCap, KeyRound, ListChecks, LogIn, Megaphone, Repeat, Search, Sparkles, Trophy } from "@/components/icons";
import { EmptyArt } from "@/components/illustrations/art";
import { toolNames } from "@/components/study/kit/shell";
import { ToolIcon } from "@/components/study/kit/tool-icon";
import { QodCard } from "@/components/study/qod-card";
import Link from "@/components/ui/link";
import { ListFilter, type FilterChip } from "@/components/ui/list-filter";
import { MoreCards } from "@/components/ui/more-cards";
import { PageHero } from "@/components/ui/page-hero";
import { quickTile, quickTileIcon } from "@/components/ui/quick-tile";
import { VoiceButton } from "@/components/ui/voice-button";
import { getSessionUser } from "@/lib/auth/session";
import { coachStats } from "@/lib/coach";
import { examFacets, levelTree, listOpenExams } from "@/lib/content/queries";
import { listCourses, myCourses } from "@/lib/courses";
import { builtinHome } from "@/lib/courses/builtin-home";
import { filterCourses } from "@/lib/courses/filter";
import { examScope, scopeTabs } from "@/lib/exam/browse";
import { practisedSubjects } from "@/lib/exam/stats";
import { studyOf } from "@/lib/feed/activity";
import { studyTopics } from "@/lib/feed/activity-rules";
import { rankExams, subjectInterest } from "@/lib/feed/picks";
import { formatNumber, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { toolText } from "@/lib/i18n/tools";
import { myClassNamed } from "@/lib/prefs";
import { questionOfTheDay, reviewStats, syncCards, type ReviewStats } from "@/lib/study";
import { hubNumbers } from "@/lib/study/hub";
import { DESK_TOOLS, TOOLS, type ToolKey } from "@/lib/study/tools";
import { needsSubjects } from "@/lib/syllabus/choices";
import { cn, href } from "@/lib/utils";

const KINDS = ["exams", "courses", "tools"] as const;
const UUID = /^[0-9a-f-]{36}$/;
const FIRST = 12;
export type StudyPick = { level?: string; group?: string; subject?: string; kind?: string; q?: string; all?: string };

/**
 * The study page: /study, and /study/tutor with Disha's introduction on top (`intro`). Built like /exams: a short header with
 * search, three tiles, then one card of class, group and subject tabs with a row of what to show. A member starts in their own class.
 */
export async function StudyHub({ lang, intro, pick: sp = {} }: { lang: Locale; intro?: ReactNode; pick?: StudyPick }) {
  const t = getDict(lang);
  const s = t.study;
  const n = (v: number) => formatNumber(v, lang);
  const user = await getSessionUser();
  let stats: ReviewStats | null = null;
  if (user) {
    await syncCards(user.id).catch(() => {});
    stats = await reviewStats(user.id).catch(() => null);
  }
  const [qod, mine, enrolled, my, weak, facets, tree, found, practised, study] = await Promise.all([
    questionOfTheDay().catch(() => null),
    user ? myClassNamed(user.id).catch(() => null) : null,
    user ? myCourses(user.id).catch(() => []) : [],
    user ? hubNumbers(user.id).catch(() => null) : null,
    user ? coachStats(user.id, lang).then((c) => c.weak.length).catch(() => 0) : 0,
    examFacets(),
    levelTree(),
    listCourses(lang, { q: sp.q }, 300),
    user ? practisedSubjects(user.id).catch(() => [] as string[]) : ([] as string[]),
    user ? studyOf(user.id).catch(() => null) : null,
  ]);
  if (stats && my) stats = { ...stats, due: stats.due + my.cards, total: Math.max(stats.total, my.cards) };
  const going = enrolled.filter((c) => !c.completedAt && c.total > 0).slice(0, 2);
  // What is chosen: the address, else the member's own class (as on /exams).
  const q = sp.q;
  const kind = KINDS.find((k) => k === sp.kind);
  const own = sp.all || q ? undefined : mine?.level;
  const at = examScope({ facets, tree, mine, practised, locale: lang, level: sp.level ?? own ?? undefined, group: sp.group });
  const subject = sp.subject && UUID.test(sp.subject) ? at.subjects.find((x) => x.id === sp.subject) : undefined;
  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => !!e[1]));
    return href(lang, `/study${u.size ? `?${u}` : ""}`);
  };
  const here = { level: at.level, group: at.group, subject: subject?.id, q, all: at.level ? undefined : sp.all };

  const open = (await listOpenExams(lang, { levelIds: at.levelIds, subjectId: subject?.id, q, limit: 300 })).filter((e) => at.takes(e.subjectSlug));
  // Live ones first, then a member's own order (what they haven't taken, where they are weak); a search keeps the usual one.
  const quiet = open.filter((e) => e.exam.mode !== "live");
  const exams = [
    ...open.filter((e) => e.exam.mode === "live"),
    ...(study && !q ? rankExams(quiet, { results: study.results, stuck: study.stuck, chosen: study.me?.subjects, interest: subjectInterest(studyTopics(study.results)), taken: new Set(study.taken), locale: lang }) : quiet),
  ];
  const courses = filterCourses(found, { class: at.active?.slug, group: at.activeGroup, subject: subject?.slug ?? undefined });
  const finished = new Set(enrolled.filter((c) => c.completedAt).map((c) => c.id));

  const H = s.hub;
  const X = t.navx;
  // The other study parts of the site, one tap each.
  const starts = [
    { href: "/exams/join", icon: KeyRound, title: X.join, text: X.joinDesc, tint: "tint-violet" },
    { href: "/circulars", icon: Megaphone, title: X.circulars, text: X.circularsDesc, tint: "tint-rose" },
    { href: "/documents", icon: FolderOpen, title: H.documents, text: H.documentsDesc, tint: "tint-amber" },
    { href: "/leaderboard", icon: Trophy, title: X.leaderboard, text: X.leaderboardDesc, tint: "tint-green" },
  ];

  const T = toolText(lang).hub;
  const names = toolNames(lang);
  const of = (x: { score: number; max: number }, line: string) => line.replace("{s}", n(x.score)).replace("{m}", n(x.max));
  // Each tool says where this person stands with it; without anything yet, what it does.
  const line: Record<ToolKey, string> = {
    tutor: s.tutor.hubText,
    writing: my?.writing ? of(my.writing, T.lastWriting) : s.writing.hubText,
    pdf: s.pdf.hubText,
    quiz: my?.quizLast ? of(my.quizLast, T.lastQuiz) : s.quizMaker.hubText,
    coach: weak ? T.weak.replace("{n}", n(weak)) : s.coach.hubText,
    planner: my?.today.all ? (my.today.left ? T.todayLeft.replace("{n}", n(my.today.left)) : T.todayDone) : s.planner.hubText,
    practice: s.practiceText,
    saved: my?.saved ? T.savedN.replace("{n}", n(my.saved)) : s.savedText,
    results: my?.result != null ? T.lastScore.replace("{p}", n(my.result)) : s.resultsText,
  };
  const stopped = [
    ...(my?.exam ? [{ key: my.exam.id, href: `/exams/attempt/${my.exam.id}`, title: my.exam.title, text: T.examLeft, icon: ClipboardCheck, tint: "tint-rose" }] : []),
    ...(my?.quiz ? [{ key: my.quiz.id, href: `${TOOLS.quiz.path}?run=${my.quiz.id}`, title: my.quiz.title, text: T.quizLeft, icon: ListChecks, tint: TOOLS.quiz.tint }] : []),
    ...going.map((c) => ({ key: c.id, href: builtinHome(c.builtin) ?? (c.lastLessonId ? `/courses/${c.slug}/learn/${c.lastLessonId}` : `/courses/${c.slug}`), title: c.title, text: T.courseLeft.replace("{d}", n(c.done)).replace("{t}", n(c.total)), icon: GraduationCap, tint: "tint-blue" })),
  ].slice(0, 3);

  const tabs = scopeTabs(at, {
    t,
    n,
    subject: subject?.id,
    asked: !!subject,
    anySubject: true,
    link: (p) => link({ ...p, kind }),
    allHref: link({ all: "1", kind }),
    allLabel: T.allClasses,
    allValue: T.allClasses,
  });
  const chip = (k: (typeof KINDS)[number], label: string, count?: number): FilterChip => ({ key: k, href: link({ ...here, kind: kind === k ? undefined : k }), label, count: count === undefined ? undefined : n(count), active: kind === k, off: count === 0 && kind !== k });
  const chips = [[{ key: "all", href: link(here), label: t.exams.all, active: !kind }, chip("exams", t.exams.title, exams.length), chip("courses", t.nav.courses, courses.length)], q ? [] : [chip("tools", T.showTools)]];

  const all = (to: string) => (
    <Link href={to} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground">
      {t.ui.viewAll}
    </Link>
  );
  const some = !kind;
  const examList = exams.slice(0, some ? (q ? 6 : 3) : FIRST);
  const courseList = courses.slice(0, some ? 3 : FIRST);
  const grid = "grid gap-3 sm:grid-cols-2 sm:gap-5 2xl:grid-cols-3";
  const later = { exams: exams.slice(FIRST).map((e) => e.exam.id), courses: courses.slice(FIRST).map((c) => c.id) };
  const nothing = (kind === "exams" && !exams.length) || (kind === "courses" && !courses.length) || (some && !!(q || subject) && !exams.length && !courses.length);

  const toolBlock = (
    <section aria-labelledby="study-tools" data-tools>
            <h2 id="study-tools" className="text-lg font-bold sm:text-xl">
              {T.tools}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{T.toolsText}</p>
            {/* One place for everything with an AI in it: Disha, and the tools that open beside the talk. */}
            <div className="nd-panel mt-3 rounded-3xl bg-card p-4 shadow-soft sm:p-6" data-disha-card>
              <div className="flex items-center gap-3 sm:gap-4">
                <DishaFace className="size-12 shrink-0 sm:size-14" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold leading-snug sm:text-lg">{names.tutor}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground max-sm:hidden">{T.dishaText}</p>
                </div>
                <Link href={href(lang, TOOLS.tutor.path)} data-tool="tutor" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
                  <Sparkles className="size-4" /> {T.ask}
                </Link>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:hidden">{T.dishaText}</p>
              <ul className="-mx-2 mt-3 grid gap-x-3 border-t border-border pt-2 sm:grid-cols-2 lg:grid-cols-3">
                {DESK_TOOLS.map((k) => (
                  <li key={k}>
                    <DeskLink lang={lang} tool={k} className="flex min-h-14 w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-muted">
                      <ToolIcon tool={k} className="size-10" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-snug">{names[k]}</span>
                        <span className="block truncate text-xs text-muted-foreground">{line[k]}</span>
                      </span>
                    </DeskLink>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="mt-2.5 grid gap-2.5 sm:mt-3 sm:grid-cols-2 sm:gap-3">
              {(["practice", "saved"] as const).map((k) => (
                <li key={k} data-tool={k}>
                  <Link href={href(lang, TOOLS[k].path)} className="flex h-full items-center gap-3 rounded-3xl bg-card p-4 text-left shadow-soft hover:bg-muted">
                    <ToolIcon tool={k} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-snug sm:text-[0.95rem]">{names[k]}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{line[k]}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
  );

  return (
    <>
      <PageHero
        compact
        title={H.title}
        actions={
          <Link href={href(lang, TOOLS.tutor.path)} data-tool="tutor" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-semibold shadow-soft transition hover:bg-muted">
            <Sparkles className="size-4" /> {T.ask}
          </Link>
        }
      >
        <form action={href(lang, "/study")} method="get" role="search" className="mt-3 flex h-11 max-w-xl items-center gap-2 rounded-full bg-card pl-4 pr-1 shadow-soft transition focus-within:ring-2 focus-within:ring-foreground/15">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input name="q" defaultValue={q} maxLength={60} placeholder={T.search} aria-label={T.search} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          <VoiceButton />
          <button className="h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">{t.exams.browse.search}</button>
        </form>
      </PageHero>
      {intro}
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-10">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Link href={href(lang, "/dashboard/review")} data-review-link className={cn(quickTile, "bg-primary text-primary-foreground")}>
            <span className={cn(quickTileIcon, "bg-white/15 dark:bg-black/10")}>
              <Repeat className="size-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{H.revision}</span>
              <span className="block truncate text-xs opacity-75">{stats?.due ? T.dueN.replace("{n}", n(stats.due)) : H.reviewDesc}</span>
            </span>
          </Link>
          <DeskLink lang={lang} tool="planner" className={quickTile}>
            <span className={cn(quickTileIcon, TOOLS.planner.tint)}>
              <CalendarDays className="size-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{T.routine}</span>
              <span className="block truncate text-xs text-muted-foreground">{line.planner}</span>
            </span>
          </DeskLink>
          <Link href={href(lang, TOOLS.results.path)} className={quickTile}>
            <span className={cn(quickTileIcon, "bg-muted text-foreground")}>
              <ChartNoAxesColumn className="size-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{T.resultsShort}</span>
              <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                {stats && stats.streak > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-0.5" title={s.streak}>
                    <Flame className="size-3 text-accent" /> {n(stats.streak)}
                  </span>
                )}
                <span className="truncate">{my?.result != null ? line.results : T.noResult}</span>
              </span>
            </span>
          </Link>
        </div>
        {stopped.length > 0 && !q && !kind && !subject && (
          <section data-stopped>
            <h2 className="mb-3 text-lg font-bold sm:text-xl">{T.stopped}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {stopped.map((x) => (
                <li key={x.key}>
                  <Link href={href(lang, x.href)} className="flex h-full items-center gap-3 rounded-3xl bg-card p-4 shadow-soft hover:bg-muted">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", x.tint)}>
                      <x.icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-semibold leading-snug">{x.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{x.text}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ListFilter tabs={tabs} groups={chips} chipsLabel={T.kindRow}>
          {user && !q && (!mine || (at.own && mine.student && needsSubjects(mine))) && <AskClass locale={lang} back="/study" subjects={!!mine} />}
          {nothing && <EmptyArt title={t.section.emptyTitle} text={q ? T.noneFound : T.none} />}

          {(some || kind === "exams") && examList.length > 0 && (
            <section aria-labelledby="study-exams" data-study-exams>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="study-exams" className="text-lg font-bold sm:text-xl">
                  {t.exams.title}
                </h2>
                {some && exams.length > examList.length && all(link({ ...here, kind: "exams" }))}
              </div>
              <div className={grid}>
                {examList.map((e) => (
                  <ExamCard key={e.exam.id} item={e} locale={lang} headingLevel="h3" />
                ))}
                {!some && <MoreCards key={later.exams.join()} load={moreExamCards} locale={lang} ids={later.exams} label={t.exams.browse.more} failed={t.exams.browse.moreFailed} />}
              </div>
            </section>
          )}
          {((some && !q) || kind === "tools") && toolBlock}
          {(some || kind === "courses") && courseList.length > 0 && (
            <section aria-labelledby="study-courses" data-study-courses>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="study-courses" className="text-lg font-bold sm:text-xl">
                  {t.nav.courses}
                </h2>
                {some && courses.length > courseList.length && all(link({ ...here, kind: "courses" }))}
              </div>
              <div className={grid}>
                {courseList.map((c) => (
                  <CourseCard key={c.id} c={c} locale={lang} heading="h3" done={finished.has(c.id)} />
                ))}
                {!some && <MoreCards key={later.courses.join()} load={moreCourseCards} locale={lang} ids={later.courses} label={t.courses.more} failed={t.exams.browse.moreFailed} />}
              </div>
            </section>
          )}
          {some && !q && qod && (
            <QodCard
              className="nd-panel"
              q={{ id: qod.id, stem: qod.stem, language: qod.language, options: qod.options, subject: qod.subject ? pick({ nameBn: qod.subject.bn, nameEn: qod.subject.en }, "name", lang) : null }}
              locale={lang}
              labels={s}
              notOpen={t.exams.notOpen}
            />
          )}
          {some && !q && (
            <section aria-labelledby="study-start">
              <h2 id="study-start" className="mb-3 text-lg font-bold sm:text-xl">
                {T.everything}
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                {starts.map((x) => (
                  <li key={x.href}>
                    <Link href={href(lang, x.href)} className="flex h-full flex-col gap-2 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-md">
                      <span className={cn("grid size-10 place-items-center rounded-xl", x.tint)}>
                        <x.icon className="size-[18px]" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{x.title}</span>
                        <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{x.text}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!user && !q && (
            <section className="nd-panel flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold">{s.login}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{s.loginText}</p>
              </div>
              <Link href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study`)}`} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
                <LogIn className="size-4" /> {t.nav.login}
              </Link>
            </section>
          )}
        </ListFilter>
      </div>
    </>
  );
}
