"use client";

import { ChevronLeft, ChevronRight, GraduationCap, ListTree } from "lucide-react";

import { useEffect } from "react";

import Link from "@/components/ui/link";

import { CONTENTS_EVENT } from "./course-shell-client";
import { useIctMe } from "./me";
import { askTutor } from "./tutor-panel";

/**
 * Previous / next for a lesson: plain buttons under the lesson on computers; on phones a bar fixed
 * at the bottom (previous · contents · tutor · next), always at hand while reading.
 */
export function LessonBar({ lesson, prev, next, labels }: { lesson: string; prev: string; next: string; labels: { prev: string; next: string; tutor: string; contents: string } }) {
  const { me } = useIctMe();
  const enrolled = !!me?.enrolled;
  // The course page's "continue" opens the last lesson the learner looked at.
  useEffect(() => {
    if (!enrolled) return;
    void fetch("/api/ict/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ seen: lesson }) }).catch(() => {});
  }, [enrolled, lesson]);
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md sm:hidden print:hidden"
        aria-label={`${labels.prev} / ${labels.next}`}
      >
        <div className="flex items-center gap-1.5">
          <Link href={prev} className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-muted px-3 text-sm font-semibold">
            <ChevronLeft className="size-4 shrink-0" /> <span className="truncate">{labels.prev}</span>
          </Link>
          <button type="button" onClick={() => window.dispatchEvent(new Event(CONTENTS_EVENT))} aria-label={labels.contents} className="grid size-11 shrink-0 place-items-center rounded-full bg-muted">
            <ListTree className="size-5" />
          </button>
          <button type="button" onClick={() => askTutor({ lesson })} aria-label={labels.tutor} className="grid size-11 shrink-0 place-items-center rounded-full bg-muted">
            <GraduationCap className="size-5" />
          </button>
          <Link href={next} className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-foreground px-3 text-sm font-semibold text-background">
            <span className="truncate">{labels.next}</span> <ChevronRight className="size-4 shrink-0" />
          </Link>
        </div>
      </nav>
    </>
  );
}
