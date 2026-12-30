"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";

import { useCoursePrefs } from "@/components/course-kit/prefs";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Question } from "@/lib/ict/questions";
import type { BoardQ } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { BoardDeck } from "./board-deck";
import { BOARD_EVENT } from "./left";
import { KnowledgeCheck } from "./lesson-client";

/**
 * Everything to answer at the end of a lesson, in one card: the lesson's own check and, when the
 * lesson has them, the real board questions in a second tab. Both stay mounted, so answers are kept.
 */
export function LessonTests({ checks, lesson, board, L, locale }: { checks: Question[]; lesson: string; /** The real board questions on this lesson. */ board: BoardQ[]; L: IctLabels; locale: Locale }) {
  const uid = useId();
  const { settings } = useCoursePrefs();
  const [tab, setTab] = useState<"own" | "board">("own");
  useEffect(() => {
    const on = () => setTab("board");
    window.addEventListener(BOARD_EVENT, on);
    return () => window.removeEventListener(BOARD_EVENT, on);
  }, []);
  if (!board.length || !settings.board) return <KnowledgeCheck checks={checks} lesson={lesson} L={L} locale={locale} />;
  const tabs = [
    { id: "own" as const, label: L.qs.ownTab, n: checks.length },
    { id: "board" as const, label: L.qs.boardTab, n: board.length },
  ];
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = tab === "own" ? "board" : "own";
    setTab(next);
    document.getElementById(`${uid}-${next}`)?.focus();
  };
  return (
    <section className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-6" aria-labelledby="ict-check">
      <h2 id="ict-check" className="text-lg font-bold">
        {L.check}
      </h2>
      <div role="tablist" aria-label={L.check} onKeyDown={keys} className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`${uid}-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`${uid}-p-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={cn("flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold transition", tab === t.id ? "bg-background text-foreground shadow-sm dark:bg-white/15" : "text-muted-foreground active:bg-background/60")}
          >
            <span className="truncate">{t.label}</span>
            <span className={cn("rounded-full px-1.5 text-xs font-bold tabular-nums", tab === t.id ? "bg-muted dark:bg-white/15" : "bg-background/70")}>{formatNumber(t.n, locale)}</span>
          </button>
        ))}
      </div>
      <div id={`${uid}-p-own`} role="tabpanel" aria-labelledby={`${uid}-own`} hidden={tab !== "own"} className="mt-4">
        <KnowledgeCheck checks={checks} lesson={lesson} L={L} locale={locale} bare />
      </div>
      <div id={`${uid}-p-board`} role="tabpanel" aria-labelledby={`${uid}-board`} hidden={tab !== "board"} className="mt-4">
        <BoardDeck lesson={lesson} items={board} Q={L.qs} />
      </div>
    </section>
  );
}
