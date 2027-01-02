import { greet } from "@/lib/home/greet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { publicUrl } from "@/lib/storage/url";
import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";
import { ArrowRight, ChartNoAxesColumn, Bookmark, CalendarClock, BookOpenText, ChevronRight, ClipboardCheck, ClipboardPen, Flame, GraduationCap, Hourglass, House, LayoutDashboard, ListChecks, PlayCircle, Plus, Radio, Repeat, Shuffle, Sparkles, Target, NotebookPen, Trophy, UsersRound, Wrench } from "@/components/icons";
import { notFound } from "next/navigation";
import { Fragment, type ReactNode } from "react";

import PublicHome from "@/app/[lang]/(site)/(home)/page";
import { AdSlot } from "@/components/ads/ad-slot";
import { ArticleRow } from "@/components/content/article-card";
import { ExamCard } from "@/components/exam/exam-card";
import { GuidedTour } from "@/components/help/guided-tour";
import { ActivityCard } from "@/components/feed/activity-card";
import { forYouPage } from "@/lib/blog/for-you";
import { feedActivities, studyOf, weakChapters } from "@/lib/feed/activity";
import { studyTopics } from "@/lib/feed/activity-rules";
import { learned } from "@/lib/feed/learn";
import { rankExams, subjectInterest } from "@/lib/feed/picks";
import { QodCard } from "@/components/study/qod-card";
import { AtHand } from "@/components/home/at-hand";
import { ExploreGrid } from "@/components/home/explore-grid";
import Link from "@/components/ui/link";
import { SideFrame } from "@/components/ui/side-frame";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getReadingTopics, listArticles, listOpenExams } from "@/lib/content/queries";
import { TINTS } from "@/lib/content/tint";
import { listCirculars } from "@/lib/circulars";
import { dhakaToday } from "@/lib/circulars/rules";
import { myCourses } from "@/lib/courses";
import { builtinHome } from "@/lib/courses/builtin";
import { sectionTopics } from "@/lib/feed/about";
import { TOOLS } from "@/lib/study/tools";
import { TASK_IDS, type TaskId } from "@/lib/tools/studios";
import { db } from "@/lib/db";
import { levels, profiles, subjects } from "@/lib/db/schema";
import { listCourses } from "@/lib/courses";
import { takesSubject } from "@/lib/syllabus/choices";
import { groupRank, GROUP_LEVELS } from "@/lib/syllabus/groups";
import { CourseCard } from "@/components/course/course-card";
import { listMyAttempts } from "@/lib/exam/view";
import { recentGroupPosts } from "@/lib/forum/groups";
import { postPreview } from "@/lib/blog/media";
import { formatDate, formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioText } from "@/lib/i18n/studios";
import { arrange, defaultHomeOrder, type HomeBlock } from "@/lib/prefs/defs";
import { questionOfTheDay, reviewStats, syncCards } from "@/lib/study";
import { DAILY_GOAL } from "@/lib/study/srs";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** The first tools beside someone's home until they have used some of their own (components/home/at-hand). */
const AT_HAND: Record<"student" | "teacher" | "general", TaskId[]> = {
  student: ["photo/resize", "pdf/scan", "results/gpa", "letters/write"],
  teacher: ["pdf/join", "pdf/scan", "letters/write", "photo/resize"],
  general: ["cv/make", "photo/resize", "pdf/join", "letters/write"],
};

/*
 * A member's home. Signed-in visitors of /<lang> are rewritten here by src/proxy.ts (the URL stays
 * /<lang>); everything is picked from their onboarding answers (who they are, class, subjects, goal)
 * and what they have half done. Without a session it falls back to the public home.
 */
