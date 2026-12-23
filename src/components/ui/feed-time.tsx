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

// The page may come from a cache, so the server's label can be old. Hydration reads this
// "server" value (-1) in the browser too, and React then re-renders at once with the reader's
// clock — a label is never left stale until the next minute's tick.
const SERVER = -1;
const serverNow = () => SERVER;
// The server (and the hydration pass) label with the current time.
const clockNow = () => Date.now();

/** "5m", "3h", "2d", "8 December" — like social feeds; refreshed every minute in the browser. */
export function FeedTime({ date, locale }: { date: string; locale: Locale }) {
  const t = useSyncExternalStore(subscribe, () => now, serverNow);
  return (
    // A cached page may be a minute or two old: the label is corrected right after hydration.
    <time dateTime={date} title={formatDate(date, locale, true)} suppressHydrationWarning>
      {feedTime(date, locale, t === SERVER ? clockNow() : t)}
    </time>
  );
}
