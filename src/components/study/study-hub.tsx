import type { ReactNode } from "react";

import { ArrowRight, ClipboardCheck, FolderOpen, GraduationCap, KeyRound, Flame, ListChecks, LogIn, Megaphone, Repeat, School, Sparkles, Trophy } from "@/components/icons";

import { IconArt } from "@/components/illustrations/art";
import { AskClass, ForYouHead } from "@/components/account/for-you-head";
import { DeskLink } from "@/components/help/desk-link";
import { DishaFace } from "@/components/help/disha-face";
import { toolNames } from "@/components/study/kit/shell";
import { ToolIcon } from "@/components/study/kit/tool-icon";
import { QodCard } from "@/components/study/qod-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { listOpenExams } from "@/lib/content/queries";
import { myCourses } from "@/lib/courses";
import { formatNumber, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myClassNamed } from "@/lib/prefs";
import { toolText } from "@/lib/i18n/tools";
import { coachStats } from "@/lib/coach";
import { hubNumbers } from "@/lib/study/hub";
import { DESK_TOOLS, TOOLS, type ToolKey } from "@/lib/study/tools";
import { questionOfTheDay, reviewStats, syncCards, type ReviewStats } from "@/lib/study";
import { needsSubjects, takesSubject } from "@/lib/syllabus/choices";
import { groupRank } from "@/lib/syllabus/groups";
import { cn, href } from "@/lib/utils";

