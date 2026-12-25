"use client";

import { ChevronLeft, ChevronRight } from "@/components/icons";
import { MoreIcon, QaIcon, TutorIcon } from "@/components/ict/course-icons";

import { useEffect } from "react";

import Link from "@/components/ui/link";

import { MORE_EVENT } from "./course-shell-client";
import { openLessonQa } from "./lesson-extras";
import { useIctMe } from "./me";
import { askTutor } from "./tutor-panel";

/**
 * Previous / next for a lesson: plain buttons under the lesson on computers; on phones a bar fixed
 * at the bottom (previous · contents · tutor · next), always at hand while reading.
 */
export function LessonBar({ lesson, prev, next, labels }: { lesson: string; prev: string; next: string; labels: { prev: string; next: string; prevShort: string; nextShort: string; tutor: string; contents: string; more: string; qa: string } }) {
  const { me } = useIctMe();
  const enrolled = !!me?.enrolled;
  // The course page's "continue" opens the last lesson the learner looked at.
  useEffect(() => {
    if (!enrolled) return;
    void fetch("/api/ict/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ seen: lesson }) }).catch(() => {});
  }, [enrolled, lesson]);
  // The middle three look like the course's tab bar: icon over its name, and a soft pill while pressed.
  const cell = "group flex h-12 min-w-0 flex-1 items-center justify-center";
  const pill = "flex w-full max-w-[4.75rem] flex-col items-center gap-0.5 rounded-2xl py-1 text-[11px] font-semibold text-muted-foreground transition group-active:scale-95 group-active:bg-muted group-active:font-bold group-active:text-foreground";
  const btn = "inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold transition active:scale-95";
  return (
    <>
      <nav className="hidden items-center justify-between gap-2 sm:flex" aria-label={`${labels.prev} / ${labels.next}`}>
        <Link href={prev} className={`${btn} bg-card shadow-soft hover:bg-muted`}>
          <ChevronLeft className="size-4" /> {labels.prev}
        </Link>
        <Link href={next} className={`${btn} bg-foreground text-background`}>
          {labels.next} <ChevronRight className="size-4" />
        </Link>
      </nav>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md sm:hidden print:hidden"
        aria-label={`${labels.prev} / ${labels.next}`}
      >
        <div className="flex items-center gap-1">
          <Link href={prev} title={labels.prev} aria-label={labels.prev} className="inline-flex h-11 w-[4.75rem] shrink-0 items-center justify-center gap-0.5 rounded-full bg-muted pl-1 pr-2 text-[13px] font-semibold transition active:scale-95">
            <ChevronLeft className="size-5 shrink-0" /> <span className="truncate">{labels.prevShort}</span>
          </Link>
          <button type="button" onClick={() => openLessonQa()} aria-label={labels.qa} title={labels.qa} className={cell}>
            <span className={pill}>
              <QaIcon className="size-6" />
              <span className="max-w-full truncate px-1">{labels.qa}</span>
            </span>
          </button>
          <button type="button" onClick={() => askTutor({ lesson })} aria-label={labels.tutor} title={labels.tutor} className={cell}>
            <span className={pill}>
              <TutorIcon className="size-6" />
              <span className="max-w-full truncate px-1">{labels.tutor}</span>
            </span>
          </button>
          <button type="button" onClick={() => window.dispatchEvent(new Event(MORE_EVENT))} aria-label={labels.more} title={labels.more} className={cell}>
            <span className={pill}>
              <MoreIcon className="size-6" />
              <span className="max-w-full truncate px-1">{labels.more}</span>
            </span>
          </button>
          <Link href={next} title={labels.next} aria-label={labels.next} className="inline-flex h-11 w-[4.75rem] shrink-0 items-center justify-center gap-0.5 rounded-full bg-foreground pl-2 pr-1 text-[13px] font-semibold text-background transition active:scale-95">
            <span className="truncate">{labels.nextShort}</span> <ChevronRight className="size-5 shrink-0" />
          </Link>
        </div>
      </nav>
    </>
  );
}
