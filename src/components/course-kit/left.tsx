"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";

import { Check, ChevronRight, ListChecks } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { countLeft, findLeft, PART_BLOCKS, partsLeft, type LeftPart, type LessonPart } from "@/lib/ict/left";

import { openTool } from "./course-tools";
import { useCourseMe } from "./me";
import { useCoursePrefs } from "./prefs";

/** Sent when the board questions' tab should open (LessonTests listens). */
export const BOARD_EVENT = "nd:ict-board";
/** The address of one part of a lesson: "#do-lab". */
export const partHash = (p: LeftPart) => `#do-${p}`;

/** Parts the learner has switched off in the settings: they are not on the page, so not asked for. */
function useHidden(): ReadonlySet<LessonPart> {
  const { settings } = useCoursePrefs();
  return useMemo(() => new Set<LessonPart>([...(settings.board ? [] : ["board" as const]), ...(settings.practice ? [] : ["think" as const])]), [settings.board, settings.practice]);
}

/** Everything skipped in the course so far, by chapter; empty until the progress is known. */
export function useLeft() {
  const { me, outline, lessonLocked } = useCourseMe();
  const hidden = useHidden();
  return useMemo(() => {
    const groups = me ? findLeft(outline, me.lessons, { hidden, locked: lessonLocked }) : [];
    return { groups, count: countLeft(groups) };
  }, [me, outline, hidden, lessonLocked]);
}

/** Scrolls to a part of the lesson on screen and rings it for a moment. */
function goPart(p: LeftPart) {
  if (p === "board") window.dispatchEvent(new Event(BOARD_EVENT));
  const seen = (s: string) => [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.offsetParent !== null);
  const el = (p === "check" || p === "board" ? null : seen(PART_BLOCKS[p].map((t) => `.ict-blocks > [data-b="${t}"]`).join(","))) ?? document.getElementById("ict-check")?.closest<HTMLElement>("section");
  if (!el) return;
  el.style.scrollMarginTop = "5rem";
  el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  el.classList.add("ict-found");
  window.setTimeout(() => el.classList.remove("ict-found"), 2600);
}

/**
 * Around a lesson's blocks: notices when a lab is used, code is run, a "think first" or a written question is
 * opened, so the course can say later what was skipped. Also takes the learner to the part named in the address.
 */
export function PracticeWatch({ lesson, children }: { lesson: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const { did } = useCourseMe();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const on = (e: Event) => {
      const t = e.target as HTMLElement;
      const b = t.closest<HTMLElement>("[data-b]")?.dataset.b;
      if (b === "lab") did(lesson, "lab");
      else if (b === "written" && t.closest("summary")) did(lesson, "written");
      else if (b && PART_BLOCKS.think.includes(b) && t.closest("button,input,label")) did(lesson, "think");
    };
    const run = () => did(lesson, "run");
    el.addEventListener("click", on);
    el.addEventListener("change", on);
    window.addEventListener("nd:ict-run", run);
    return () => {
      el.removeEventListener("click", on);
      el.removeEventListener("change", on);
      window.removeEventListener("nd:ict-run", run);
    };
  }, [lesson, did]);
  useEffect(() => {
    const p = location.hash.match(/^#do-(lab|run|think|written|board|check)$/)?.[1] as LeftPart | undefined;
    if (!p) return;
    // After the page has settled (pictures and labs above change its height).
    const t = window.setTimeout(() => goPart(p), 600);
    return () => window.clearTimeout(t);
  }, [lesson]);
  return <div ref={box}>{children}</div>;
}

/** At the end of a lesson: what there was to do in it, ticked or one tap away. */
export function LessonLeft({ lesson, T, locale }: { lesson: string; T: IctLabels["left"]; locale: Locale }) {
  const { me, outline } = useCourseMe();
  const hidden = useHidden();
  const l = outline.flatMap((c) => c.lessons).find((x) => x.key === lesson);
  const s = me?.lessons[lesson];
  if (!me || !l) return null;
  const left = partsLeft(l, s, hidden);
  if (!left.length) return s ? <p className="flex items-center gap-2 text-sm font-semibold text-success"><Check className="size-5" /> {T.allDone}</p> : null;
  return (
    <section className="rounded-3xl bg-warning-soft p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-bold">
        <ListChecks className="size-5 shrink-0" /> {T.inLesson.replace("{n}", formatNumber(left.length, locale))}
      </h2>
      <p className="mt-0.5 text-sm text-foreground/75">{T.inLessonText}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {left.map((p) => (
          <button key={p} type="button" onClick={() => goPart(p)} className="inline-flex h-10 items-center gap-1 rounded-full bg-card pl-4 pr-2.5 text-sm font-semibold text-foreground transition active:scale-95">
            {T.parts[p]} <ChevronRight className="size-4 text-muted-foreground" />
          </button>
        ))}
      </div>
    </section>
  );
}

/** "২টি পাঠ বাদ পড়েছে, ৩টি পাঠে কাজ বাকি, ১টি অধ্যায় যাচাই বাকি" */
export function leftSummary(c: ReturnType<typeof countLeft>, T: IctLabels["left"], locale: Locale) {
  const n = (x: number) => formatNumber(x, locale);
  return [c.jumped ? T.nJumped.replace("{n}", n(c.jumped)) : "", c.unfinished ? T.nUnfinished.replace("{n}", n(c.unfinished)) : "", c.checks ? T.nChecks.replace("{n}", n(c.checks)) : ""].filter(Boolean).join(", ");
}

/** The course home's card: shown only when something was skipped; opens the whole list. */
export function LeftCard({ T, locale }: { T: IctLabels["left"]; locale: Locale }) {
  const { count } = useLeft();
  if (!count.all) return null;
  return (
    <button type="button" onClick={() => openTool("left")} aria-haspopup="dialog" className="flex w-full items-center gap-3.5 rounded-3xl bg-card p-4 text-left shadow-soft transition active:scale-[0.99] sm:p-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-warning-soft"><ListChecks className="size-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{T.title}</span>
        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{leftSummary(count, T, locale)}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
    </button>
  );
}
