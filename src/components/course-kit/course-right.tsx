import type { ReactNode } from "react";

import { PageOutline } from "@/components/course/page-outline";
import { GoalCard } from "@/components/course-kit/course-tools";
import { BookmarkIcon, NewsIcon, NotesIcon, QaIcon, SettingsIcon, StudyIcon, TourIcon, TutorIcon } from "@/components/course-kit/course-icons";
import { LeftCard } from "@/components/course-kit/left";
import { SideRight } from "@/components/ui/side-shell";
import { writtenUnits, type KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import { href } from "@/lib/utils";

import { CourseDeskBar } from "./course-shell";
import type { DeskStep } from "./desk-bar";
import { RightProgress, RightTools, type RightTool } from "./course-right-client";

/**
 * A page of the course beside its right-hand column (wide screens): what belongs to this page first
 * (`children` of `side`), then where the learner is, the daily goal, what was skipped, and the tools.
 */
export function CourseColumns({ course, locale, side, home, outline, step, children }: { course: KitContent; locale: Locale; /** This page's own part of the column. */ side?: ReactNode; /** The course home shows the progress itself. */ home?: boolean; /** Lessons: the headings of the page. */ outline?: boolean; /** Previous and next in the bar under the page. */ step?: DeskStep; children: ReactNode }) {
  const L = course.labels(locale);
  const P = COURSE_PANELS[locale];
  const base = href(locale, course.kit.path);
  const i = "size-[22px]";
  const tools: RightTool[] = [
    { event: "qa", label: P.qa, icon: <QaIcon className={i} /> },
    { event: "tutor", label: L.tutor, icon: <TutorIcon className={i} /> },
    { event: "notes", label: P.notes, icon: <NotesIcon className={i} /> },
    // The tile is narrow: "Announcements" does not fit.
    { event: "news", label: locale === "en" ? "News" : P.news, icon: <NewsIcon className={i} /> },
    { event: "marks", label: L.tools.marks, icon: <BookmarkIcon className={i} /> },
    { event: "study", label: L.tools.study, icon: <StudyIcon className={i} /> },
    { event: "tour", label: L.tools.tour, icon: <TourIcon className={i} /> },
    { event: "settings", label: L.tools.settings, icon: <SettingsIcon className={i} /> },
  ];
  const first = writtenUnits(course)[0];
  const right = (
    <div className="course-ui flex flex-col gap-5">
      {!home && first && <RightProgress base={base} locale={locale} first={{ href: `${base}/${first.slug}/${first.lessons[0].slug}`, title: first.lessons[0].title }} labels={{ start: L.start, go: L.app.go, done: L.app.doneOf, first: L.app.startWith, progress: L.app.progress }} />}
      {outline && <PageOutline selector=".ict-lesson" title={P.onPage} />}
      {side}
      <GoalCard T={L.tools} locale={locale} />
      <LeftCard T={L.left} locale={locale} />
      <RightTools title={P.tools} items={tools} />
    </div>
  );
  return (
    <SideRight solid right={right} label={P.tools} footer={<CourseDeskBar course={course} locale={locale} step={step} />}>
      {/* The gaps on computers are the column's, the same on every page (globals.css). */}
      <div data-course-col className="min-w-0">{children}</div>
    </SideRight>
  );
}
