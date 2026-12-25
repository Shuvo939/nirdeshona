"use client";

import { CalendarDays, Clock, ClipboardCheck, Percent } from "@/components/icons";
import { useState } from "react";

import Link from "@/components/ui/link";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

type Day = { date: string; exams: number; minutes: number; avgPct: number | null };
type T = {
  activityTitle: string; activitySummary: string; activityHint: string; activityLess: string; activityMore: string;
  activityNone: string; activityExams: string; activityMinutes: string; activityAvg: string; activityToday: string; activityResults: string;
  weekdaysShort: readonly string[];
};

const shade = (n: number) => (n === 0 ? "bg-muted" : n === 1 ? "bg-primary/35" : n === 2 ? "bg-primary/65" : "bg-primary");
/** Saturday-first column (Bangladesh week) for a yyyy-mm-dd date. */
const col = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 1) % 7;
const short = (date: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** The last 30 days as a week calendar: shade = exams that day; tap a day for its numbers. */
export function ActivityCalendar({ days, locale, t }: { days: Day[]; locale: Locale; t: T }) {
  const today = days[days.length - 1]?.date;
  const [picked, setPicked] = useState(today);
  if (!days.length) return null;
  const n = (v: number) => formatNumber(v, locale);
  const active = days.filter((d) => d.exams > 0);
  const lead = col(days[0].date);
  const sel = days.find((d) => d.date === picked) ?? days[days.length - 1];

  return (
    <section aria-labelledby="activity-title" className="mt-5 max-w-md">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 id="activity-title" className="text-sm font-semibold">
          {t.activityTitle}
        </h3>
        <p className="text-xs text-muted-foreground">
          {short(days[0].date, locale)} – {short(today, locale)}
        </p>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {t.activitySummary.replace("{days}", n(active.length)).replace("{exams}", n(active.reduce((s, d) => s + d.exams, 0)))}
      </p>

      <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
        {t.weekdaysShort.map((w) => (
          <span key={w} className="text-[10px] font-medium text-muted-foreground">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`pad-${i}`} aria-hidden />
        ))}
        {days.map((d) => {
          const isToday = d.date === today;
          const label = `${formatDate(`${d.date}T06:00:00Z`, locale)}: ${d.exams ? t.activityExams.replace("{n}", n(d.exams)) : t.activityNone}`;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => setPicked(d.date)}
              aria-label={label}
              aria-pressed={sel.date === d.date}
              title={label}
              className={cn(
                "relative grid aspect-square place-items-center rounded-lg text-[11px] font-medium tabular-nums transition",
                shade(d.exams),
                d.exams >= 2 ? "text-primary-foreground" : "text-foreground/70",
                sel.date === d.date && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                isToday && sel.date !== d.date && "ring-1 ring-foreground/40",
              )}
            >
              {n(Number(d.date.slice(8)))}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span>{t.activityHint}</span>
        <span className="flex shrink-0 items-center gap-1">
          {t.activityLess}
          {[0, 1, 2, 3].map((v) => (
            <span key={v} className={cn("size-2.5 rounded-[3px]", shade(v))} />
          ))}
          {t.activityMore}
        </span>
      </div>

      <div aria-live="polite" className="mt-3 rounded-2xl bg-muted/60 p-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <CalendarDays className="size-4 text-muted-foreground" />
          {formatDate(`${sel.date}T06:00:00Z`, locale)}
          {sel.date === today && <span className="rounded-full bg-foreground px-2 py-0.5 text-[10px] text-background">{t.activityToday}</span>}
        </p>
        {sel.exams === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{t.activityNone}</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <li className="flex items-center gap-1.5">
              <ClipboardCheck className="size-4 text-muted-foreground" />
              {t.activityExams.replace("{n}", n(sel.exams))}
            </li>
            <li className="flex items-center gap-1.5">
              <Clock className="size-4 text-muted-foreground" />
              {t.activityMinutes.replace("{n}", n(sel.minutes))}
            </li>
            {sel.avgPct !== null && (
              <li className="flex items-center gap-1.5">
                <Percent className="size-4 text-muted-foreground" />
                {t.activityAvg.replace("{n}", n(sel.avgPct))}
              </li>
            )}
          </ul>
        )}
        <Link href={href(locale, "/dashboard/results")} className="mt-2 inline-block text-xs font-medium text-primary">
          {t.activityResults} →
        </Link>
      </div>
    </section>
  );
}
