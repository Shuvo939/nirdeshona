"use client";

import { Search } from "@/components/icons";
import { useState } from "react";

import { CommentThread, type ThreadFilter, type ThreadLabels } from "@/components/community/comment-thread";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import { cn } from "@/lib/utils";

import type { PanelProps } from "./panels";

/** Questions and answers: of the lesson on screen, or of the whole course with each question's lesson on it. */
export function QaPanel({ course, lesson, scope, locale, lessonHref, homeHref, close, labels }: PanelProps & { labels: ThreadLabels }) {
  const T = COURSE_PANELS[locale];
  const [filter, setFilter] = useState<ThreadFilter>({ q: "", only: "all" });
  const whole = scope === "course" || !lesson;
  const self = typeof window === "undefined" ? homeHref : window.location.pathname;
  return (
    <div className="flex flex-col gap-4 p-4 pb-10">
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 rounded-full bg-muted px-3.5 focus-within:ring-2 focus-within:ring-foreground/15">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} placeholder={T.searchQa} aria-label={T.searchQa} className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
        </label>
        <div className="flex gap-1.5">
          {(["all", "open", "mine"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={filter.only === k} onClick={() => setFilter({ ...filter, only: k })} className={cn("h-9 rounded-full px-3.5 text-[13px] font-semibold transition", filter.only === k ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
              {T[k]}
            </button>
          ))}
        </div>
      </div>
      <CommentThread
        keep
        anchorId="course-qa"
        target={whole ? { kind: "course", id: course.id } : { kind: "lesson", id: lesson.id }}
        locale={locale}
        loginHref={`/${locale}/login?next=${encodeURIComponent(self)}`}
        signupHref={`/${locale}/signup`}
        postAuthorId={null}
        labels={labels}
        placeholder={whole ? T.askCourse : T.askLesson}
        empty={whole ? T.qaEmptyCourse : T.qaEmptyLesson}
        noMatch={T.noMatch}
        filter={filter}
        place={whole ? (c) => (c.lesson ? { label: c.lesson.title, href: lessonHref(c.lesson), onOpen: close } : { label: T.wholeCourse, href: homeHref, onOpen: close }) : undefined}
      />
    </div>
  );
}
