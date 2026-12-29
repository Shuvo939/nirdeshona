"use client";

import { Bookmark, ImagePlus, Quote, Share2 } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { authorHref, categoryName, quoteHref, quotesHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { QuoteMenu, QuoteStudio } from "./quote-menu";
import { QuoteReact } from "./quote-react";
import { useQuoteState } from "./quote-state";
import { quoteLess, quoteSignal, watchQuote } from "./signals";
import { SourceLine } from "./source-line";

type Tone = "light" | "dark";

/** React, save, share and the rest: the same row under every quote. */
export function QuoteActions({ q, locale, labels, tone = "light", wide, full }: { q: QuoteView; locale: Locale; labels: QuoteLabels; tone?: Tone; wide?: boolean; full?: boolean }) {
  const { saved, save } = useQuoteState();
  const isSaved = saved.has(q.id);
  const [studio, setStudio] = useState(false);
  const btn = cn(
    "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition",
    tone === "dark" ? "text-white/75 hover:bg-white/10 hover:text-white" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
  );
  async function share() {
    quoteSignal("share", q);
    const url = new URL(quoteHref(locale, q), window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ text: `“${q.text}” — ${q.author}`, url });
      } catch {
        /* closed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast(labels.linkCopied);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <div className="-ml-2.5 flex items-center gap-0.5">
      <QuoteReact q={q} locale={locale} className={btn} word={wide} />
      <button type="button" onClick={() => {
        if (!isSaved) quoteSignal("save", q);
        save(q.id);
      }} aria-pressed={isSaved} aria-label={isSaved ? labels.saved : labels.save} title={isSaved ? labels.saved : labels.save} className={cn(btn, isSaved && (tone === "dark" ? "text-white" : "text-foreground"))}>
        <Bookmark className={cn("size-5", isSaved && "fill-current")} />
        {wide && <span className="max-sm:sr-only">{isSaved ? labels.saved : labels.save}</span>}
      </button>
      <button type="button" onClick={() => setStudio(true)} aria-haspopup="dialog" aria-label={labels.picture.title} title={labels.picture.title} className={btn}>
        <ImagePlus className="size-5" />
        {wide && <span className="max-sm:sr-only">{labels.picture.title}</span>}
      </button>
      <button type="button" onClick={() => void share()} aria-label={labels.share} title={labels.share} className={btn}>
        <Share2 className="size-5" />
        {wide && <span className="max-sm:sr-only">{labels.share}</span>}
      </button>
      <QuoteMenu q={q} locale={locale} labels={labels} className={cn(btn, "ml-auto")} full={full} />
      {studio && <QuoteStudio q={q} locale={locale} labels={labels} onClose={() => setStudio(false)} />}
    </div>
  );
}

/**
 * One quote in a list or slider. Every seventh card is set dark for rhythm. The author opens their page.
 */
export function QuoteCard({
  q,
  locale,
  labels,
  dark,
  onTopic,
  className,
  clamp,
}: {
  q: QuoteView;
  locale: Locale;
  labels: QuoteLabels;
  dark?: boolean;
  onTopic?: (slug: string) => void;
  className?: string;
  /** Sliders: same height cards, long quotes cut after a few lines. */
  clamp?: boolean;
}) {
  const { track, fewer, setFewer } = useQuoteState();
  const card = useRef<HTMLElement>(null);
  const gone = fewer.has(q.id);
  useEffect(() => track([q.id]), [q.id, track]);
  useEffect(() => watchQuote(card.current, q), [q, gone]);
  const cat = categoryName(q, locale);
  const tone: Tone = dark ? "dark" : "light";

  if (gone)
    return (
      <div role="status" className={cn("flex items-center justify-between gap-3 rounded-3xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground", className)}>
        {labels.lessDone}
        <button type="button" onClick={() => (quoteLess(q, false), setFewer(q.id, false))} className="shrink-0 rounded-full border border-border px-3.5 py-1.5 font-semibold text-foreground hover:bg-muted">
          {labels.undo}
        </button>
      </div>
    );
  return (
    <figure
      ref={card}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-3xl p-5 pb-3 sm:p-6 sm:pb-3",
        dark ? "hero-pattern text-white shadow-soft" : "border border-border bg-card shadow-soft",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <Quote className={cn("size-7 shrink-0", dark ? "text-accent" : "text-accent/70")} aria-hidden />
        {cat && q.categorySlug && (
          onTopic ? (
            <button type="button" onClick={() => onTopic(q.categorySlug!)} className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium transition", dark ? "bg-white/10 text-white/80 hover:bg-white/15" : "bg-foreground/[0.05] text-muted-foreground hover:text-foreground")}>
              {cat}
            </button>
          ) : (
            <Link href={quotesHref(locale, { cat: q.categorySlug })} className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium transition", dark ? "bg-white/10 text-white/80 hover:bg-white/15" : "bg-foreground/[0.05] text-muted-foreground hover:text-foreground")}>
              {cat}
            </Link>
          )
        )}
      </div>
      <Link href={quoteHref(locale, q)} className="mt-3 block flex-1">
        <blockquote lang={q.locale} className={cn("whitespace-pre-line font-display text-[1.15rem] leading-[1.75] sm:text-[1.35rem] sm:leading-[1.75]", clamp && "line-clamp-5")}>
          {q.text}
        </blockquote>
      </Link>
      <figcaption className="mt-4 flex items-center gap-2 text-sm">
        <span className={cn("mt-2.5 h-px w-5 shrink-0 self-start", dark ? "bg-white/40" : "bg-foreground/30")} aria-hidden />
        <span className="min-w-0">
          <Link href={authorHref(locale, q)} className="font-semibold hover:underline">
            {q.author}
          </Link>
          <SourceLine q={q} labels={labels} dark={dark} />
        </span>
      </figcaption>
      <div className={cn("mt-3 border-t pt-1.5", dark ? "border-white/10" : "border-border")}>
        <QuoteActions q={q} locale={locale} labels={labels} tone={tone} />
      </div>
    </figure>
  );
}
