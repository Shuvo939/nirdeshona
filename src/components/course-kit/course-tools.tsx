"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Bookmark, BookmarkCheck, CalendarClock, Eye, ListChecks, Trash2, X, Zap } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { PLAN } from "@/lib/i18n/course-plan";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { daysLeft, MARK_TAGS, pace } from "@/lib/ict/prefs";
import type { ThemeLabels } from "@/components/theme/theme";
import type { ReadingSizeLabels } from "@/components/content/reading-size";

import type { Outline } from "./course-shell-client";
import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { useCoursePrefs } from "./prefs";

export type ToolId = "search" | "marks" | "study" | "settings" | "tour" | "left";
export const TOOL_EVENT = "nd:ict-tool";
export const openTool = (id: ToolId) => window.dispatchEvent(new CustomEvent(TOOL_EVENT, { detail: id }));

const SearchSheet = dynamic(() => import("./tools/search-sheet"), { ssr: false });
const MarksSheet = dynamic(() => import("./tools/marks-sheet"), { ssr: false });
const StudySheet = dynamic(() => import("./tools/study-sheet"), { ssr: false });
const TourSheet = dynamic(() => import("./tools/tour-sheet"), { ssr: false });
const LeftSheet = dynamic(() => import("./tools/left-sheet"), { ssr: false });
const SettingsSheet = dynamic(() => import("./tools/settings-sheet"), { ssr: false });

/** The course's own popups (search, bookmarks, revision sheet, settings), opened from anywhere with openTool(). Each loads when first opened. */
export function CourseTools({ locale, T, left, close, outline, theme, sizes }: { locale: Locale; T: IctLabels["tools"]; left: IctLabels["left"]; close: string; outline: Outline; theme: ThemeLabels; sizes: ReadingSizeLabels }) {
  const [open, setOpen] = useState<ToolId | null>(null);
  useEffect(() => {
    const on = (e: Event) => setOpen((e as CustomEvent<ToolId>).detail);
    // "/" opens the search, as long as the learner is not typing somewhere.
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || el.isContentEditable || el.closest("input,textarea,select,[contenteditable],[role=dialog]")) return;
      e.preventDefault();
      setOpen("search");
    };
    window.addEventListener(TOOL_EVENT, on);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener(TOOL_EVENT, on);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const p = { locale, T, close, onClose: () => setOpen(null) };
  if (open === "search") return <SearchSheet {...p} />;
  if (open === "marks") return <MarksSheet {...p} outline={outline} />;
  if (open === "left") return <LeftSheet {...p} T={left} />;
  if (open === "tour") return <TourSheet {...p} />;
  if (open === "study") return <StudySheet {...p} />;
  if (open === "settings") return <SettingsSheet {...p} theme={theme} sizes={sizes} />;
  return null;
}

/** A header button that opens one of the popups. */
export function ToolButton({ id, label, className, children }: { id: ToolId; label: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={() => openTool(id)} aria-label={label} title={label} aria-haspopup="dialog" className={className}>
      {children}
    </button>
  );
}

const CARD_MS = 8000;

/**
 * The lesson's bookmark. One tap saves it and a card drops down for a few seconds to say why (important, hard,
 * read again), with a bar that runs down; it waits while it is being touched. Tapping a saved bookmark opens the
 * same card, where it can also be removed (with a confirm popup).
 */