/** The study page: /study, and /study/tutor with Disha's introduction on top (`intro`). */
export async function StudyHub({ lang, intro }: { lang: Locale; intro?: ReactNode }) {
  const t = getDict(lang);
  const s = t.study;
  const n = (v: number) => formatNumber(v, lang);
  const user = await getSessionUser();
  let stats: ReviewStats | null = null;
  if (user) {
    await syncCards(user.id).catch(() => {});
    stats = await reviewStats(user.id).catch(() => null);
  }
  const [qod, mine, enrolled, my, weak] = await Promise.all([
    questionOfTheDay().catch(() => null),
    user ? myClassNamed(user.id).catch(() => null) : null,
    user ? myCourses(user.id).catch(() => []) : [],
    user ? hubNumbers(user.id).catch(() => null) : null,
    user ? coachStats(user.id, lang).then((c) => c.weak.length).catch(() => 0) : 0,
  ]);
  if (stats && my) stats = { ...stats, due: stats.due + my.cards, total: Math.max(stats.total, my.cards) };
  const going = enrolled.filter((c) => !c.completedAt && c.total > 0).slice(0, 2);
  const exams = mine
    ? (await listOpenExams(lang, { levelId: mine.levelId }))
        .filter((e) => takesSubject(e.subjectSlug, mine))
        .sort((a, b) => Number(b.exam.mode === "live") - Number(a.exam.mode === "live") || groupRank(a.subjectSlug, mine.group) - groupRank(b.subjectSlug, mine.group))
        .slice(0, 4)
    : [];

  const H = s.hub;
  const X = t.navx;
  // Where to start: the study parts of the site, one tap each.
  const starts = [
    { href: "/exams", icon: ClipboardCheck, title: X.allExams, text: X.allExamsDesc },
    { href: "/courses", icon: GraduationCap, title: t.nav.courses, text: H.coursesDesc },
    { href: "/dashboard/review", icon: Repeat, title: H.revision, text: H.reviewDesc },
    { href: "/exams/join", icon: KeyRound, title: X.join, text: X.joinDesc },
    { href: "/circulars", icon: Megaphone, title: X.circulars, text: X.circularsDesc },
    { href: "/documents", icon: FolderOpen, title: H.documents, text: H.documentsDesc },
    { href: "/leaderboard", icon: Trophy, title: X.leaderboard, text: X.leaderboardDesc },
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
    ...going.map((c) => ({ key: c.id, href: c.slug === "hsc-ict" ? "/ict" : c.lastLessonId ? `/courses/${c.slug}/learn/${c.lastLessonId}` : `/courses/${c.slug}`, title: c.title, text: T.courseLeft.replace("{d}", n(c.done)).replace("{t}", n(c.total)), icon: GraduationCap, tint: "tint-blue" })),
  ].slice(0, 3);

  return (
    <>
      <PageHero
        title={H.title}
        text={H.text}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: H.title }]}
        aside={
          <IconArt>
            <School className="size-[38%]" />
          </IconArt>
        }
      />
      {intro}
      {stopped.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-6" data-stopped>
          <h2 className="mb-3 text-lg font-bold sm:text-xl">{T.stopped}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
      <div className="mx-auto max-w-6xl px-4 pb-6">
          {!user ? (
            <section className="nd-panel flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
              <div>
                <h2 className="text-lg font-semibold">{s.login}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{s.loginText}</p>
              </div>
              <Link
                href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study`)}`}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
              >
                <LogIn className="size-4" /> {t.nav.login}
              </Link>
            </section>
          ) : stats && stats.total === 0 ? (
            <section className="nd-panel rounded-3xl bg-card p-6 shadow-soft sm:p-8">
              <p className="text-sm text-muted-foreground">{s.empty}</p>
              <Link href={href(lang, "/exams")} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
                {s.emptyCta} <ArrowRight className="size-4" />
              </Link>
            </section>
          ) : stats ? (
            <section className="nd-panel flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-8" data-review-link>
              <div>
                <p className="text-sm font-semibold text-muted-foreground">{stats.due > 0 ? s.due : s.dueNone}</p>
                <p className="mt-1 text-xl font-semibold">{stats.due > 0 ? <span className="font-display text-4xl tabular-nums">{n(stats.due)}</span> : s.allDone}</p>
                <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                  {stats.streak > 0 && <span className="inline-flex items-center gap-1">
                    <Flame className="size-3.5" /> {n(stats.streak)} {s.streak}
                  </span>}
                  {stats.mastered > 0 && <span className="inline-flex items-center gap-1">
                    <Trophy className="size-3.5" /> {n(stats.mastered)} {s.mastered}
                  </span>}
                </p>
              </div>
              <Link href={href(lang, "/dashboard/review")} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background">
                <Repeat className="size-4" /> {s.dash.openReview}
              </Link>
            </section>
          ) : null}
      </div>
      <section className="mx-auto max-w-6xl px-4 pb-6" aria-labelledby="study-tools" data-tools>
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
        <ul className="mt-2.5 grid gap-2.5 sm:mt-3 sm:grid-cols-3 sm:gap-3">
          {(["practice", "saved", "results"] as const).map((k) => (
            <li key={k} data-tool={k}>
              <Link href={href(lang, TOOLS[k].path)} className="flex h-full w-full items-center gap-3 rounded-3xl bg-card p-4 text-left shadow-soft hover:bg-muted">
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
      {mine && exams.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-6">
          <ForYouHead locale={lang} mine={mine} back="/study" title={t.forYou.exams} className="mb-3" />
          <ul className="nd-panel grid rounded-3xl bg-card p-2 shadow-soft sm:p-3 lg:grid-cols-2 lg:gap-x-3">
            {exams.map(({ exam, questionCount, subjectBn, subjectEn }) => (
              <li key={exam.id}>
                <Link href={href(lang, `/exams/${exam.slug}`)} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-muted">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted">
                    <ClipboardCheck className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span lang={exam.locale} className="block truncate text-sm font-semibold">{exam.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[exam.mode === "live" ? t.exams.live : null, lang === "bn" ? subjectBn : subjectEn, `${n(questionCount)} ${t.exams.questions}`, `${n(exam.durationMinutes)} ${t.exams.minutes}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {user && (!mine || (mine.student && needsSubjects(mine))) && (
        <div className="mx-auto max-w-6xl px-4 pb-6">
          <AskClass locale={lang} back="/study" subjects={!!mine} />
        </div>
      )}
      <div className="mx-auto max-w-6xl px-4 pb-6">
          {qod ? (
            <QodCard
              className="nd-panel"
              q={{ id: qod.id, stem: qod.stem, language: qod.language, options: qod.options, subject: qod.subject ? pick({ nameBn: qod.subject.bn, nameEn: qod.subject.en }, "name", lang) : null }}
              locale={lang}
              labels={s}
              notOpen={t.exams.notOpen}
            />
          ) : (
            <section className="nd-panel rounded-3xl bg-card p-6 text-sm text-muted-foreground shadow-soft">{s.qodNone}</section>
          )}
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-10">
        <section className="nd-panel rounded-3xl bg-card p-4 shadow-soft sm:p-6" aria-labelledby="study-start">
          <h2 id="study-start" className="px-1 text-base font-semibold">
            {H.start}
          </h2>
          {/* One line each, like the "More practice" list (two columns on computers). */}
          <ul className="mt-2 grid lg:grid-cols-2 lg:gap-x-3">
            {starts.map((x) => (
              <li key={x.href}>
                <Link href={href(lang, x.href)} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-muted">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted">
                    <x.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{x.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{x.text}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
