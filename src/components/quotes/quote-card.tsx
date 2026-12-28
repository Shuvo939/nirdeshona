"use client";

import { ArrowUpRight, Bookmark, Check, Copy, Download, Heart, Loader2, Quote, Share2 } from "@/components/icons";
import { useEffect, useState } from "react";

import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { categoryName, quoteHref, quotesHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { downloadBlob, quoteImage } from "./quote-image";
import { useQuoteState } from "./quote-state";

type Tone = "light" | "dark";

/** Like, save, copy, share, image and open: the same row under every quote. */
export function QuoteActions({ q, locale, labels, tone = "light", open = true, wide }: { q: QuoteView; locale: Locale; labels: QuoteLabels; tone?: Tone; open?: boolean; wide?: boolean }) {
  const { liked, saved, likes, toggle } = useQuoteState();
  const [copied, setCopied] = useState(false);
  const [making, setMaking] = useState(false);
  const isLiked = liked.has(q.id);
  const isSaved = saved.has(q.id);
  const count = likes[q.id] ?? q.likes;
  const btn = cn(
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition",
    tone === "dark" ? "text-white/75 hover:bg-white/10 hover:text-white" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
  );
  const url = () => new URL(quoteHref(locale, q), window.location.origin).toString();
  const plain = `“${q.text}” — ${q.author}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text: plain, url: url() });
      } catch {
        /* closed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url());
      toast(labels.linkCopied);
    } catch {
      /* clipboard blocked */
    }
  }
  async function image() {
    setMaking(true);
    try {
      const dark = document.documentElement.classList.contains("dark");
      const blob = await quoteImage(q, { name: locale === "en" ? "Nirdeshona" : "নির্দেশনা", url: "nirdeshona.com" }, dark);
      if (blob) downloadBlob(blob, `nirdeshona-quote-${q.id.slice(0, 8)}.png`);
    } finally {
      setMaking(false);
    }
  }

  return (
    <div className={cn("flex items-center gap-0.5", wide ? "flex-wrap" : "-ml-2.5")}>
      <button type="button" onClick={() => toggle(q.id, "like", q.likes)} aria-pressed={isLiked} aria-label={labels.like} title={labels.like} className={cn(btn, isLiked && "text-rose-500 hover:text-rose-500")}>
        <Heart className={cn("size-[22px]", isLiked && "fill-current")} />
        {count > 0 && <span className="tabular-nums">{formatNumber(count, locale)}</span>}
        {wide && count === 0 && <span>{labels.like}</span>}
      </button>
      <button type="button" onClick={() => toggle(q.id, "save", q.likes)} aria-pressed={isSaved} aria-label={isSaved ? labels.saved : labels.save} title={isSaved ? labels.saved : labels.save} className={cn(btn, isSaved && (tone === "dark" ? "text-white" : "text-foreground"))}>
        <Bookmark className={cn("size-[18px]", isSaved && "fill-current")} />
        {wide && <span>{isSaved ? labels.saved : labels.save}</span>}
      </button>
      <button type="button" onClick={copy} aria-label={copied ? labels.copied : labels.copy} title={copied ? labels.copied : labels.copy} className={btn}>
        {copied ? <Check className="size-[18px]" /> : <Copy className="size-[18px]" />}
        {wide && <span>{copied ? labels.copied : labels.copy}</span>}
      </button>
      <button type="button" onClick={share} aria-label={labels.share} title={labels.share} className={btn}>
        <Share2 className="size-[18px]" />
        {wide && <span>{labels.share}</span>}
      </button>
      <button type="button" onClick={image} disabled={making} aria-label={making ? labels.making : labels.image} title={labels.image} className={btn}>
        {making ? <Loader2 className="size-[18px] animate-spin" /> : <Download className="size-[18px]" />}
        {wide && <span>{labels.image}</span>}
      </button>
      {open && (
        <Link href={quoteHref(locale, q)} aria-label={labels.open} title={labels.open} className={cn(btn, "ml-auto")}>
          <ArrowUpRight className="size-[18px]" />
        </Link>
      )}
    </div>
  );
}

/**
 * One quote in a list or slider. Every seventh card is set dark for rhythm. The author opens the
 * author's quotes (in place when the page passes onAuthor).
 */
export function QuoteCard({
  q,
  locale,
  labels,
  dark,
  onAuthor,
  onTopic,
  className,
  clamp,
}: {
  q: QuoteView;
  locale: Locale;
  labels: QuoteLabels;
  dark?: boolean;
  onAuthor?: (author: string) => void;
  onTopic?: (slug: string) => void;
  className?: string;
  /** Sliders: same height cards, long quotes cut after a few lines. */
  clamp?: boolean;
}) {
  const { track } = useQuoteState();
  useEffect(() => track([q.id]), [q.id, track]);
  const cat = categoryName(q, locale);
  const tone: Tone = dark ? "dark" : "light";
  const meta = dark ? "text-white/60" : "text-muted-foreground";

  return (
    <figure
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
        <blockquote lang={q.locale} className={cn("font-display text-[1.15rem] leading-[1.75] sm:text-[1.35rem] sm:leading-[1.75]", clamp && "line-clamp-5")}>
          {q.text}
        </blockquote>
      </Link>
      <figcaption className="mt-4 flex items-center gap-2 text-sm">
        <span className={cn("h-px w-5 shrink-0", dark ? "bg-white/40" : "bg-foreground/30")} aria-hidden />
        <span className="min-w-0">
          {onAuthor ? (
            <button type="button" onClick={() => onAuthor(q.author)} className="font-semibold hover:underline">
              {q.author}
            </button>
          ) : (
            <Link href={quotesHref(locale, { author: q.author })} className="font-semibold hover:underline">
              {q.author}
            </Link>
          )}
          {q.source && <span className={cn("block truncate text-xs", meta)}>{q.source}</span>}
        </span>
      </figcaption>
      <div className={cn("mt-3 border-t pt-1.5", dark ? "border-white/10" : "border-border")}>
        <QuoteActions q={q} locale={locale} labels={labels} tone={tone} />
      </div>
    </figure>
  );
}
