"use client";

import { MoreIcon, QaIcon, SearchIcon, TutorIcon } from "@/components/course-kit/course-icons";

import { useEffect } from "react";

import Link from "@/components/ui/link";

import { MORE_EVENT } from "./course-shell-client";
import { openTool } from "./course-tools";
import { useCourseMe } from "./me";
import { useCourseTalk } from "./talk";
import { openSathi } from "@/components/help/open-sathi";
import { useKit } from "./kit-context";

/**
 * Previous / next for a lesson: plain buttons under the lesson on computers; on phones a bar fixed
 * at the bottom (previous · contents · tutor · next), always at hand while reading. The course is one line:
 * a chapter's lessons, its check, then the next chapter's lessons.
 */
export function LessonBar({ lesson, prev, next, labels, phoneOnly }: { /** None on a chapter's page and check. */ lesson?: string; /** Only the phones' bar, no buttons on computers. */ phoneOnly?: boolean; prev: string; next: string; labels: { prev: string; next: string; prevShort: string; nextShort: string; tutor: string; contents: string; more: string; qa: string; search: string } }) {
  const kit = useKit();
  const { me } = useCourseMe();
  const enrolled = !!me?.enrolled;
  const talk = useCourseTalk();
  // The course page's "continue" opens the last lesson the learner looked at.
  useEffect(() => {
    if (!enrolled || !lesson) return;
    void fetch(`${kit.api}/progress`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ seen: lesson }) }).catch(() => {});
  }, [enrolled, lesson, kit]);
  // The middle three look like the course's tab bar: icon over its name, and the whole cell shaded while pressed.
  const cell = "group flex h-[calc(3.75rem+env(safe-area-inset-bottom))] min-w-0 flex-1 items-center justify-center pb-[env(safe-area-inset-bottom)] transition active:bg-muted";
  const pill = "flex w-full min-w-0 flex-col items-center gap-0.5 text-[11px] font-semibold text-muted-foreground group-active:font-bold group-active:text-foreground";
  return (
    <>
      {!phoneOnly && <nav className="hidden items-center justify-between gap-2 sm:flex" aria-label={`${labels.prev} / ${labels.next}`}>
        <Link href={prev} title={labels.prev} aria-label={labels.prev} className="grid h-10 min-w-14 place-items-center px-4 text-sm font-semibold rounded-2xl bg-go text-white transition hover:opacity-90 active:scale-95">
          {labels.prevShort}
        </Link>
        <Link href={next} title={labels.next} aria-label={labels.next} className="grid h-10 min-w-14 place-items-center px-4 text-sm font-semibold rounded-2xl bg-go text-white transition hover:opacity-90 active:scale-95">
          {labels.nextShort}
        </Link>
      </nav>}
      <nav
        data-bottom-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-1.5 backdrop-blur-md sm:hidden print:hidden"
        aria-label={`${labels.prev} / ${labels.next}`}
      >
        <div className="flex items-center">
          <Link href={prev} title={labels.prev} aria-label={labels.prev} className="mb-[env(safe-area-inset-bottom)] grid h-10 min-w-14 shrink-0 place-items-center px-2 text-[13px] font-semibold rounded-2xl bg-go text-white transition active:scale-95">
            {labels.prevShort}
          </Link>
          {/* The old way has Q&A only under a lesson. */}
          {!(talk.old && !lesson) && (
            <button type="button" onClick={() => talk.open("qa")} aria-label={labels.qa} title={labels.qa} className={cell}>
              <span className={pill}>
                <QaIcon className="size-6" />
                <span className="max-w-full truncate px-1">{labels.qa}</span>
              </span>
            </button>
          )}
          <button type="button" onClick={() => openSathi()} aria-label={labels.tutor} title={labels.tutor} className={cell}>
            <span className={pill}>
              <TutorIcon className="size-6" />
              <span className="max-w-full truncate px-1">{labels.tutor}</span>
            </span>
          </button>
          <button type="button" onClick={() => openTool("search")} aria-label={labels.search} title={labels.search} className={cell}>
            <span className={pill}>
              <SearchIcon className="size-6" />
              <span className="max-w-full truncate px-0.5">{labels.search}</span>
            </span>
          </button>
          <button type="button" onClick={() => window.dispatchEvent(new Event(MORE_EVENT))} aria-label={labels.more} title={labels.more} className={cell}>
            <span className={pill}>
              <MoreIcon className="size-6" />
              <span className="max-w-full truncate px-1">{labels.more}</span>
            </span>
          </button>
          <Link href={next} title={labels.next} aria-label={labels.next} className="mb-[env(safe-area-inset-bottom)] grid h-10 min-w-14 shrink-0 place-items-center px-2 text-[13px] font-semibold rounded-2xl bg-go text-white transition active:scale-95">
            {labels.nextShort}
          </Link>
        </div>
      </nav>
    </>
  );
}
