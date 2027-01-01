"use client";

import { MoreIcon, QaIcon, SearchIcon, TutorIcon } from "@/components/course-kit/course-icons";

import { useEffect } from "react";

import Link from "@/components/ui/link";
import { later } from "@/lib/browser/course-outbox";

import { MORE_EVENT } from "./course-shell-client";
import { openTool } from "./course-tools";
import { useCourseMe } from "./me";
import { useCourseTalk } from "./talk";
import { openSathi } from "@/components/help/open-sathi";
import { useKit } from "./kit-context";
import { useWay, type UnitWay } from "./unit-way";

/**
 * Previous / next for a lesson on phones: a bar fixed at the bottom (previous · questions · tutor · search ·
 * more · next), always at hand while reading. Wider screens have DeskBar. The course is one line:
 * a chapter's lessons, its check, then the next chapter's lessons.
 */
export function LessonBar({ lesson, labels, ...step }: { /** None on a chapter's page and check. */ lesson?: string; prev: string; next: string; labels: { prev: string; next: string; prevShort: string; nextShort: string; tutor: string; contents: string; more: string; qa: string; search: string }; way?: UnitWay }) {
  const { prev, next } = useWay(step);
  const kit = useKit();
  const { me } = useCourseMe();
  const enrolled = !!me?.enrolled;
  const talk = useCourseTalk();
  // The course page's "continue" opens the last lesson the learner looked at.
  useEffect(() => {
    if (!enrolled || !lesson) return;
    later(kit.api, { seen: lesson });
  }, [enrolled, lesson, kit]);
  // The middle three look like the course's tab bar: icon over its name, and the whole cell shaded while pressed.
  const cell = "group flex h-[calc(3.75rem+env(safe-area-inset-bottom))] min-w-0 flex-1 items-center justify-center pb-[env(safe-area-inset-bottom)] transition active:bg-muted";
  const pill = "flex w-full min-w-0 flex-col items-center gap-0.5 text-[11px] font-semibold text-muted-foreground group-active:font-bold group-active:text-foreground";
  return (
    <>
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
