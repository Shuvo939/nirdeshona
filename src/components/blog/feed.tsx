"use client";

import { Flame, Loader2, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { FeedCard, type FeedCardLabels, type FeedPost } from "./feed-card";

export type FeedLabels = FeedCardLabels & { latest: string; popular: string; all: string; loadMore: string; loading: string; empty: string; error: string };
type Sort = "latest" | "popular";

/**
 * The blog feed: Latest / Popular tabs, topic chips and endless scrolling ("More posts" as a
 * fallback). The first page comes from the server; later pages from /api/blog/feed.
 */
export function BlogFeed({
  locale,
  initial,
  initialMore,
  topics,
  labels,
  top,
}: {
  locale: Locale;
  initial: FeedPost[];
  initialMore: boolean;
  topics: { slug: string; name: string }[];
  labels: FeedLabels;
  top?: React.ReactNode;
}) {
  const [sort, setSort] = useState<Sort>("latest");
  const [cat, setCat] = useState<string | null>(null);
  const [items, setItems] = useState(initial);
  const [more, setMore] = useState(initialMore);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const req = useRef(0);
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (opts: { sort: Sort; cat: string | null; offset: number; replace: boolean }) => {
      const id = ++req.current;
      setBusy(true);
      setFailed(false);
      try {
        const qs = new URLSearchParams({ locale, sort: opts.sort, offset: String(opts.offset) });
        if (opts.cat) qs.set("cat", opts.cat);
        const res = await fetch(`/api/blog/feed?${qs}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { items: FeedPost[]; more: boolean };
        if (id !== req.current) return; // a newer tab/topic click won
        setItems((old) => (opts.replace ? data.items : [...old, ...data.items.filter((x) => !old.some((o) => o.id === x.id))]));
        setMore(data.more);
      } catch {
        if (id === req.current) setFailed(true);
      } finally {
        if (id === req.current) setBusy(false);
      }
    },
    [locale],
  );

  const choose = (next: { sort?: Sort; cat?: string | null }) => {
    const s = next.sort ?? sort;
    const c = next.cat === undefined ? cat : next.cat;
    if (s === sort && c === cat) return;
    setSort(s);
    setCat(c);
    void load({ sort: s, cat: c, offset: 0, replace: true });
  };

  // Endless scroll: fetch the next page as the end of the list comes into view.
  useEffect(() => {
    const el = end.current;
    if (!el || !more || busy || failed) return;
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && void load({ sort, cat, offset: items.length, replace: false }), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, busy, failed, sort, cat, items.length, load]);

  const tab = (s: Sort, Icon: typeof Flame, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={sort === s}
      onClick={() => choose({ sort: s })}
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition", sort === s ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
    >
      <Icon className="size-4" /> {label}
    </button>
  );
  const chip = (slug: string | null, name: string) => (
    <button
      key={slug ?? "all"}
      type="button"
      aria-pressed={cat === slug}
      onClick={() => choose({ cat: slug })}
      className={cn(
        "inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium transition",
        cat === slug ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-foreground/80 hover:bg-muted",
      )}
    >
      {name}
    </button>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {top}
      <div className="flex flex-col gap-3">
        <div role="tablist" className="inline-flex w-fit gap-1 rounded-full bg-foreground/[0.05] p-1">
          {tab("latest", Sparkles, labels.latest)}
          {tab("popular", Flame, labels.popular)}
        </div>
        {topics.length > 0 && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {chip(null, labels.all)}
            {topics.map((t) => chip(t.slug, t.name))}
          </div>
        )}
      </div>

      <div className={cn("flex flex-col gap-4 transition-opacity", busy && items.length > 0 && "opacity-60")} aria-busy={busy}>
        {items.map((p) => (
          <FeedCard key={p.id} p={p} locale={locale} labels={labels} />
        ))}
        {!busy && items.length === 0 && !failed && <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{labels.empty}</p>}
      </div>

      <div ref={end} className="flex justify-center py-2">
        {failed ? (
          <button type="button" onClick={() => void load({ sort, cat, offset: items.length, replace: false })} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
            {labels.error}
          </button>
        ) : busy ? (
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> {labels.loading}
          </span>
        ) : more ? (
          <button type="button" onClick={() => void load({ sort, cat, offset: items.length, replace: false })} className="rounded-full border border-border bg-card px-5 py-2 text-sm font-semibold shadow-soft hover:bg-muted">
            {labels.loadMore}
          </button>
        ) : null}
      </div>
    </div>
  );
}
