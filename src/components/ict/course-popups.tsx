"use client";

import { PictureInPicture2 } from "@/components/icons";
import type { ThreadLabels } from "@/components/community/comment-thread";
import { CoursePanels, HereLesson, LessonPanelButtons } from "@/components/course/panels";
import { useAccount } from "@/components/account/account-provider";
import { lessonPathOf } from "@/lib/ict/lesson-path";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

import { pinBubble } from "./bubbles";
import { LessonExtras } from "./lesson-extras";
import { useIctMe } from "./me";
import { useCourseTalk } from "./talk";

/** HSC ICT's course popups; `bubble` is the label of the notes popup's "keep as bubble" button. */
export function IctPopups({ locale, community, notes, bubble }: { locale: Locale; community: ThreadLabels; notes: Dict["notes"]; bubble: string }) {
  const { me, course, refresh } = useIctMe();
  const { user } = useAccount();
  const home = `/${locale}/ict`;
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
      notesAction={(close) => (
        <button type="button" onClick={() => (pinBubble("notes"), close())} aria-label={bubble} title={bubble} className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
          <PictureInPicture2 className="size-5" />
        </button>
      )}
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
