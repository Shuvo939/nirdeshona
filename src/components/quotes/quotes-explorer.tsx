"use client";

import { Dices, Flame, Loader2, Search, Sparkles, X } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";

import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { QuoteCard } from "./quote-card";
import type { QuoteLabels, QuoteView } from "./quote-item";
import { VoiceButton } from "@/components/ui/voice-button";

type Sort = "latest" | "popular" | "random";
type Filters = { sort: Sort; cat: string | null; author: string | null; q: string };

const SORTS: { key: Sort; Icon: typeof Sparkles }[] = [
  { key: "latest", Icon: Sparkles },
  { key: "popular", Icon: Flame },
  { key: "random", Icon: Dices },
];

const newSeed = () => Math.random().toString(36).slice(2, 10);

/**
 * The quotes list with search, topic, author and order. The server renders the first batch
 * (latest, page topic); everything after that loads from /api/quotes and the address bar follows.
 */
export function QuotesExplorer({
  locale,
  initial,
  initialMore,
  initialCat,
  topics,
  authors,
  labels,
}: {
  locale: Locale;
  initial: QuoteView[];
  initialMore: boolean;
  initialCat: string | null;
  topics: { slug: string; name: string; n: number }[];
  authors: { author: string; n: number }[];
  labels: QuoteLabels;
}) {
  const [f, setF] = useState<Filters>({ sort: "latest", cat: initialCat, author: null, q: "" });
  const fRef = useRef(f);
  const [typed, setTyped] = useState("");
  const [items, setItems] = useState(initial);
  const [more, setMore] = useState(initialMore);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const seed = useRef(newSeed());
  const req = useRef(0);
  const sentinel = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (next: Filters, offset: number) => {
      const id = ++req.current;
      setBusy(true);
      setFailed(false);
      const p = new URLSearchParams({ locale, sort: next.sort, offset: String(offset) });
      if (next.cat) p.set("cat", next.cat);
      if (next.author) p.set("author", next.author);
      if (next.q) p.set("q", next.q);
      if (next.sort === "random") p.set("seed", seed.current);
      try {
        const r = await fetch(`/api/quotes?${p}`);
        if (!r.ok) throw new Error(String(r.status));
        const d = (await r.json()) as { items: QuoteView[]; more: boolean };
        if (id !== req.current) return;
        setItems((cur) => (offset === 0 ? d.items : [...cur, ...d.items.filter((x) => !cur.some((c) => c.id === x.id))]));
        setMore(d.more);
      } catch {
        if (id === req.current) setFailed(true);
      } finally {
        if (id === req.current) setBusy(false);
      }
    },
    [locale],
  );

  const apply = useCallback(
    (patch: Partial<Filters>, opts: { scroll?: boolean } = {}) => {
      const next = { ...fRef.current, ...patch };
      fRef.current = next;
      setF(next);
      if (patch.sort === "random") seed.current = newSeed();
      // Keep the address shareable: /quotes/<topic>?author=…&q=…&sort=…
      const u = new URL(window.location.href);
      u.pathname = `/${locale}/quotes${next.cat ? `/${next.cat}` : ""}`;
      u.search = "";
      if (next.author) u.searchParams.set("author", next.author);
      if (next.q) u.searchParams.set("q", next.q);
      if (next.sort !== "latest") u.searchParams.set("sort", next.sort);
      window.history.replaceState(window.history.state, "", u);
      void load(next, 0);
      if (opts.scroll && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [load, locale],
  );

  // Filters in the address (a shared link, or "more from this author" on a quote page).
  useEffect(() => {
    const s = new URLSearchParams(window.location.search);
    const author = s.get("author")?.slice(0, 120) || null;
    const q = s.get("q")?.slice(0, 80) || "";
    const sort = (["latest", "popular", "random"] as const).find((x) => x === s.get("sort")) ?? "latest";
    if (author || q || sort !== "latest") {
      queueMicrotask(() => {
        setTyped(q);
        apply({ author, q, sort });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Search as you type, after a short pause.
  useEffect(() => {
    const v = typed.trim();
    if (v === f.q) return;
    const t = window.setTimeout(() => apply({ q: v }), 300);
    return () => window.clearTimeout(t);
  }, [typed, f.q, apply]);

  // Endless list: load the next batch as the end comes into view.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more || failed) return;
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && !busy && void load(f, items.length), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, failed, busy, f, items.length, load]);

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium transition",
      active ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-foreground/80 hover:bg-foreground/[0.04]",
    );
  const filtered = !!(f.cat || f.author || f.q);
  const topicName = topics.find((t) => t.slug === f.cat)?.name;

  return (
    <div ref={top} className="grid scroll-mt-24 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16.5rem]">
      <div className="min-w-0">
        {/* Search */}
        <label className="relative block">
          <span className="sr-only">{labels.search}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={labels.search}
            maxLength={80}
            className="h-12 w-full rounded-full border border-border bg-card pl-11 pr-20 text-[15px] shadow-soft outline-none transition placeholder:text-muted-foreground focus:border-transparent focus:ring-2 focus:ring-foreground/20 [&::-webkit-search-cancel-button]:hidden"
          />
          <VoiceButton onText={setTyped} className={cn("absolute top-1/2 -translate-y-1/2", typed ? "right-10" : "right-2")} />
          {typed && (
            <button type="button" onClick={() => setTyped("")} aria-label={labels.clear} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
              <X className="size-4" />
            </button>
          )}
        </label>

        {/* Order */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" className="inline-flex gap-1 rounded-full bg-foreground/[0.05] p-1">
            {SORTS.map(({ key, Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={f.sort === key}
                onClick={() => (key === "random" || f.sort !== key ? apply({ sort: key }) : undefined)}
                className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", f.sort === key ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
              >
                <Icon className="size-4" /> {labels.sorts[key]}
              </button>
            ))}
          </div>
        </div>

        {/* Topics (all sizes) and authors (phones; the sidebar has them on large screens) */}
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" onClick={() => apply({ cat: null }, { scroll: true })} className={chip(!f.cat)}>
            {labels.all}
          </button>
          {topics.map((t) => (
            <button key={t.slug} type="button" onClick={() => apply({ cat: f.cat === t.slug ? null : t.slug }, { scroll: true })} className={chip(f.cat === t.slug)}>
              {t.name}
            </button>
          ))}
        </div>
        {authors.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
            {authors.map((a) => (
              <button key={a.author} type="button" onClick={() => apply({ author: f.author === a.author ? null : a.author }, { scroll: true })} className={cn(chip(f.author === a.author), "h-8 text-[13px]")}>
                {a.author}
              </button>
            ))}
          </div>
        )}

        {filtered && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">{labels.filteredBy}</span>
            {topicName && <Pill onClear={() => apply({ cat: null })} label={topicName} clear={labels.clear} />}
            {f.author && <Pill onClear={() => apply({ author: null })} label={f.author} clear={labels.clear} />}
            {f.q && <Pill onClear={() => setTyped("")} label={`“${f.q}”`} clear={labels.clear} />}
          </div>
        )}

        {/* Quotes */}
        <div aria-busy={busy} className={cn("mt-5 columns-1 gap-4 sm:columns-2 xl:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid", busy && items.length > 0 && "opacity-60 transition-opacity")}>
          {items.map((q, i) => (
            <QuoteCard key={q.id} q={q} locale={locale} labels={labels} dark={i % 7 === 3} onAuthor={(a) => apply({ author: a }, { scroll: true })} onTopic={(c) => apply({ cat: c }, { scroll: true })} />
          ))}
        </div>
        {!busy && items.length === 0 && !failed && (
          <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
            <p>{labels.empty}</p>
            {filtered && (
              <button type="button" onClick={() => (setTyped(""), apply({ cat: null, author: null, q: "" }))} className="mt-3 rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-foreground hover:bg-muted">
                {labels.clear}
              </button>
            )}
          </div>
        )}
        <div ref={sentinel} />
        <div className="flex justify-center py-2">
          {busy && (
            <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {labels.loading}
            </span>
          )}
          {failed && (
            <button type="button" onClick={() => void load(f, items.length)} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
              {labels.error} {labels.retry}
            </button>
          )}
          {!busy && !failed && more && (
            <button type="button" onClick={() => void load(f, items.length)} className="rounded-full border border-border bg-card px-5 py-2 text-sm font-semibold shadow-soft hover:bg-muted">
              {labels.loadMore}
            </button>
          )}
        </div>
      </div>

      {/* Sidebar: authors and topics with counts */}
      <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2 lg:flex">
        {authors.length > 0 && (
          <section className="rounded-3xl border border-border bg-card p-3 shadow-soft">
            <h2 className="mb-1 px-2 pt-1 text-sm font-semibold">{labels.authors}</h2>
            <ul className="flex flex-col">
              {authors.map((a) => (
                <li key={a.author}>
                  <button
                    type="button"
                    onClick={() => apply({ author: f.author === a.author ? null : a.author }, { scroll: true })}
                    aria-pressed={f.author === a.author}
                    className={cn("flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition hover:bg-foreground/[0.05]", f.author === a.author && "bg-foreground/[0.06] font-semibold")}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-xs font-semibold">{a.author.trim().charAt(0)}</span>
                    <span className="min-w-0 flex-1 truncate">{a.author}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(a.n, locale)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {topics.length > 0 && (
          <section className="rounded-3xl border border-border bg-card p-3 shadow-soft">
            <h2 className="mb-1 px-2 pt-1 text-sm font-semibold">{labels.topics}</h2>
            <ul className="flex flex-col">
              {topics.map((t) => (
                <li key={t.slug}>
                  <button
                    type="button"
                    onClick={() => apply({ cat: f.cat === t.slug ? null : t.slug }, { scroll: true })}
                    aria-pressed={f.cat === t.slug}
                    className={cn("flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-sm transition hover:bg-foreground/[0.05]", f.cat === t.slug && "bg-foreground/[0.06] font-semibold")}
                  >
                    {t.name}
                    <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(t.n, locale)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}

function Pill({ label, onClear, clear }: { label: string; onClear: () => void; clear: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-foreground/[0.06] py-1 pl-3 pr-1 font-medium">
      {label}
      <button type="button" onClick={onClear} aria-label={clear} className="grid size-6 place-items-center rounded-full hover:bg-foreground/10">
        <X className="size-3.5" />
      </button>
    </span>
  );
}