export function BookmarkButton({ lesson, T, locale }: { lesson: string; T: IctLabels["tools"]; locale: Locale }) {
  const { marks, mark } = useCoursePrefs();
  const [confirm, dialog] = useConfirm(locale);
  const [left, setLeft] = useState(0);
  const hold = useRef(false);
  const m = marks[lesson];
  const on = !!m;
  const shown = left > 0 && on;
  useEffect(() => {
    if (!shown) return;
    let at = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      const step = now - at;
      at = now;
      if (!hold.current) setLeft((x) => Math.max(0, x - step));
    }, 100);
    return () => window.clearInterval(t);
  }, [shown]);
  const show = () => {
    hold.current = false;
    setLeft(CARD_MS);
  };
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!on) mark(lesson, "important");
          if (shown) setLeft(0);
          else show();
        }}
        aria-pressed={on}
        aria-expanded={shown}
        aria-label={on ? T.changeMark : T.mark}
        title={on ? T.changeMark : T.mark}
        className={cn("grid size-10 place-items-center rounded-full transition active:scale-90", on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
      >
        {on ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
      </button>
      {shown && (
        <div
          role="group"
          aria-label={T.marks}
          onPointerEnter={(e) => e.pointerType === "mouse" && (hold.current = true)}
          onPointerLeave={() => (hold.current = false)}
          className="absolute right-0 top-full z-30 mt-1.5 w-72 max-w-full overflow-hidden rounded-2xl border border-foreground/10 bg-card/70 p-2 text-foreground shadow-float backdrop-blur-xl backdrop-saturate-150"
        >
          <div className="flex items-center gap-1 pl-1.5">
            <p className="min-w-0 flex-1 truncate text-xs font-semibold" aria-live="polite">{T.markedAs}</p>
            <button type="button" onClick={() => openTool("marks")} className="h-7 shrink-0 rounded-full px-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
              {T.allMarks}
            </button>
            <button
              type="button"
              aria-label={T.unmark}
              title={T.unmark}
              onClick={async () => {
                hold.current = true;
                const ok = await confirm({ title: T.removeMarks.replace("{n}", formatNumber(1, locale)), text: T.removeMarksText, mode: "forever", confirmLabel: T.removeYes });
                hold.current = false;
                if (ok) {
                  mark(lesson, null);
                  setLeft(0);
                }
              }}
              className="grid size-7 shrink-0 place-items-center rounded-full text-danger hover:bg-danger-soft"
            >
              <Trash2 className="size-4" />
            </button>
            <button type="button" onClick={() => setLeft(0)} aria-label={T.closeCard} className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/10">
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-1 grid grid-cols-3 gap-1" role="group" aria-label={T.pickTag}>
            {MARK_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={m.tag === t}
                onClick={() => {
                  mark(lesson, t);
                  // Chosen: a moment to see it, then the card goes, even with the mouse still on it.
                  hold.current = false;
                  setLeft(1400);
                }}
                className={cn("h-8 truncate rounded-xl px-1 text-xs font-semibold transition active:scale-95", m.tag === t ? "bg-foreground text-background" : "bg-foreground/[0.07] hover:bg-foreground/10")}
              >
                {T.tags[t]}
              </button>
            ))}
          </div>
          {/* The time left. */}
          <span className="absolute inset-x-0 bottom-0 h-0.5" aria-hidden>
            <span className="block h-full bg-go transition-[width] duration-100 ease-linear" style={{ width: `${(left / CARD_MS) * 100}%` }} />
          </span>
        </div>
      )}
      {dialog}
    </>
  );
}

/** Says that revision mode is on, with the way back to the whole lesson. */
export function RevisionBar({ T }: { T: IctLabels["tools"] }) {
  const { settings, set } = useCoursePrefs();
  if (settings.mode !== "revision") return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-muted px-4 py-3 text-sm">
      <Zap className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">{T.revisionOn}</span>
      <button type="button" onClick={() => set({ mode: "full" })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 font-semibold">
        <Eye className="size-4" /> {T.fullLesson}
      </button>
    </div>
  );
}

const today = () => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);

/** Course home: days to the exam, today's lessons against the goal, and the pace that finishes the course in time. */
export function GoalCard({ T, locale }: { T: IctLabels["tools"]; locale: Locale }) {
  const { me } = useCourseMe();
  const plan = `/${locale}${useKit().path}/plan`;
  const path = usePathname();
  const { settings: s } = useCoursePrefs();
  if (!me) return null;
  const n = (x: number) => formatNumber(x, locale);
  const days = s.examDate ? daysLeft(s.examDate, today()) : null;
  const left = me.total - me.done;
  const did = Math.min(me.doneToday ?? 0, s.daily);
  const need = days !== null && days > 0 ? pace(left, days) : 0;
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl bg-card p-4 shadow-soft sm:p-5" aria-label={T.goal}>
      <div className="min-w-40 flex-1">
        <h2 className="font-bold">{(me.doneToday ?? 0) >= s.daily ? T.goalDone : T.goalToday.replace("{d}", n(did)).replace("{n}", n(s.daily))}</h2>
        <div className="mt-2.5 flex max-w-xs gap-1.5" aria-hidden>
          {Array.from({ length: s.daily }, (_, i) => (
            <span key={i} className={cn("h-2.5 flex-1 rounded-full", i < did ? "bg-success" : "bg-muted")} />
          ))}
        </div>
        {need > 0 && left > 0 && <p className="mt-2.5 text-sm text-muted-foreground">{(need > s.daily ? T.paceMore : T.paceOk).replace("{n}", n(need))}</p>}
      </div>
      <button type="button" onClick={() => openTool("settings")} className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3 text-left transition hover:bg-muted/70 max-sm:w-full">
        <CalendarClock className="size-6 shrink-0" />
        {days !== null && days >= 0 ? (
          <span>
            <span className="block text-lg font-bold leading-tight">{days === 0 ? T.examToday : T.examIn.replace("{n}", n(days))}</span>
            <span className="text-sm text-muted-foreground">{T.changeGoal}</span>
          </span>
        ) : (
          <span className="text-sm font-semibold">{T.setExam}</span>
        )}
      </button>
      {path !== plan && <Link href={plan} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-go px-4 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[0.98]">
        <ListChecks className="size-4" /> {PLAN[locale].link}
      </Link>}
    </section>
  );
}
