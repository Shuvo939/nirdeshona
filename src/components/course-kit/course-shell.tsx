import { ArrowLeft } from "@/components/icons";
import { BookmarkIcon, CertificateIcon, ChatIcon, ChallengeIcon, CodeIcon, HomeIcon, LabIcon, LeftIcon, MoreIcon, NewsIcon, NotesIcon, ProgressIcon, QaIcon, SearchIcon, SettingsIcon, StudyIcon, TestIcon, TourIcon, TutorIcon } from "@/components/course-kit/course-icons";

import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { NavProgress } from "@/components/layout/nav-progress";
import { CourseNotesSheet } from "@/components/course-kit/course-notes-sheet";
import { IctPopups } from "@/components/course-kit/course-popups";
import { CourseTools, ToolButton } from "@/components/course-kit/course-tools";
import Link from "@/components/ui/link";
import { CHAPTERS, lessonKey } from "@/lib/ict/content";
import { BOARD_COUNT } from "@/lib/ict/content/board";
import { partsOf } from "@/lib/ict/left";
import { ICT_COURSE_SLUG } from "@/lib/ict/course-rows";
import type { Locale } from "@/lib/i18n/config";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { CourseContents, CourseMore, CourseProgress, CourseSide, CourseTabBar, HeaderNext, LessonScroll, MoreButton, NewsHeaderButton, NotesHeaderButton, QaHeaderButton, TestsHeaderLink, type MoreItem, type Outline } from "./course-shell-client";
import { TutorButton } from "./tutor-button";

/** The chapters and lessons, slim (titles and keys only), for the contents drawer. */
const OUTLINE: Outline = CHAPTERS.map((c) => ({ n: c.n, slug: c.slug, title: c.title, lessons: c.lessons.map((l) => ({ slug: l.slug, title: l.title, minutes: l.minutes, key: lessonKey(c, l), parts: partsOf(l.blocks, BOARD_COUNT[lessonKey(c, l)] ?? 0) })) }));
/** One object, so a page carries it once however many parts of the header use it. */
export const ictOutline = () => OUTLINE;

const sections = (locale: Locale) => {
  const S = getDict(locale).ict.shell;
  const home = href(locale, "/ict");
  return [
    { href: home, label: S.home, exact: true },
    { href: `${home}/lab`, label: S.labs },
    { href: `${home}/code`, label: S.code },
    { href: `${home}/challenges`, label: S.challenges },
    { href: `${home}/tests`, label: S.tests },
    { href: `${home}/progress`, label: getDict(locale).ict.app.progress },
  ];
};

/** Computers: the left sidebar of every page of the course (ui/side-shell.tsx). */
export function IctSide({ locale }: { locale: Locale }) {
  const L = getDict(locale).ict;
  const i = "size-[22px]";
  return (
    <CourseSide
      items={sections(locale)}
      icons={[<HomeIcon key="h" className={i} />, <LabIcon key="l" className={i} />, <CodeIcon key="c" className={i} />, <ChallengeIcon key="x" className={i} />, <TestIcon key="t" className={i} />, <ProgressIcon key="p" className={i} />]}
      outline={ictOutline()}
      locale={locale}
      labels={L.shell}
      left={L.left}
      chapter={{ page: L.homeChapterPage, check: L.chapterCheck.title }}
      base={href(locale, "/ict")}
    />
  );
}

/**
 * The course player's own header: no site header or footer inside the course. Back to the course
 * page, the course name and the learner's progress, the course's sections, contents, tutor and account.
 */
