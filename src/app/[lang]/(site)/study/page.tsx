import type { Metadata } from "next";
import { ArrowRight, Bookmark, CalendarCheck, ChartNoAxesColumn, ClipboardCheck, FileText, FolderOpen, GraduationCap, KeyRound, Flame, ListChecks, LogIn, Megaphone, PenLine, Repeat, School, Shuffle, Sparkles, Target, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { AskClass, ForYouHead } from "@/components/account/for-you-head";
import { CourseList } from "@/components/dashboard/parts";
import { QodCard } from "@/components/study/qod-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { listOpenExams } from "@/lib/content/queries";
import { myCourses } from "@/lib/courses";
import { formatNumber, isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myClassNamed } from "@/lib/prefs";
import { questionOfTheDay, reviewStats, syncCards, type ReviewStats } from "@/lib/study";
import { needsSubjects, takesSubject } from "@/lib/syllabus/choices";
import { groupRank } from "@/lib/syllabus/groups";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study;
  return { title: t.hub.title, description: t.hub.text, alternates: { canonical: `/${lang}/study`, languages: { bn: "/bn/study", en: "/en/study" } } };
}

export default async function StudyHub({ params }: PageProps<"/[lang]/study">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const s = t.study;
  const n = (v: number) => formatNumber(v, lang);
  const user = await getSessionUser();
  let stats: ReviewStats | null = null;
  if (user) {
    await syncCards(user.id).catch(() => {});
    stats = await reviewStats(user.id).catch(() => null);
  }
  const [qod, mine, enrolled] = await Promise.all([
    questionOfTheDay().catch(() => null),
    user ? myClassNamed(user.id).catch(() => null) : null,
    user ? myCourses(user.id).catch(() => []) : [],
  ]);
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
    { href: "/exams/practice", icon: Shuffle, title: X.practice, text: X.practiceDesc },
    { href: "/courses", icon: GraduationCap, title: t.nav.courses, text: H.coursesDesc },
    { href: "/dashboard/review", icon: Repeat, title: H.revision, text: H.reviewDesc },
    { href: "/exams/join", icon: KeyRound, title: X.join, text: X.joinDesc },
    { href: "/circulars", icon: Megaphone, title: X.circulars, text: X.circularsDesc },
    { href: "/documents", icon: FolderOpen, title: H.documents, text: H.documentsDesc },
    { href: "/leaderboard", icon: Trophy, title: X.leaderboard, text: X.leaderboardDesc },
  ];

  const tools = [
    { href: "/study/tutor", icon: Sparkles, title: s.tutor.title, text: s.tutor.hubText },
    { href: "/study/writing", icon: PenLine, title: s.writing.title, text: s.writing.hubText },
    { href: "/study/pdf", icon: FileText, title: s.pdf.title, text: s.pdf.hubText },
    { href: "/study/quiz-maker", icon: ListChecks, title: s.quizMaker.title, text: s.quizMaker.hubText },
    { href: "/study/coach", icon: Target, title: s.coach.title, text: s.coach.hubText },
    { href: "/study/planner", icon: CalendarCheck, title: s.planner.title, text: s.planner.hubText },
    { href: "/exams/practice", icon: Shuffle, title: s.practice, text: s.practiceText },
    { href: "/dashboard/saved?tab=questions", icon: Bookmark, title: s.saved, text: s.savedText },
    { href: "/dashboard/results", icon: ChartNoAxesColumn, title: s.results, text: s.resultsText },
  ];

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
      {going.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-6">
          <h2 className="mb-3 text-lg font-bold sm:text-xl">{t.forYou.continue}</h2>
          <CourseList items={going} locale={lang} labels={t.courses} />
        </section>
      )}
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
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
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
                  <span className="inline-flex items-center gap-1">
                    <Flame className="size-3.5" /> {n(stats.streak)} {s.streak}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="size-3.5" /> {n(stats.mastered)} {s.mastered}
                  </span>
                </p>
              </div>
              <Link href={href(lang, "/dashboard/review")} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background">
                <Repeat className="size-4" /> {s.dash.openReview}
              </Link>
            </section>
          ) : null}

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

        <aside className="space-y-6">
          <section className="nd-panel rounded-3xl bg-card p-3 shadow-soft">
            <h2 className="px-3 pt-3 text-sm font-semibold">{s.tools}</h2>
            <ul className="mt-2">
              {tools.map((x) => (
                <li key={x.href}>
                  <Link href={href(lang, x.href)} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-muted">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted">
                      <x.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{x.title}</span>
                      <span className="block text-xs text-muted-foreground">{x.text}</span>
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
