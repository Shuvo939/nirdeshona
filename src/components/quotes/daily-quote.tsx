"use client";

import { Dices, Loader2, Quote, Sun } from "@/components/icons";
import { useEffect, useState } from "react";

import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";

import { QuoteActions } from "./quote-card";
import { quoteHref, quotesHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { useQuoteState } from "./quote-state";

/** The big quote at the top of the section: today's quote, with "another" for a random one. */
export function DailyQuote({ locale, initial, labels }: { locale: Locale; initial: QuoteView; labels: QuoteLabels }) {
  const [q, setQ] = useState(initial);
  const [daily, setDaily] = useState(true);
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
        setDaily(false);
      }
    } catch {
      /* keep the current one */
    } finally {
      setBusy(false);
    }
  }

  const long = q.text.length > 220;
  return (
    <section className="hero-pattern relative overflow-hidden rounded-3xl p-6 text-white shadow-soft sm:p-10">
      <Quote className="pointer-events-none absolute -right-4 -top-6 size-44 text-white/[0.05] sm:size-60" aria-hidden />
      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/85">
          <Sun className="size-4 text-accent" aria-hidden /> {daily ? labels.daily : labels.sorts.random}
        </span>
        <button type="button" onClick={another} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Dices className="size-4" />} {labels.shuffle}
        </button>
      </div>
      <Link href={quoteHref(locale, q)} className="relative mt-6 block">
        <blockquote lang={q.locale} className={long ? "font-display text-xl leading-[1.7] sm:text-2xl sm:leading-[1.7]" : "font-display text-2xl leading-[1.6] sm:text-[2.1rem] sm:leading-[1.55]"}>
          “{q.text}”
        </blockquote>
      </Link>
      <div className="relative mt-5 flex items-center gap-3">
        <span className="h-px w-8 bg-accent" aria-hidden />
        <span>
          <Link href={quotesHref(locale, { author: q.author })} className="font-semibold hover:underline">
            {q.author}
          </Link>
          {q.source && <span className="block text-sm text-white/60">{q.source}</span>}
        </span>
      </div>
      <div className="relative mt-6 border-t border-white/10 pt-3">
        <QuoteActions q={q} locale={locale} labels={labels} tone="dark" open={false} wide />
      </div>
    </section>
  );
}
