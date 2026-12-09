"use client";

import { useSyncExternalStore } from "react";

import { formatDate, type Locale } from "@/lib/i18n/config";
import { feedTime } from "@/lib/i18n/relative";

// One shared clock, ticking every minute while any time label is on screen.
let now = Date.now();
const subs = new Set<() => void>();
let timer: number | undefined;
function subscribe(fn: () => void) {
  subs.add(fn);
  if (timer === undefined)
    timer = window.setInterval(() => {
      now = Date.now();
      subs.forEach((f) => f());
    }, 60_000);
  now = Date.now();
  return () => {
    subs.delete(fn);
    if (!subs.size) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

/**
 * "5m", "3h", "2d", "8 December" — like social feeds. Cached server HTML can't know the reader's
 * clock, so it carries the plain date and the browser switches to the relative form.
 */
export function FeedTime({ date, locale }: { date: string; locale: Locale }) {
  const t = useSyncExternalStore(subscribe, () => now, () => null);
  return (
    <time dateTime={date} title={formatDate(date, locale, true)}>
      {t === null ? formatDate(date, locale) : feedTime(date, locale, t)}
    </time>
  );
}
