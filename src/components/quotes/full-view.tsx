"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ChevronDown, ChevronUp, Loader2, Pause, Volume2, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { QuoteActions } from "./quote-card";
import { authorHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { quoteSignal } from "./signals";
import { SourceLine } from "./source-line";
import { useListen } from "./use-listen";

type Page = { items: QuoteView[]; more: boolean };
/** `next`: more of the list it was opened on; without it, a mix. */
export type FullStart = { items: QuoteView[]; at: number; next?: (have: QuoteView[]) => Promise<Page> };

const TONES = ["", "bg-white/[0.04]", "bg-accent/15"];

/**
 * One quote at a time on the whole screen: swipe, scroll or the arrow keys go to the next, and more are
 * fetched before the end is reached.
 */
export function FullView({ start, locale, labels: L, onClose }: { start: FullStart; locale: Locale; labels: QuoteLabels; onClose: () => void }) {
  const [items, setItems] = useState(start.items);
  const [at, setAt] = useState(start.at);
  const [more, setMore] = useState(true);
  const list = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [seed] = useState(() => Math.random().toString(36).slice(2, 10));
  const offset = useRef(0);

  const go = useCallback((i: number, smooth = true) => {
    const el = list.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "start", behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  }, []);
  useEffect(() => go(start.at, false), [go, start.at]);

  useEffect(() => {
    if (!more || busy.current || at < items.length - 3) return;
    busy.current = true;
    const mix = async (): Promise<Page> => {
      const r = await fetch(`/api/quotes?${new URLSearchParams({ locale, sort: "random", seed, offset: String(offset.current) })}`);
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as Page;
    };
    void (start.next ? start.next(items) : mix())
      .then((d) => {
        offset.current += d.items.length;
        busy.current = false;
        setItems((cur) => [...cur, ...d.items.filter((x) => !cur.some((c) => c.id === x.id))]);
        setMore(d.more);
      })
      .catch(() => {
        busy.current = false;
        setMore(false);
      });
  }, [at, items, more, locale, seed, start]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A menu open on top of this has the keys.
      if (document.querySelectorAll("[role=dialog]").length > 1) return;
      const step = ["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) ? -1 : 0;
      if (!step || (e.key === " " && (e.target as HTMLElement).closest("button,a"))) return;
      e.preventDefault();
      go(Math.max(0, Math.min(items.length - 1, at + step)));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [at, go, items.length]);

  const q = items[at] ?? items[0];
  // A quote stayed on is one that spoke to them.
  useEffect(() => {
    const from = performance.now();
    const look = window.setTimeout(() => quoteSignal("impression", q), 1000);
    return () => (window.clearTimeout(look), quoteSignal("dwell", q, Math.round(performance.now() - from)));
  }, [q]);
  const nav = "grid size-12 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-30";
  return (
    <Overlay open onClose={onClose} side="full" z={85} closeLabel={L.close} className="matte text-white md:left-0 md:top-0 md:h-dvh md:w-full md:translate-x-0 md:rounded-none" bodyClassName="relative overflow-hidden">
      <h2 className="sr-only">{L.full.title}</h2>
      <div
        ref={list}
        data-quote-full
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollTop / Math.max(1, el.clientHeight));
          if (i !== at) setAt(i);
        }}
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
      >
        {items.map((x, i) => (
          <section key={x.id} aria-hidden={i !== at} className={cn("flex h-full snap-start snap-always flex-col items-center justify-center px-6 pb-28 pt-20 sm:px-16", TONES[i % TONES.length])}>
            {/* Only the neighbours are drawn: a long session stays light. */}
            {Math.abs(i - at) < 3 && (
              <figure className="no-scrollbar max-h-full w-full max-w-3xl overflow-y-auto">
                <blockquote lang={x.locale} className={cn("whitespace-pre-line font-display", x.text.length > 260 ? "text-xl leading-[1.75] sm:text-3xl sm:leading-[1.65]" : x.text.length > 110 ? "text-2xl leading-[1.65] sm:text-4xl sm:leading-[1.55]" : "text-3xl leading-[1.5] sm:text-5xl sm:leading-[1.45]")}>
                  {x.text}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span aria-hidden className="h-px w-8 shrink-0 bg-white/50" />
                  <span>
                    <Link href={authorHref(locale, x)} tabIndex={i === at ? 0 : -1} className="font-semibold hover:underline">{x.author}</Link>
                    <SourceLine q={x} labels={L} dark />
                  </span>
                </figcaption>
              </figure>
            )}
          </section>
        ))}
        {more && (
          <div className="grid h-24 place-items-center">
            <Loader2 className="size-6 animate-spin text-white/60" />
          </div>
        )}
      </div>
      <button type="button" onClick={onClose} aria-label={L.close} className={cn(nav, "absolute right-3 top-3 sm:right-5 sm:top-5")}>
        <X className="size-5" />
      </button>
      <div className="absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col gap-2 lg:flex">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label={L.full.prev} className={nav}>
          <ChevronUp className="size-5" />
        </button>
        <button type="button" onClick={() => go(at + 1)} disabled={at >= items.length - 1} aria-label={L.full.next} className={nav}>
          <ChevronDown className="size-5" />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center px-6 pb-4 sm:pb-6">
        <div className="flex w-full max-w-3xl items-center gap-1 border-t border-white/10 pt-3">
          <div className="min-w-0 flex-1">
            <QuoteActions q={q} locale={locale} labels={L} tone="dark" full />
          </div>
          <ListenButton key={q.id} q={q} labels={L} />
        </div>
      </div>
    </Overlay>
  );
}

function ListenButton({ q, labels: L }: { q: QuoteView; labels: QuoteLabels }) {
  const { can, speaking, speak, stop } = useListen(q.locale);
  if (!can) return null;
  return (
    <button type="button" onClick={() => (speaking ? stop() : speak(`${q.text} ${q.author}`))} aria-label={speaking ? L.stop : L.listen} title={speaking ? L.stop : L.listen} className="grid size-10 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white">
      {speaking ? <Pause className="size-5" /> : <Volume2 className="size-5" />}
    </button>
  );
}