export async function IctCourseHeader({ locale }: { locale: Locale }) {
  const { headerKit } = await import("@/components/layout/header");
  const { accountLabels } = await headerKit(locale);
  const t = getDict(locale);
  const L = t.ict;
  const S = L.shell;
  const P = COURSE_PANELS[locale];
  const home = href(locale, "/ict");
  const nav = sections(locale);
  const i = "size-5";
  const more: MoreItem[] = [
    { href: home, label: S.home, icon: <HomeIcon className={i} />, exact: true, onlyOnLesson: true },
    // The course home, labs, playground and challenges are in the bottom tab bar, so only lesson pages (which have their own bar) list them here.
    { href: "lab", label: S.labs, icon: <LabIcon className={i} />, onlyOnLesson: true },
    { href: "code", label: S.code, icon: <CodeIcon className={i} />, onlyOnLesson: true },
    { href: "challenges", label: S.challenges, icon: <ChallengeIcon className={i} />, onlyOnLesson: true },
    { event: "qa", label: S.qa, icon: <QaIcon className={i} />, notOnLesson: true },
    { event: "chat", label: t.messages.title, icon: <ChatIcon className={i} /> },
    { event: "news", label: P.news, icon: <NewsIcon className={i} /> },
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
          <Link href={href(locale, `/courses/${ICT_COURSE_SLUG}`)} aria-label={S.courseInfo} title={S.courseInfo} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground">
            <ArrowLeft className="size-[26px]" />
          </Link>
          <CourseContents outline={ictOutline()} locale={locale} labels={S} left={L.left} chapter={{ page: L.homeChapterPage, check: L.chapterCheck.title }} base={home} title={L.name} />
          <Link href={href(locale, "/")} aria-label={t.brand} className="flex shrink-0 items-center max-lg:hidden">
            <AppMark priority className="size-9" alt={t.brand} />
          </Link>
          <Link href={home} className="flex min-w-0 items-center gap-2.5 pl-1 lg:border-l lg:border-border lg:pl-3">
            <CourseProgress label={S.progressN} locale={locale} />
            <span className="truncate text-[15px] font-bold max-lg:hidden">{L.title}</span>
          </Link>
          <div className="ml-auto flex min-w-0 pl-1 lg:ml-3">
            <HeaderNext base={home} label={S.continue} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ToolButton id="search" label={L.tools.search} className="flex size-10 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground/[0.07] text-sm text-muted-foreground transition hover:bg-foreground/[0.12] hover:text-foreground active:scale-95 max-sm:hidden xl:w-64 xl:justify-start xl:px-4 2xl:w-80">
              <SearchIcon className="size-5 shrink-0" /> <span className="max-xl:sr-only">{S.searchLessons}</span>
            </ToolButton>
            {/* In the right column where a page has one (globals.css, [data-course-dup]). */}
            <span data-course-dup className="contents">
            <QaHeaderButton label={S.qa} />
            <TutorButton label={L.tutor} className="h-10 bg-foreground/[0.07] px-3 text-muted-foreground hover:text-foreground max-sm:hidden" labelClass="max-lg:hidden" />
            <MoreButton label={S.more} className="grid size-10 place-items-center rounded-full bg-foreground/[0.07] text-muted-foreground transition hover:bg-foreground/[0.12] hover:text-foreground max-sm:hidden">
              <MoreIcon className="size-[22px]" />
            </MoreButton>
            <NewsHeaderButton label={P.news}>
              <NewsIcon className="size-[22px]" />
            </NewsHeaderButton>
            <NotesHeaderButton label={P.notes}>
              <NotesIcon className="size-[22px]" />
            </NotesHeaderButton>
            </span>
            {/* Tests sit beside the bell (computers have them in the course tabs). */}
            <TestsHeaderLink href={`${home}/tests`} label={S.tests}>
              <TestIcon className="size-[22px]" />
            </TestsHeaderLink>
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
        <LessonScroll base={home} />
      </header>
      <CourseTabBar
        items={[nav[0], nav[1], nav[2], nav[3]]}
        icons={[<HomeIcon key="h" className="size-6" />, <LabIcon key="l" className="size-6" />, <CodeIcon key="c" className="size-6" />, <ChallengeIcon key="x" className="size-6" />]}
        search={{ label: L.tools.search, icon: <SearchIcon className="size-6" /> }}
        more={{ label: S.more, icon: <MoreIcon className="size-6" /> }}
      />
      <CourseMore locale={locale} title={S.more} close={S.close} base={home} items={more} />
      <IctPopups locale={locale} community={t.community} notes={t.notes} />
      {/* The old, read-only list: opens only while the popup is switched off in Admin → Settings. */}
      <CourseNotesSheet locale={locale} S={S} allHref={href(locale, "/dashboard/notes?course={courseId}")} />
      <CourseTools locale={locale} T={L.tools} left={L.left} close={S.close} outline={ictOutline()} theme={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} sizes={t.ui.readSize} />
    </>
  );
}
