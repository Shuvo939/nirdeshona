"use client";

import { Dices, Loader2, Quote, Sun } from "@/components/icons";
import { useEffect, useState, useSyncExternalStore } from "react";

import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { dhakaToday, pickDay } from "@/lib/quotes/days";
import { href } from "@/lib/utils";

import { QuoteActions } from "./quote-card";
import { authorHref, quoteHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { useQuoteState } from "./quote-state";
import { SourceLine } from "./source-line";

const none = () => () => {};

/** Today's quote out of a cached page's days: the page's own guess first, the reader's date once it runs. */
function useToday(days: { day: string; quote: QuoteView }[]): QuoteView {
  const day = useSyncExternalStore(none, () => dhakaToday(), () => "");
  // Without a date (the server's first paint) it is the second day: today when the page was made.
  return (day ? pickDay(days, day)! : (days[1] ?? days[0])).quote;
}

/** Today's quote, small: the right column, or between two lists. `not`: nothing when that quote is today's. */
export function DailyCard({ locale, days, title, not }: { locale: Locale; days: { day: string; quote: QuoteView }[]; title: string; not?: string }) {
  const q = useToday(days);
  if (q.id === not) return null;
  return (
    <section className="hero-pattern rounded-2xl p-5 text-white shadow-soft">
      <Link href={href(locale, "/quotes/daily")} className="text-sm font-semibold text-white/70 hover:text-white">
        {title}
      </Link>
      <Link href={quoteHref(locale, q)} className="mt-2 block">
        <span lang={q.locale} className="line-clamp-6 font-display text-lg leading-relaxed">
          “{q.text}”
        </span>
        <span className="mt-2 block text-sm text-white/75">{q.author}</span>
      </Link>
    </section>
  );
}

/** The big quote at the top of the section: today's quote, with "another" for a random one. */
export function DailyQuote({ locale, days, labels }: { locale: Locale; days: { day: string; quote: QuoteView }[]; labels: QuoteLabels }) {
  const today = useToday(days);
  const [other, setQ] = useState<QuoteView | null>(null);
  const daily = !other;
  const q = other ?? today;
  const [busy, setBusy] = useState(false);
  const { track } = useQuoteState();
  useEffect(() => track([q.id]), [q.id, track]);

  async function another() {
    setBusy(true);
    try {
      const seed = Math.random().toString(36).slice(2, 10);
      const r = await fetch(`/api/quotes?locale=${locale}&sort=random&seed=${seed}`);
      const d = (await r.json()) as { items: QuoteView[] };
      const next = d.items.find((x) => x.id !== q.id);
      if (next) {
        setQ(next);
      }
    } catch {
      /* keep the current one */
    } finally {
      setBusy(false);
    }
  }

  const long = q.text.length > 220;
  return (
    <section className="hero-pattern relative overflow-hidden rounded-3xl p-5 text-white shadow-soft sm:p-10">
      <Quote className="pointer-events-none absolute -right-4 -top-6 size-44 text-white/[0.05] sm:size-60" aria-hidden />
      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/85">
          <Sun className="size-4 text-accent" aria-hidden /> {daily ? <Link href={href(locale, "/quotes/daily")} className="hover:underline">{labels.daily}</Link> : labels.sorts.random}
        </span>
        <button type="button" onClick={another} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Dices className="size-4" />} {labels.shuffle}
        </button>
      </div>
      <Link href={quoteHref(locale, q)} className="relative mt-6 block">
        <blockquote lang={q.locale} className={long ? "whitespace-pre-line font-display text-xl leading-[1.7] sm:text-2xl sm:leading-[1.7]" : "whitespace-pre-line font-display text-2xl leading-[1.6] sm:text-[2.1rem] sm:leading-[1.55]"}>
          “{q.text}”
        </blockquote>
      </Link>
      <div className="relative mt-5 flex items-center gap-3">
        <span className="mt-3 h-px w-8 self-start bg-accent" aria-hidden />
        <span>
          <Link href={authorHref(locale, q)} className="font-semibold hover:underline">
            {q.author}
          </Link>
          <SourceLine q={q} labels={labels} dark />
        </span>
      </div>
      <div className="relative mt-6 border-t border-white/10 pt-3">
        <QuoteActions q={q} locale={locale} labels={labels} tone="dark" wide />
      </div>
    </section>
  );
}
