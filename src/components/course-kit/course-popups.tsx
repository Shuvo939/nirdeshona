"use client";

import type { ThreadLabels } from "@/components/community/comment-thread";
import { CoursePanels, HereLesson, LessonPanelButtons } from "@/components/course/panels";
import { useAccount } from "@/components/account/account-provider";
import { lessonPathOf } from "@/lib/ict/lesson-path";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

import { LessonExtras } from "./lesson-extras";
import { useCourseMe } from "./me";
import { useCourseTalk } from "./talk";
import { useKit } from "./kit-context";

/** The course's popups, with the course's live progress. */
export function CoursePopups({ locale, community, notes }: { locale: Locale; community: ThreadLabels; notes: Dict["notes"] }) {
  const { me, course, refresh } = useCourseMe();
  const { user } = useAccount();
  const home = `/${locale}${useKit().path}`;
  return (
    <CoursePanels
      course={course && { id: course.id, slug: course.slug, enrolled: !!me?.enrolled, staff: !!user?.teacher || !!user?.staff }}
      locale={locale}
      community={community}
      notes={notes}
      homeHref={home}
      lessonHref={(l) => `/${locale}${lessonPathOf(l.key)}`}
      onEnrolled={refresh}
      hashScope={course?.popup === true}
    />
  );
}

/** Under an ICT lesson: two buttons for the popups, or (old way) the Q&A and notes section itself. */
export function LessonTalk(props: Parameters<typeof LessonExtras>[0] & { title: string; preview: boolean; module: string; lessonKey: string }) {
  const { old } = useCourseTalk();
  const { title, preview, module, lessonKey, ...extras } = props;
  if (old) return <LessonExtras {...extras} />;
  return (
    <>
      <HereLesson id={props.lessonId} title={title} preview={preview} module={module} lessonKey={lessonKey} />
      <LessonPanelButtons locale={props.locale} />
    </>
  );
}
