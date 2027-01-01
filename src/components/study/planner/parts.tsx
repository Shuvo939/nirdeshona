"use client";

import type { ReactNode } from "react";

import { Check, Sparkles, Timer } from "@/components/icons";
import Link from "@/components/ui/link";
import { duration, plannerText } from "@/lib/i18n/planner";
import { dateText, type Locale } from "@/lib/i18n/config";
import { startPath, type PlanItem } from "@/lib/study/plan-items";
import { hm } from "@/lib/study/planner-rules";
import { cn, href } from "@/lib/utils";

/* Small shared pieces of the planner. */

export const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-6";
export const field = "h-12 w-full min-w-0 rounded-xl border border-border bg-card px-3 text-base outline-none focus:border-foreground sm:text-[0.95rem]";
export const main = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50";
export const quiet = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70 disabled:opacity-50";
export const LENGTHS = [15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180];

export const digits = (v: number | string, lang: Locale) => (lang === "bn" ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
export const at = (min: number, lang: Locale) => digits(hm(min), lang);
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

/** "28 December" (with the weekday when asked) for a calendar day. */
export function dayLabel(day: string, lang: Locale, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) {
  return dateText(`${day}T00:00:00Z`, lang, { weekday: !!o.weekday, day: !!o.day, month: o.month === "short" ? "short" : "long", year: !!o.year, zone: "utc" });
}

export function Label({ text, children, className }: { text: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5 text-sm font-medium", className)}>
      {text}
      {children}
    </label>
  );
}

/** One choice out of a few, as a row of buttons. */
export function Pick<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; text: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)} className={cn("min-h-11 rounded-full px-4 text-sm font-semibold transition", value === o.v ? "bg-foreground text-background" : "bg-muted hover:bg-border/70")}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

export function whenText(i: { startMin: number | null; minutes: number }, lang: Locale) {
  const T = plannerText(lang);
  return i.startMin === null ? `${T.anytime}, ${duration(i.minutes, lang)}` : `${at(i.startMin, lang)} – ${at(i.startMin + i.minutes, lang)}`;
}

/** A planned item as a row: tick, what and when, and the way to begin it. */
export function ItemRow({ item, lang, canTick, onToggle, onOpen, onTimer, from }: { item: PlanItem; lang: Locale; canTick: boolean; onToggle: (i: PlanItem) => void; onOpen: (i: PlanItem) => void; onTimer?: (i: PlanItem) => void; from?: "coach" | "moved" }) {
  const T = plannerText(lang);
  const path = startPath(item);
  return (
    <li className={cn("flex items-start gap-3 rounded-2xl p-3", item.done ? "bg-success-soft" : "bg-muted/60")} data-plan-item={item.kind} data-done={item.done}>
      <button
        type="button"
        onClick={() => onToggle(item)}
        disabled={!canTick || item.kind === "past"}
        aria-pressed={item.done}
        aria-label={`${item.done ? T.undo : T.markDone}: ${item.title}`}
        className={cn("grid size-11 shrink-0 place-items-center rounded-full border-2 transition disabled:cursor-default", item.done ? "border-success bg-success text-white" : "border-border bg-card enabled:hover:border-foreground disabled:opacity-50")}
      >
        {item.done && <Check className="size-5" />}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={() => onOpen(item)} disabled={item.kind === "past"} className="block min-h-11 w-full min-w-0 flex-1 text-left">
          <span className={cn("block break-words text-[0.95rem] font-semibold leading-snug", item.done && "text-muted-foreground")}>{item.title}</span>
          <span className="mt-0.5 block text-sm tabular-nums text-muted-foreground">{whenText(item, lang)}</span>
          {item.note && <span className="mt-0.5 block break-words text-sm text-muted-foreground">{item.note}</span>}
          {(from || (item.done && item.auto)) && (
            <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              {from === "coach" && <Sparkles className="size-3.5" />}
              {item.done && item.auto ? T.autoDone : from === "coach" ? T.coach : T.moved}
            </span>
          )}
        </button>
        {!item.done && canTick && (
          <div className="flex shrink-0 flex-wrap gap-2">
            {path && (
              <Link href={href(lang, path)} className="inline-flex min-h-11 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background sm:min-h-10">
                {T.start}
              </Link>
            )}
            {onTimer && (
              <button type="button" onClick={() => onTimer(item)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-soft hover:bg-muted sm:min-h-10">
                <Timer className="size-4" /> {T.timer}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