export default async function MemberHome(props: PageProps<"/[lang]/me">) {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const user = await getSessionUser();
  if (!user) return PublicHome(props as unknown as PageProps<"/[lang]">);

  const t = getDict(locale);
  const S = studioText(locale);
  const M = t.me;
  const n = (v: number) => formatNumber(v, locale);
  await syncCards(user.id).catch(() => {});
  const [[profile], sections, stats, attempts, courses, qod, talks, study, mem, closing] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    getReadingTopics(),
    reviewStats(user.id).catch(() => null),
    listMyAttempts(user.id).catch(() => []),
    myCourses(user.id).catch(() => []),
    questionOfTheDay().catch(() => null),
    recentGroupPosts(5).catch(() => []),
    studyOf(user.id).catch(() => null),
    learned(user.id).catch(() => null),
    listCirculars({ view: "open", kind: null, q: null, limit: 3, offset: 0, today: dhakaToday() }).then((r) => r.rows.map((x) => x.c)).catch(() => []),
  ]);
  const type = profile?.accountType ?? null;
  const teacher = roleAtLeast(user.role, "teacher");
  // Reading topics in the order of what they actually read and look for (lib/feed), not a list ticked once at sign-up.
  const chosen = sections
    .filter((x) => x.kind === "knowledge")
    .map((x) => ({ x, v: sectionTopics(x.slug).reduce((sum, k) => sum + Math.max(0, mem?.profile.topics[k] ?? 0), 0) }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 4)
    .map(({ x }) => x);
  const [level] = profile?.levelSlug
    ? await db.select({ id: levels.id, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).where(eq(levels.slug, profile.levelSlug))
    : [];
  // The student's group (HSC humanities, SSC science…) decides which subjects, exams and courses come first.
  const group = type === "student" && profile?.levelSlug && GROUP_LEVELS.test(profile.levelSlug) ? (profile.groupSlug ?? null) : null;
  // What the site has learned of their interests (feed, visits, answers): one order for every list below.
  const topics = study?.learn ? { ...studyTopics(study.results, study.enrolled.map((c) => c.subject).filter((x): x is string => !!x)) } : {};
  for (const [k, v] of Object.entries(mem?.profile.topics ?? {})) topics[k] = (topics[k] ?? 0) + Math.max(0, v) * 0.5;
  const interest = subjectInterest(topics);
  const day = new Date(requestTime() + 6 * 3600_000).toISOString().slice(0, 10);
  const [exams, live, reading, levelSubjects, levelCourses, blog, weak, cards] = await Promise.all([
    listOpenExams(locale, { levelId: level?.id }),
    listOpenExams(locale, { mode: "live" }),
    Promise.all(chosen.map((x) => listArticles({ locale, sectionId: x.id, categoryId: x.categoryId ?? undefined, limit: 3 }).catch(() => []))),
    level
      ? db
          .select({ id: subjects.id, slug: subjects.slug, nameBn: subjects.nameBn, nameEn: subjects.nameEn })
          .from(subjects)
          .where(and(eq(subjects.levelId, level.id), eq(subjects.hidden, false)))
          .orderBy(asc(subjects.sort))
          .catch(() => [])
      : Promise.resolve([]),
    level ? listCourses(locale, { levelId: level.id }, 12).catch(() => []) : Promise.resolve([]),
    // The blog in this member's own order; the seed is the day, so home holds still while they come and go.
    forYouPage({ locale, offset: 0, seed: day.replace(/-/g, ""), signals: {} }, user).then((r) => r.items.filter((p) => !mem?.state.read[p.id]).slice(0, 5)).catch(() => []),
    study ? weakChapters(study.results, locale).catch(() => []) : Promise.resolve([]),
    study?.me ? feedActivities({ locale, page: 0, seed: day, userId: user.id, study, topics, off: ["exam", "groups", "course", "quote", "week", "live"] }).catch(() => []) : Promise.resolve([]),
  ]);
  const studies = { level: profile?.levelSlug ?? null, group, subjects: profile?.subjectSlugs };
  // Subjects they chose to focus on (onboarding) come first; none chosen = all of their group.
  const focus = new Set(profile?.subjectSlugs ?? []);
  const focusRank = (slug: string | null | undefined) => (focus.size && slug && focus.has(slug) ? 0 : 1);
  const mySubjects = levelSubjects
    .filter((x) => takesSubject(x.slug, studies))
    .sort((a, b) => focusRank(a.slug) - focusRank(b.slug) || groupRank(a.slug, group) - groupRank(b.slug, group));
  const forYouExams = rankExams(
    (exams.length ? exams : [])
      .filter((e) => e.exam.mode !== "live" && takesSubject(e.subjectSlug, studies))
      .sort((a, b) => focusRank(a.subjectSlug) - focusRank(b.subjectSlug) || groupRank(a.subjectSlug, group) - groupRank(b.subjectSlug, group)),
    { results: study?.results ?? [], stuck: study?.stuck, chosen: profile?.subjectSlugs ?? [], interest, taken: new Set(study?.taken), locale },
  ).slice(0, 4);
  const myQuestion = cards.find((c) => c.kind === "question");
  const inCourse = new Set(courses.map((c) => c.id));
  const newCourses = levelCourses.filter((c) => !inCourse.has(c.id) && takesSubject(c.subjectSlug, studies));
  // Their blog picks first, filled up from the sections they chose at the start.
  const articles = [...blog.map((p) => ({ ...p, publishedAt: p.publishedAt ? new Date(p.publishedAt) : null })), ...reading.flat().sort((a, b) => +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0))]
    .filter((a, i, all) => all.findIndex((x) => x.id === a.id) === i)
    .slice(0, 5);
  const now = requestTime();
  const openExam = attempts.find((a) => a.attempt.status === "in_progress" && a.attempt.expiresAt.getTime() > now);
  const openCourse = courses.find((c) => !c.completedAt && c.total > 0);
  const homeHref = href(locale, "/");
  const editHref = `/${locale}/welcome?edit&next=${encodeURIComponent(homeHref)}`;
  const card = "rounded-3xl bg-card p-5 shadow-soft sm:p-6";

  // ── Left: the member's own menu, then their courses.
  const navItem = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";
  const nav: [ReactNode, string, string, number?][] = [
    [<House key="h" className="size-4" />, M.nav.home, "/"],
    [<LayoutDashboard key="d" className="size-4" />, M.nav.dashboard, "/dashboard"],
    [<ClipboardCheck key="e" className="size-4" />, M.nav.exams, "/exams"],
    [<Repeat key="r" className="size-4" />, M.nav.review, "/dashboard/review", stats?.due],
    [<GraduationCap key="c" className="size-4" />, M.nav.courses, "/dashboard/courses"],
    [<Trophy key="s" className="size-4" />, M.nav.results, "/dashboard/results"],
    [<Bookmark key="b" className="size-4" />, M.nav.saved, "/dashboard/saved"],
    [<BookOpenText key="f" className="size-4" />, M.nav.feed, "/community"],
    [<Wrench key="t" className="size-4" />, M.nav.tools, "/tools"],
  ];
  const left = (
    <>
      <nav data-tour="me-nav" className="flex flex-col gap-0.5" aria-label={M.title}>
        {nav.map(([icon, label, to, badge], i) => (
          <Link key={to} href={href(locale, to)} className={cn(navItem, to === "/" && "bg-foreground/[0.06]")}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TINTS[i % TINTS.length]}`}>{icon}</span>
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {!!badge && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold tabular-nums text-on-accent">{n(badge)}</span>}
          </Link>
        ))}
      </nav>
      {/* Their courses, one tap from the place they stopped at. */}
      {courses.length > 0 && (
        <nav className="border-t border-border pt-3" aria-label={M.nav.courses}>
          <p className="mb-1 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{M.nav.courses}</p>
          {courses.slice(0, 5).map((c) => (
            <Link key={c.id} href={href(locale, builtinHome(c.builtin) ?? (c.lastLessonId ? `/courses/${c.slug}/learn/${c.lastLessonId}` : `/courses/${c.slug}`))} className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition hover:bg-foreground/[0.05]">
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{n(c.total ? Math.round((c.done / c.total) * 100) : 0)}%</span>
            </Link>
          ))}
        </nav>
      )}
      <Link href={`${homeHref}?view=public`} className="px-2.5 text-xs text-muted-foreground hover:text-foreground hover:underline">
        {M.publicHome} →
      </Link>
    </>
  );

  // ── Right: what they reach for, live exams, circulars about to close, new group posts.
  const right = (
    <>
      <AtHand
        title={M.atHand}
        base={href(locale, "")}
        names={Object.fromEntries(TASK_IDS.map((id) => [id, S.tasks[id].name])) as Record<TaskId, string>}
        start={AT_HAND[type === "teacher" || teacher ? "teacher" : type === "general" ? "general" : "student"]}
        fixed={[
          { href: href(locale, "/dashboard/notes"), label: M.notes, icon: <NotebookPen />, tint: "tint-amber" },
          type === "general"
            ? { href: href(locale, "/dashboard/saved"), label: M.nav.saved, icon: <Bookmark />, tint: "tint-violet" }
            : { href: href(locale, TOOLS.planner.path), label: M.planner, icon: <CalendarClock />, tint: TOOLS.planner.tint },
        ]}
        all={{ href: href(locale, "/tools"), label: M.toolsAll }}
      />
      {/* Only while there is one: an empty card tells nobody anything. */}
      {live.length > 0 && (
        <section className="rounded-2xl bg-card p-4 shadow-soft">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Radio className="size-4 text-danger" /> {M.live}
          </h2>
          <ul className="flex flex-col gap-0.5">
            {live.slice(0, 4).map((e) => (
              <li key={e.exam.id}>
                <Link href={href(locale, `/exams/${e.exam.slug}`)} className="block rounded-xl p-2 text-sm font-semibold leading-snug transition hover:bg-muted">
                  <span className="line-clamp-2">{e.exam.title}</span>
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{[locale === "bn" ? e.levelBn : e.levelEn, locale === "bn" ? e.subjectBn : e.subjectEn].filter(Boolean).join(" · ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {closing.length > 0 && (
        <section className="rounded-2xl bg-card p-4 shadow-soft">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <CalendarClock className="size-4" /> {M.closing}
          </h2>
          <ul className="flex flex-col">
            {closing.map((c) => (
              <li key={c.id}>
                <Link href={href(locale, `/circulars/${c.slug}`)} className="block rounded-xl p-2 text-sm leading-snug transition hover:bg-muted">
                  <span className="line-clamp-2 font-medium">{pick(c, "title", locale)}</span>
                  {c.applyUntil && <span className="mt-0.5 block text-xs text-muted-foreground">{formatDate(new Date(`${c.applyUntil}T00:00:00+06:00`), locale)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {talks.length > 0 && (
        <section className="rounded-2xl bg-card p-4 shadow-soft">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <UsersRound className="size-4" /> {M.community}
          </h2>
          <ul className="flex flex-col">
            {talks.map((p) => (
              <li key={p.id}>
                <Link href={href(locale, `/community/groups/${p.group!.slug}/posts/${p.id}`)} className="block rounded-xl p-2 text-sm leading-snug transition hover:bg-muted">
                  <span className="line-clamp-2">{postPreview(p.body, 120)}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{locale === "en" ? p.group!.nameEn : p.group!.nameBn}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={href(locale, "/community/groups")} className="mt-1 inline-flex items-center gap-1 px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            {M.communityAll} <ArrowRight className="size-3.5" />
          </Link>
        </section>
      )}
    </>
  );

  // ── Middle: greeting and today's plan, then what's half done, then picks in the order that suits them.
  const due = stats?.due ?? 0;
  // The first card: who and when, today's goal as a ring, three numbers that matter, and the one
  // next step that fits right now (an exam left open, revision that is due, today's practice).
  const H = M.hero;
  const today = stats?.today ?? 0;
  const goalPct = Math.min(100, Math.round((today / Math.max(1, DAILY_GOAL)) * 100));
  const examIn = profile?.targetExamAt ? Math.round((Date.parse(`${profile.targetExamAt}T00:00:00+06:00`) - Date.parse(`${new Date(now + 6 * 3600_000).toISOString().slice(0, 10)}T00:00:00+06:00`)) / 86_400_000) : null;
  const next = openExam
    ? { href: `/exams/attempt/${openExam.attempt.id}`, label: H.continueExam, icon: <Hourglass className="size-4" />, note: openExam.title }
    : due > 0
      ? { href: "/dashboard/review/session", label: H.review, icon: <Repeat className="size-4" />, note: M.due.replace("{n}", n(due)) }
      : today < DAILY_GOAL
        ? { href: "/exams/practice", label: H.practice, icon: <ListChecks className="size-4" />, note: H.left.replace("{n}", n(DAILY_GOAL - today)) }
        : { href: "/exams", label: H.newExam, icon: <ClipboardCheck className="size-4" />, note: M.nothingDue };
  const ring = 2 * Math.PI * 34;
  const tiles: [ReactNode, string, string][] = [
    [<Flame key="f" className="size-4 text-warning" />, n(stats?.streak ?? 0), H.streak],
    [<Repeat key="r" className="size-4" />, n(due), H.due],
    examIn !== null && examIn >= 0
      ? [<CalendarClock key="c" className="size-4" />, examIn === 0 ? "!" : n(examIn), examIn === 0 ? H.examToday : H.daysLeft]
      : [<Target key="m" className="size-4" />, n(stats?.mastered ?? 0), H.mastered],
  ];
  const greeting = (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6">
      <div className="flex items-center gap-3 sm:gap-4">
        {/* The member's photo on the left (to their profile), the words beside it, the goal ring on the right. */}
        <Link href={href(locale, "/dashboard/profile")} className="shrink-0 rounded-full">
          <UserAvatar name={user.name} image={publicUrl(profile?.avatarKey) ?? user.image} className="size-14 rounded-full text-xl sm:size-16" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{greet(M, now)}</p>
          <h1 className="mt-0.5 truncate text-2xl font-bold leading-snug sm:text-3xl">{user.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{today >= DAILY_GOAL ? H.goalDone : (stats?.streak ?? 0) === 0 ? H.startStreak : M.lead}</p>
        </div>
        {/* Today's questions against the daily goal. */}
        <div className="relative size-[5.25rem] shrink-0" role="img" aria-label={`${H.goal}: ${n(today)}/${n(DAILY_GOAL)}`}>
          <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--muted)" strokeWidth="8" />
            <circle cx="40" cy="40" r="34" fill="none" stroke={goalPct >= 100 ? "var(--success)" : "var(--foreground)"} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(goalPct / 100) * ring} ${ring}`} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center leading-none">
            <span>
              <span className="block text-lg font-bold tabular-nums">
                {n(today)}
                <span className="text-xs font-normal text-muted-foreground">/{n(DAILY_GOAL)}</span>
              </span>
              <span className="mt-0.5 block text-[10px] text-muted-foreground">{H.goal}</span>
            </span>
          </div>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2">
        {tiles.map(([icon, v, label]) => (
          <div key={label} className="rounded-2xl bg-muted px-2.5 py-2">
            <dd className="flex items-center gap-1.5 text-lg font-bold tabular-nums">
              {icon} {v}
            </dd>
            <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Link href={href(locale, next.href)} className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold", openExam ? "bg-accent text-on-accent" : "bg-primary text-primary-foreground")}>
          {next.icon} {next.label}
        </Link>
        <span className="truncate text-center text-xs text-muted-foreground sm:text-left sm:text-sm">{next.note}</span>
      </div>

      <nav className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs font-semibold">
        {(
          [
            [<Shuffle key="q" className="size-4" />, H.quiz, "/exams/practice"],
            [<Bookmark key="s" className="size-4" />, H.saved, "/dashboard/saved?tab=questions"],
            [<ChartNoAxesColumn key="r" className="size-4" />, H.results, "/dashboard/results"],
          ] as const
        ).map(([icon, label, to]) => (
          <Link key={to} href={href(locale, to)} className="flex items-center justify-center gap-1.5 rounded-full py-1.5 text-foreground/80 hover:bg-muted">
            {icon} {label}
          </Link>
        ))}
      </nav>
    </section>
  );

  const setup = !profile?.onboardedAt && (
    <Link href={editHref} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Sparkles className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{M.setupTitle}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{M.setupText}</span>
      </span>
      <span className="hidden shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground sm:inline">{M.setupCta}</span>
    </Link>
  );

  const resume = openCourse && (
    <section className={card}>
      <h2 className="mb-3 text-lg font-semibold">{M.continue}</h2>
      <div className="flex flex-col gap-2">
        {openCourse && (
          <Link
            href={href(locale, openCourse.lastLessonId ? `/courses/${openCourse.slug}/learn/${openCourse.lastLessonId}` : `/courses/${openCourse.slug}`)}
            className="group flex items-center gap-3 rounded-2xl bg-foreground/[0.04] p-3 transition hover:bg-foreground/[0.08]"
          >
            <PlayCircle className="size-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-muted-foreground">
                {t.dashboard.continueCourse} · {n(Math.round((openCourse.done / openCourse.total) * 100))}%
              </span>
              <span className="block truncate font-semibold">{openCourse.title}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </section>
  );

  const head = (title: string, to: string, all: string) => (
    <div className="mb-2 mt-3 flex items-center justify-between gap-3 px-1 sm:mb-3 sm:mt-2">
      <h2 className="text-lg font-bold">{title}</h2>
      <Link href={href(locale, to)} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        {all} <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
  // My study space: the student's level and group, their subjects (one tap to their exams) and courses.
  const GROUP_NAME: Record<string, { bn: string; en: string }> = {
    science: { bn: "বিজ্ঞান", en: "Science" },
    commerce: { bn: "ব্যবসায় শিক্ষা", en: "Business studies" },
    humanities: { bn: "মানবিক", en: "Humanities" },
  };
  const spaceBlock = level && type !== "teacher" && (
    <section key="space" className={card}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{M.space.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {pick(level, "name", locale)}
            {group && GROUP_NAME[group] ? ` · ${GROUP_NAME[group][locale]}` : ""}
          </p>
        </div>
        <Link href={editHref} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground hover:underline">
          {M.space.change}
        </Link>
      </div>
      {mySubjects.length > 0 && (
        <>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{M.space.subjects}</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {mySubjects.map((x) => (
              <Link
                key={x.id}
                href={`${href(locale, "/exams")}?level=${level.id}&subject=${x.id}`}
                className="rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-medium transition hover:bg-muted"
              >
                {pick(x, "name", locale)}
              </Link>
            ))}
          </div>
        </>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            [ClipboardCheck, M.space.exams, `/exams?level=${level.id}`],
            [GraduationCap, M.space.courses, "/dashboard/courses"],
            [Repeat, M.space.review, "/dashboard/review/session"],
            [Trophy, M.space.results, "/dashboard/results"],
          ] as const
        ).map(([Ico, label, to]) => (
          <Link key={label} href={href(locale, to)} className="flex flex-col items-center gap-2 rounded-2xl bg-foreground/[0.04] px-2 py-3.5 text-center text-xs font-semibold transition hover:bg-foreground/[0.08] sm:text-sm">
            <Ico className="size-5" />
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
  const levelSetup = !level && type === "student" && (
    <Link key="level-setup" href={editHref} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <GraduationCap className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{M.space.pickTitle}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{M.space.pickText}</span>
      </span>
    </Link>
  );
  const coursesBlock = newCourses.length > 0 && (
    <section key="courses">
      {head(M.space.coursesForYou, "/courses", t.me.nav.courses)}
      <div className="grid gap-3 sm:grid-cols-2">
        {newCourses.slice(0, 4).map((c) => (
          <CourseCard key={c.id} c={c} locale={locale} />
        ))}
      </div>
    </section>
  );
  // Where their own answers went wrong most, one tap from practice on just that chapter.
  const weakBlock = weak.length > 0 && (
    <section className={card}>
      <h2 className="text-lg font-semibold">{M.weak.title}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{M.weak.text}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {weak.map((w) => (
          <li key={w.id}>
            <Link href={`${href(locale, "/exams/practice")}?subject=${w.subjectId}&chapter=${w.id}`} className="group flex items-center gap-3 rounded-2xl bg-foreground/[0.04] px-3.5 py-3 transition hover:bg-foreground/[0.08]">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold leading-snug">{w.name}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{w.subject}</span>
              </span>
              <span className="shrink-0 text-right text-sm font-semibold tabular-nums">{M.weak.right.replace("{n}", n(w.pct))}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
  const examsBlock = forYouExams.length > 0 && (
    <section key="exams">
      {head(M.examsForYou, profile?.levelSlug ? `/exams?level=${level?.id ?? ""}` : "/exams", M.examsAll)}
      <div className="grid gap-3 sm:grid-cols-2">
        {forYouExams.map((e) => (
          <ExamCard key={e.exam.id} item={e} locale={locale} />
        ))}
      </div>
    </section>
  );
  const readingBlock = articles.length > 0 && (
    <section key="reading">
      {head(M.readForYou, chosen[0] ? chosen[0].path : "/blog", M.readMore)}
      <div className="flex flex-col gap-3">
        {articles.map((a) => (
          <ArticleRow key={a.id} a={a} locale={locale} />
        ))}
      </div>
    </section>
  );
  // A question picked for them; the question of the day (the same for all) when there is none.
  const qodBlock = myQuestion ? (
    <ActivityCard key="qod" a={myQuestion} id="home-question" locale={locale} L={{ A: t.feed.activity, groups: t.groups }} />
  ) : qod && (
    <QodCard
      key="qod"
      q={{ id: qod.id, stem: qod.stem, language: qod.language, options: qod.options, subject: qod.subject ? pick({ nameBn: qod.subject.bn, nameEn: qod.subject.en }, "name", locale) : null }}
      locale={locale}
      labels={t.study}
      notOpen={t.exams.notOpen}
    />
  );
  const teacherBlock = teacher && (
    <section key="teacher" className={card}>
      <h2 className="mb-3 text-lg font-semibold">{M.teacher}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            // Studio and Today's work on the main site (the main site never links into the admin).
            [Plus, M.tAddQ, "/dashboard/studio/questions/new"],
            [ClipboardPen, M.tNewExam, "/dashboard/studio/exams/new"],
            [ListChecks, M.tReview, "/dashboard/work#grade"],
            [GraduationCap, M.tCourses, "/dashboard/studio/courses"],
          ] as const
        ).map(([Ico, label, to]) => (
          <Link key={to} href={href(locale, to)} className="flex flex-col items-center gap-2 rounded-2xl bg-foreground/[0.04] px-2 py-3.5 text-center text-xs font-semibold transition hover:bg-foreground/[0.08] sm:text-sm">
            <Ico className="size-5" />
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
  // My goal: the countdown to their exam and a small plan for today, from their own answers.
  const G = M.goal;
  const daysLeft = profile?.targetExamAt ? Math.round((Date.parse(`${profile.targetExamAt}T00:00:00+06:00`) - Date.parse(`${new Date(now + 6 * 3600_000).toISOString().slice(0, 10)}T00:00:00+06:00`)) / 86_400_000) : null;
  const goalKey = profile?.goal as keyof typeof t.onboarding.goals | null | undefined;
  const hasGoal = !!(goalKey || daysLeft !== null);
  const goalBlock = type !== "teacher" && (hasGoal ? (
    <section key="goal" className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{G.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {goalKey ? t.onboarding.goals[goalKey]?.label : null}
          </p>
        </div>
        <Link href={editHref} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground hover:underline">
          {G.edit}
        </Link>
      </div>
      {daysLeft !== null && (
        <div className={cn("mt-4 flex items-center gap-4 rounded-2xl p-4", daysLeft >= 0 ? "bg-foreground text-background" : "bg-muted")}>
          <CalendarClock className="size-7 shrink-0" />
          <p className="text-[15px] font-semibold leading-snug">
            {daysLeft > 0 ? (
              <>
                <span className="mr-1 font-display text-3xl tabular-nums">{n(daysLeft)}</span> {G.daysShort}
              </>
            ) : daysLeft === 0 ? (
              G.today
            ) : (
              G.passed
            )}
          </p>
        </div>
      )}
      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{G.plan}</p>
      <ul className="flex flex-col gap-1.5">
        {(
          [
            [Shuffle, G.planPractice.replace("{n}", n(DAILY_GOAL)), "/exams/practice"],
            ...(due > 0 ? ([[Repeat, `${G.planReview} · ${n(due)}`, "/dashboard/review/session"]] as const) : []),
            [BookOpenText, G.planRead, chosen[0] ? chosen[0].path : "/blog"],
          ] as const
        ).map(([Ico, label, to]) => (
          <li key={to}>
            <Link href={href(locale, to)} className="group flex items-center gap-3 rounded-2xl bg-foreground/[0.04] px-3.5 py-3 text-[15px] font-medium transition hover:bg-foreground/[0.08]">
              <Ico className="size-[18px] shrink-0" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ) : (
    <Link key="goal" href={editHref} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-foreground text-background">
        <Target className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{G.set}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{G.setText}</span>
      </span>
    </Link>
  ));

  // Each member arranges their home (Customise → My home); the default order suits who they are:
  // students their goal and space first, readers reading first, teachers their tools first.
  const kind = type === "general" ? "general" : type === "teacher" || teacher ? "teacher" : "student";
  const parts: Record<HomeBlock, ReactNode> = {
    goal: goalBlock,
    space: spaceBlock || levelSetup,
    exams: (weakBlock || examsBlock) && (
      <div className="flex flex-col gap-2 sm:gap-5">
        {weakBlock}
        {examsBlock}
      </div>
    ),
    qod: qodBlock,
    courses: coursesBlock,
    reading: readingBlock,
    teacher: teacherBlock,
  };
  const blocks = arrange(defaultHomeOrder(kind), { order: [], hidden: [] }).map((k) => (parts[k] ? <Fragment key={k}>{parts[k]}</Fragment> : null));

  return (
    <SideFrame locale={locale} footer="home" left={left} right={right}>
      <GuidedTour locale={locale} helpHref={href(locale, "/help")} labels={t.tour} />
      <div className="flex flex-col gap-2 sm:gap-5">
        {greeting}
        {setup}
        {resume}
        {/* Every section, one tap each: nothing to set up to reach any of them. */}
        <ExploreGrid locale={locale} t={t} />
        <AdSlot slot="home-top" />
        {blocks}
      </div>
    </SideFrame>
  );
}

function requestTime() {
  return Date.now();
}

