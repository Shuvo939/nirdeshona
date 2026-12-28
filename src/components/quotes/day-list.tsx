"use client";

import { useSyncExternalStore } from "react";

import { formatDate, type Locale } from "@/lib/i18n/config";
import { dhakaToday } from "@/lib/quotes/days";

import { QuoteCard } from "./quote-card";
import type { QuoteLabels, QuoteView } from "./quote-item";

const none = () => () => {};

/** Day by day, today first. Coming days wait until their date. */
export function DayList({ locale, days, labels: L }: { locale: Locale; days: { day: string; quote: QuoteView }[]; labels: QuoteLabels }) {
  const today = useSyncExternalStore(none, () => dhakaToday(), () => days[2]?.day ?? days[0]?.day ?? "");
  const shown = days.filter((d) => d.day <= today);
  if (!shown.length) return <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-soft">{L.empty}</p>;
  return (
    <ol className="flex flex-col gap-4" data-day-list>
      {shown.map((d) => (
        <li key={d.day}>
          <h2 className="mb-1.5 px-1 text-sm font-semibold text-muted-foreground max-sm:px-4">{d.day === today ? L.day.today : formatDate(new Date(`${d.day}T06:00:00Z`), locale)}</h2>
          <QuoteCard q={d.quote} locale={locale} labels={L} dark={d.day === today} />
        </li>
      ))}
    </ol>
  );
}
