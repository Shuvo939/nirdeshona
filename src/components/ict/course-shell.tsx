import { ArrowLeft, Award, BarChart3, ClipboardCheck, Code2, FlaskConical, GraduationCap, House, Info, LayoutGrid, LifeBuoy, NotebookPen, Star, Trophy } from "lucide-react";

import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { NavProgress } from "@/components/layout/nav-progress";
import Link from "@/components/ui/link";
import { CHAPTERS, lessonKey } from "@/lib/ict/content";
import { ICT_COURSE_SLUG } from "@/lib/ict/course-rows";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { CourseContents, CourseMore, CourseNav, CourseProgress, CourseTabBar, MoreButton, type MoreItem, type Outline } from "./course-shell-client";
import { ContentsIcon } from "./contents-icon";
import { TutorButton } from "./tutor-panel";

/** The chapters and lessons, slim (titles and keys only), for the contents drawer. */
export function ictOutline(): Outline {
  return CHAPTERS.map((c) => ({ n: c.n, slug: c.slug, title: c.title, lessons: c.lessons.map((l) => ({ slug: l.slug, title: l.title, minutes: l.minutes, key: lessonKey(c, l) })) }));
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
  const home = href(locale, "/ict");
  const nav = [
    { href: home, label: S.home, exact: true },
    { href: `${home}/lab`, label: S.labs },
    { href: `${home}/code`, label: S.code },
    { href: `${home}/challenges`, label: S.challenges },
    { href: `${home}/tests`, label: S.tests },
  ];
  const i = "size-5";
  const more: MoreItem[] = [
    { event: "contents", label: S.contents, icon: <ContentsIcon className="size-[1.1rem]" /> },
    { href: home, label: S.home, icon: <House className={i} /> },
    { href: "lab", label: S.labs, icon: <FlaskConical className={i} /> },
    { href: "code", label: S.code, icon: <Code2 className={i} /> },
    { href: "challenges", label: S.challenges, icon: <Trophy className={i} /> },
    { href: "tests", label: S.tests, icon: <ClipboardCheck className={i} /> },
    { event: "tutor", label: L.tutor, icon: <GraduationCap className={i} /> },
    { href: href(locale, "/courses/{course}/progress"), label: S.progressPage, icon: <BarChart3 className={i} /> },
    { href: href(locale, "/dashboard/notes?course={courseId}"), label: S.allNotes, icon: <NotebookPen className={i} /> },
    { href: href(locale, "/certificates/{serial}"), label: S.certificateGet, icon: <Award className={i} />, need: "serial" },
    { href: href(locale, "/courses/{course}#reviews"), label: S.reviews, icon: <Star className={i} /> },
    { href: href(locale, `/courses/${ICT_COURSE_SLUG}`), label: S.courseInfo, icon: <Info className={i} /> },
    { href: href(locale, "/help"), label: S.help, icon: <LifeBuoy className={i} /> },
  ];
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-1.5 px-3 sm:gap-2 sm:px-4">
          <Link href={href(locale, `/courses/${ICT_COURSE_SLUG}`)} aria-label={S.courseInfo} title={S.courseInfo} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted">
            <ArrowLeft className="size-5" />
          </Link>
          <CourseContents outline={ictOutline()} locale={locale} labels={S} base={home} nav={nav} title={L.name} />
          <Link href={href(locale, "/")} aria-label={t.brand} className="flex shrink-0 items-center max-lg:hidden">
            <AppMark priority className="size-9" alt={t.brand} />
          </Link>
          <Link href={home} className="flex min-w-0 items-center gap-2.5 pl-1 lg:border-l lg:border-border lg:pl-3">
            <CourseProgress label={S.progressN} />
          </Link>
          <CourseNav items={nav} />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
            <TutorButton label={L.tutor} className="h-10 bg-muted px-3 text-foreground max-sm:hidden" />
            <MoreButton label={S.more} className="grid size-10 place-items-center rounded-full hover:bg-muted max-sm:hidden">
              <LayoutGrid className="size-5" />
            </MoreButton>
            <MoreButton label={S.more} className="grid size-10 place-items-center rounded-full hover:bg-muted sm:hidden">
              <LayoutGrid className="size-5" />
            </MoreButton>
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
      </header>
      <CourseTabBar
        items={[nav[0], nav[1], nav[2], nav[4]]}
        icons={[<House key="h" className="size-5" />, <FlaskConical key="l" className="size-5" />, <Code2 key="c" className="size-5" />, <ClipboardCheck key="x" className="size-5" />]}
        more={{ label: S.more, icon: <LayoutGrid className="size-5" /> }}
      />
      <CourseMore title={S.more} close={S.close} base={home} items={more} />
    </>
  );
}
