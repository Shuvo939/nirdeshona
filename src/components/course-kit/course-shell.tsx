import { Fragment } from "react";

import { ArrowLeft } from "@/components/icons";
import { BookmarkIcon, CertificateIcon, ChatIcon, ChallengeIcon, CodeIcon, PenIcon, HomeIcon, LabIcon, LeftIcon, MoreIcon, NewsIcon, NotesIcon, PlanIcon, ProgressIcon, QaIcon, SearchIcon, SettingsIcon, StudyIcon, TestIcon, TourIcon, TutorIcon } from "@/components/course-kit/course-icons";

import { GO_BACK, HEADER_BACK } from "@/components/layout/header-btn";
import { AppMark } from "@/components/layout/brand";
import { accountLabels } from "@/components/layout/account-labels";
import { HeaderAccount } from "@/components/layout/header-account";
import { NavProgress } from "@/components/layout/nav-progress";
import { CourseNotesSheet } from "@/components/course-kit/course-notes-sheet";
import { CoursePopups } from "@/components/course-kit/course-popups";
import { CourseTools, ToolButton } from "@/components/course-kit/course-tools";
import Link from "@/components/ui/link";
import { outlineOf, type KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import { PLAN } from "@/lib/i18n/course-plan";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { CourseContents, CourseMore, CourseProgress, CourseSide, CourseTabBar, HeaderNext, LessonScroll, MoreButton, NewsHeaderButton, NotesHeaderButton, QaHeaderButton, TestsHeaderLink, type MoreItem } from "./course-shell-client";
import { DeskBar, HeaderRooms, type DeskStep } from "./desk-bar";
import { CourseView } from "./course-view";
import { TutorButton } from "./tutor-button";

const sections = (locale: Locale, course: KitContent) => {
  const L = course.labels(locale);
  const S = L.shell;
  const home = href(locale, course.kit.path);
  return [
    { href: home, label: S.home, exact: true },
    { href: `${home}/lab`, label: S.labs },
    { href: `${home}/${course.maker.path}`, label: S.code },
    { href: `${home}/challenges`, label: S.challenges },
    { href: `${home}/tests`, label: S.tests },
    { href: `${home}/progress`, label: L.app.progress },
  ];
};

/** The rooms of the bottom bar: a course with a part of its own (the book) has it there, and its challenges under "more". */
const rooms = (locale: Locale, course: KitContent, size: string) => {
  const [home, labs, maker, challenges] = sections(locale, course);
  const Maker = MAKER[course.maker.icon];
  const part = course.kit.parts?.find((p) => p.page);
  return {
    part: !!part,
    items: [
      { ...home, icon: <HomeIcon className={size} /> },
      ...(part ? [{ href: `${home.href}/${part.id}`, label: part[locale].short, exact: false, icon: <StudyIcon className={size} /> }] : []),
      { ...labs, icon: <LabIcon className={size} /> },
      { ...maker, icon: <Maker className={size} /> },
      ...(part ? [] : [{ ...challenges, icon: <ChallengeIcon className={size} /> }]),
    ],
  };
};

const MAKER = { code: CodeIcon, studio: PenIcon };

/** The bar at the bottom of the page's column on tablets and computers (./desk-bar.tsx). */
export function CourseDeskBar({ course, locale, step }: { course: KitContent; locale: Locale; step?: DeskStep }) {
  const { part, items } = rooms(locale, course, "size-[22px]");
  return <DeskBar label={course.labels(locale).title} step={step} items={part ? items : items.slice(0, 3)} />;
}

/** Computers: the left sidebar of every page of the course (ui/side-shell.tsx): search and the lessons, nothing else. */
export function CourseSideBar({ course, locale }: { course: KitContent; locale: Locale }) {
  const L = course.labels(locale);
  return (
    <CourseSide
      outline={outlineOf(course)}
      locale={locale}
      labels={L.shell}
      left={L.left}
      chapter={{ page: L.homeChapterPage, check: L.chapterCheck.title, soon: L.soon }}
      base={href(locale, course.kit.path)}
    />
  );
}

/**
 * The course player's own header: no site header or footer inside the course. Back to the course
 * page, the course name and the learner's progress, the course's sections, contents, tutor and account.
 */
export async function CourseHeader({ course, locale }: { course: KitContent; locale: Locale }) {
  const t = getDict(locale);
  const L = course.labels(locale);
  const S = L.shell;
  const P = COURSE_PANELS[locale];
  const home = href(locale, course.kit.path);
  const nav = sections(locale, course);
  const Maker = MAKER[course.maker.icon];
  const i = "size-5";
  const bar = rooms(locale, course, "size-6");
  const more: MoreItem[] = [
    { href: home, label: S.home, icon: <HomeIcon className={i} />, exact: true, onlyOnLesson: true },
    // The course home, labs, playground and challenges are in the bottom tab bar, so only lesson pages (which have their own bar) list them here.
    { href: "lab", label: S.labs, icon: <LabIcon className={i} />, onlyOnLesson: true },
    { href: course.maker.path, label: S.code, icon: <Maker className={i} />, onlyOnLesson: true },
    { href: "challenges", label: S.challenges, icon: <ChallengeIcon className={i} />, onlyOnLesson: !bar.part },
    { event: "qa", label: S.qa, icon: <QaIcon className={i} />, notOnLesson: true },
    { event: "chat", label: t.messages.title, icon: <ChatIcon className={i} /> },
    { event: "news", label: P.news, icon: <NewsIcon className={i} /> },
    { href: "plan", label: PLAN[locale].title, icon: <PlanIcon className={i} /> },
    { event: "left", label: L.left.title, icon: <LeftIcon className={i} /> },
    { event: "marks", label: L.tools.marks, icon: <BookmarkIcon className={i} /> },
    { event: "tour", label: L.tools.tour, icon: <TourIcon className={i} /> },
    { event: "study", label: L.tools.study, icon: <StudyIcon className={i} /> },
    { event: "settings", label: L.tools.settings, icon: <SettingsIcon className={i} /> },
    { event: "tutor", label: L.tutor, icon: <TutorIcon className={i} />, notOnLesson: true },
    { href: "progress", label: S.progressPage, icon: <ProgressIcon className={i} /> },
    { href: href(locale, "/certificates/{serial}"), label: S.certificateGet, icon: <CertificateIcon className={i} />, need: "serial" },
  ];
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-(--header-h) max-w-[90rem] items-center gap-1.5 px-3 sm:gap-2 sm:px-4 [&_.nd-hdr-icon]:size-[22px] max-lg:[&_button:has(>.nd-hdr-icon)]:size-9">
          <Link href={href(locale, `/courses/${course.kit.slug}`)} aria-label={S.courseInfo} title={S.courseInfo} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden">
            <ArrowLeft className="size-[26px]" />
          </Link>
          <CourseContents outline={outlineOf(course)} locale={locale} labels={S} left={L.left} chapter={{ page: L.homeChapterPage, check: L.chapterCheck.title, soon: L.soon }} base={home} title={L.name} />
          {/* Laptops: the way back stands first, in words; the logo after it. */}
          <Link href={href(locale, `/courses/${course.kit.slug}`)} title={S.courseInfo} className={HEADER_BACK}>
            <ArrowLeft className="size-5" /> {GO_BACK[locale]}
          </Link>
          <Link href={href(locale, "/")} aria-label={t.brand} className="flex shrink-0 items-center max-lg:hidden">
            <AppMark priority className="size-9" alt={t.brand} />
          </Link>
          <Link href={home} className="flex min-w-0 shrink-[9999] items-center gap-2.5 pl-1 lg:min-w-16 lg:border-l lg:border-border lg:pl-3">
            <CourseProgress label={S.progressN} locale={locale} />
            {/* The whole name or none of it: a name that does not fit wraps out of sight instead of being cut to a letter. */}
            <span className="flex h-6 min-w-0 flex-wrap overflow-hidden text-[15px] leading-6 font-bold max-lg:hidden">
              <span aria-hidden className="h-6 w-px" />
              <span className="whitespace-nowrap">{L.title}</span>
            </span>
          </Link>
          <HeaderRooms
            label={S.more}
            items={[
              { ...nav[3], icon: <ChallengeIcon className={i} /> },
              { ...nav[4], icon: <TestIcon className={i} /> },
              { ...nav[5], icon: <ProgressIcon className={i} /> },
            ]}
          />
          <div className="ml-auto flex min-w-0 pl-1 lg:ml-3">
            <HeaderNext base={home} label={S.continue} />
          </div>
          {/* Wider letters than usual: first the course's name goes, then the search box narrows; nothing leaves the screen. */}
          <div className="ml-auto flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5 xl:shrink [&>*]:shrink-0">
            <ToolButton id="search" label={L.tools.search} className="flex size-10 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground/[0.07] text-sm text-muted-foreground transition hover:bg-foreground/[0.12] hover:text-foreground active:scale-95 max-sm:hidden xl:w-40 xl:min-w-10 xl:!shrink xl:justify-start xl:px-4 min-[1400px]:w-64 2xl:w-80">
              <SearchIcon className="size-5 shrink-0" /> <span className="truncate max-xl:sr-only">{S.searchLessons}</span>
            </ToolButton>
            <CourseView locale={locale} />
            {/* In the right column where a page has one (globals.css, [data-course-dup]). */}
            <span data-course-dup className="contents">
            <QaHeaderButton label={S.qa} />
            <TutorButton label={L.tutor} className="h-10 bg-foreground/[0.07] px-3 text-muted-foreground hover:text-foreground max-sm:hidden" labelClass="max-[1400px]:hidden" />
            <MoreButton label={S.more} className="grid size-10 place-items-center rounded-full bg-foreground/[0.07] text-muted-foreground transition hover:bg-foreground/[0.12] hover:text-foreground max-sm:hidden">
              <MoreIcon className="size-[22px]" />
            </MoreButton>
            {/* On small laptops the row is full: news is under "more" there. */}
            <span className="contents lg:max-[1400px]:hidden">
            <NewsHeaderButton label={P.news}>
              <NewsIcon className="size-[22px]" />
            </NewsHeaderButton>
            </span>
            <NotesHeaderButton label={P.notes}>
              <NotesIcon className="size-[22px]" />
            </NotesHeaderButton>
            </span>
            {/* Tests sit beside the bell (computers have them in HeaderRooms). */}
            <TestsHeaderLink href={`${home}/tests`} label={S.tests}>
              <TestIcon className="size-[22px]" />
            </TestsHeaderLink>
            <HeaderAccount locale={locale} labels={accountLabels(locale)} />
          </div>
        </div>
        <LessonScroll base={home} />
      </header>
      <CourseTabBar
        label={L.title}
        items={bar.items.map(({ href, label, exact }) => ({ href, label, exact }))}
        icons={bar.items.map((x) => <Fragment key={x.href}>{x.icon}</Fragment>)}
        search={{ label: L.tools.search, icon: <SearchIcon className="size-6" /> }}
        more={{ label: S.more, icon: <MoreIcon className="size-6" /> }}
      />
      <CourseMore locale={locale} title={S.more} close={S.close} base={home} items={more} />
      <CoursePopups locale={locale} community={t.community} notes={t.notes} />
      {/* The old, read-only list: opens only while the popup is switched off in Admin → Settings. */}
      <CourseNotesSheet locale={locale} S={S} allHref={href(locale, "/dashboard/notes?course={courseId}")} />
      <CourseTools locale={locale} T={L.tools} left={L.left} close={S.close} outline={outlineOf(course)} theme={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} sizes={t.ui.readSize} />
    </>
  );
}
