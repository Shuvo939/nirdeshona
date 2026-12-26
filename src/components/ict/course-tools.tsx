"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";

import { Bookmark, BookmarkCheck, CalendarClock, Eye, Zap } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { daysLeft, MARK_TAGS, pace } from "@/lib/ict/prefs";
import type { ThemeLabels } from "@/components/theme/theme";
import type { ReadingSizeLabels } from "@/components/content/reading-size";

import type { Outline } from "./course-shell-client";
import { useIctMe } from "./me";
import { useIctPrefs } from "./prefs";

export type ToolId = "search" | "marks" | "study" | "settings";
export const TOOL_EVENT = "nd:ict-tool";
export const openTool = (id: ToolId) => window.dispatchEvent(new CustomEvent(TOOL_EVENT, { detail: id }));

const SearchSheet = dynamic(() => import("./tools/search-sheet"), { ssr: false });
const MarksSheet = dynamic(() => import("./tools/marks-sheet"), { ssr: false });
const StudySheet = dynamic(() => import("./tools/study-sheet"), { ssr: false });
const SettingsSheet = dynamic(() => import("./tools/settings-sheet"), { ssr: false });

/** The course's own popups (search, bookmarks, revision sheet, settings), opened from anywhere with openTool(). Each loads when first opened. */
export function CourseTools({ locale, T, close, outline, theme, sizes }: { locale: Locale; T: IctLabels["tools"]; close: string; outline: Outline; theme: ThemeLabels; sizes: ReadingSizeLabels }) {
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

/** The lesson's bookmark: one tap saves it; the row under the header then says why (important, hard, read again). */
export function BookmarkButton({ lesson, T }: { lesson: string; T: IctLabels["tools"] }) {
  const { marks, mark } = useIctPrefs();
  const on = !!marks[lesson];
  return (
    <button
      type="button"
      onClick={() => mark(lesson, on ? null : "important")}
      aria-pressed={on}
      aria-label={on ? T.unmark : T.mark}
      title={on ? T.unmark : T.mark}
      className={cn("grid size-10 place-items-center rounded-full transition active:scale-90", on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
    >
      {on ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
    </button>
  );
}
export function BookmarkTags({ lesson, T }: { lesson: string; T: IctLabels["tools"] }) {
  const { marks, mark } = useIctPrefs();
  const m = marks[lesson];
  if (!m) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm" role="group" aria-label={T.marks}>
      <span className="mr-1 font-semibold">{T.markedAs}</span>
      {MARK_TAGS.map((t) => (
        <button key={t} type="button" aria-pressed={m.tag === t} onClick={() => mark(lesson, t)} className={cn("h-9 rounded-full px-3.5 font-semibold transition", m.tag === t ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-muted/70")}>
          {T.tags[t]}
        </button>
      ))}
    </div>
  );
}

/** Says that revision mode is on, with the way back to the whole lesson. */
export function RevisionBar({ T }: { T: IctLabels["tools"] }) {
  const { settings, set } = useIctPrefs();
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
  const { me } = useIctMe();
  const { settings: s } = useIctPrefs();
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
    </section>
  );
}
