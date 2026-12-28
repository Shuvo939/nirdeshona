"use client";

import { Dices, Flame, Loader2, Maximize2, Search, Sparkles, ThumbsUp, X } from "@/components/icons";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { feedHistory } from "@/lib/blog/history";
import { cn } from "@/lib/utils";

import { QuoteCard } from "./quote-card";
import type { FullStart } from "./full-view";
import type { QuoteLabels, QuoteView } from "./quote-item";
import { knowsQuotes } from "./signals";
import { VoiceButton } from "@/components/ui/voice-button";

const FullView = dynamic(() => import("./full-view").then((m) => m.FullView), { ssr: false });

type Sort = "foryou" | "latest" | "popular" | "random";
type Filters = { sort: Sort; cat: string | null; author: string | null; tag: string | null; lang: Locale | null; q: string };

const SORTS: { key: Sort; Icon: typeof Sparkles }[] = [
  { key: "foryou", Icon: ThumbsUp },
  { key: "latest", Icon: Sparkles },
  { key: "popular", Icon: Flame },
  { key: "random", Icon: Dices },
];

const newSeed = () => Math.random().toString(36).slice(2, 10);

/**
 * The quotes list with search, topic, author and order. The server renders the first batch
 * (latest, page topic); everything after that loads from /api/quotes and the address bar follows.
 *
 * The home opens on "For you". The page is the same for everyone and kept, with the day's mix in it: a
 * member sees grey cards until their own list is here, a visitor reads the mix, and once this browser
 * knows what they like, the next cards go by that.
 */
export function QuotesExplorer({
  locale,
  home,
  seed: firstSeed,
  initial,
  initialMore,
  initialCat,
  topics,
  tags = [],
  authors,
  of,
  labels,
}: {
  locale: Locale;
  /** The home starts with the day's mix, the other lists with the newest. */
  home?: boolean;
  /** The seed the server mixed the first batch with. */
  seed: string;
  initial: QuoteView[];
  initialMore: boolean;
  initialCat: string | null;
  topics: { slug: string; name: string; n: number }[];
  tags?: { slug: string; name: string }[];
  authors: { slug: string; author: string; n: number }[];
  /** On an author's own page: only their quotes. */
  of?: string;
  labels: QuoteLabels;
}) {
  const [f, setF] = useState<Filters>({ sort: home ? "foryou" : "latest", cat: initialCat, author: null, tag: null, lang: null, q: "" });
  const fRef = useRef(f);
  const [typed, setTyped] = useState("");
  const [items, setItems] = useState(initial);
  const [more, setMore] = useState(initialMore);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const seed = useRef(firstSeed);
  const req = useRef(0);
  // The list as it is when the full screen opens; it goes on from there by the same filters.
  // A member's own list has come (or can't): the grey cards go. Only the home waits for one.
  const [settled, setSettled] = useState(!home);
  // The day's mix stands in for "For you": a visitor nobody knows yet, or the personal list failed.
  const mix = useRef(true);
  const [full, setFull] = useState<FullStart | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const paramsFor = useCallback(
    (next: Filters) => {
      const p: Record<string, string> = { sort: next.sort === "foryou" ? "random" : next.sort };
      const who = of ?? next.author;
      if (next.cat) p.cat = next.cat;
      if (who) p.author = who;
      if (next.tag) p.tag = next.tag;
      if (next.lang) p.lang = next.lang;
      if (next.q) p.q = next.q;
      if (p.sort === "random") p.seed = seed.current;
      return p;
    },
    [of],
  );
  /** The next batch after `have` in this order. */
  const page = useCallback(
    async (next: Filters, have: QuoteView[]): Promise<{ items: QuoteView[]; more: boolean }> => {
      const member = document.documentElement.dataset.account === "in";
      if (next.sort === "foryou" && (!mix.current || (!member && knowsQuotes()))) {
        mix.current = false;
        const body = { locale, seed: seed.current, skip: have.map((x) => x.id), ...(!member && { signals: feedHistory.signals() }) };
        const r = await fetch("/api/quotes/for-you", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as { items: QuoteView[]; more: boolean };
      }
      const r = await fetch(`/api/quotes?${new URLSearchParams({ locale, ...paramsFor(next), offset: String(have.length) })}`);
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as { items: QuoteView[]; more: boolean };
    },
    [locale, paramsFor],
  );
  const load = useCallback(
    async (next: Filters, have: QuoteView[]) => {
      const id = ++req.current;
      setBusy(true);
      setFailed(false);
      try {
        const d = await page(next, have);
        if (id !== req.current) return;
        setItems((cur) => (!have.length ? d.items : [...cur, ...d.items.filter((x) => !cur.some((c) => c.id === x.id))]));
        setMore(d.more);
      } catch {
        if (id === req.current) setFailed(true);
      } finally {
        if (id === req.current) {
          setBusy(false);
          setSettled(true);
        }
      }
    },
    [page],
  );

  const apply = useCallback(
    (patch: Partial<Filters>, opts: { scroll?: boolean } = {}) => {
      const next = { ...fRef.current, ...patch };
      const narrowed = !!(next.cat || next.author || next.tag || next.lang || next.q);
      // "For you" is over every quote: inside a filter the newest come first, and it is back once they are gone.
      if (next.sort === "foryou" && narrowed) next.sort = "latest";
      else if (home && !narrowed && !patch.sort && next.sort === "latest") next.sort = "foryou";
      fRef.current = next;
      setF(next);
      if (patch.sort === "random" || next.sort === "foryou") seed.current = newSeed();
      if (next.sort === "foryou") mix.current = document.documentElement.dataset.account !== "in";
      // Keep the address shareable: /quotes/<topic>?author=…&q=…&sort=…
      const u = new URL(window.location.href);
      const start = next.sort === "foryou";
      if (!of) u.pathname = `/${locale}/quotes${next.cat ? `/${next.cat}` : start ? "" : "/all"}`;
      u.search = "";
      if (next.author) u.searchParams.set("author", next.author);
      if (next.tag) u.searchParams.set("tag", next.tag);
      if (next.lang) u.searchParams.set("lang", next.lang);
      if (next.q) u.searchParams.set("q", next.q);
      if (next.sort !== "latest" && !start) u.searchParams.set("sort", next.sort);
      window.history.replaceState(window.history.state, "", u);
      void load(next, []);
      if (opts.scroll && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [load, locale, home, of],
  );

  // Filters in the address (a shared link, or "more from this author" on a quote page).
  useEffect(() => {
    const s = new URLSearchParams(window.location.search);
    if (home && !["author", "tag", "lang", "q", "sort"].some((k) => s.get(k))) {
      if (document.documentElement.dataset.account !== "in") return void queueMicrotask(() => setSettled(true));
      // A member: their own list instead of the mix; the mix stays if it can't be had.
      const id = ++req.current;
      mix.current = false;
      void page(fRef.current, [])
        .then((d) => {
          if (id !== req.current) return;
          if (!d.items.length) throw new Error("empty");
          setItems(d.items);
          setMore(d.more);
        })
        .catch(() => {
          if (id === req.current) mix.current = true;
        })
        .finally(() => id === req.current && setSettled(true));
      return;
    }
    if (![...s.keys()].length) return;
    const author = s.get("author")?.slice(0, 120) || null;
    const tag = s.get("tag")?.slice(0, 40) || null;
    const lang = (["bn", "en"] as const).find((x) => x === s.get("lang")) ?? null;
    const q = s.get("q")?.slice(0, 80) || "";
    const sort = (["latest", "popular", "random"] as const).find((x) => x === s.get("sort")) ?? "latest";
    if (home || author || tag || lang || q || sort !== "latest") {
      queueMicrotask(() => {
        setTyped(q);
        apply({ author, tag, lang, q, sort });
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
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && !busy && settled && void load(f, items), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, failed, busy, settled, f, items, load]);

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium transition",
      active ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-foreground/80 hover:bg-foreground/[0.04]",
    );
  const filtered = !!(f.cat || f.author || f.tag || f.lang || f.q);
  // An address may carry a name (older links) or the author's address.
  const authorName = f.author && (authors.find((a) => a.slug === f.author)?.author ?? (items.length > 0 && items.every((x) => x.author === items[0].author) ? items[0].author : f.author));
  const topicName = topics.find((t) => t.slug === f.cat)?.name;

  // An author with a handful of quotes needs no search or filters: everything is already in view.
  const bare = !!of && !initialMore && !filtered;

  return (
    <div ref={top} className="scroll-mt-24" data-quotes-feed>
      <div className={cn("min-w-0 max-sm:px-3", bare && "hidden")}>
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
        <div className="no-scrollbar -mx-3 mt-4 flex items-center justify-between gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
          <div role="tablist" className="inline-flex shrink-0 gap-1 rounded-full bg-foreground/[0.05] p-1">
            {SORTS.filter((s) => s.key !== "foryou" || home).map(({ key, Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={f.sort === key}
                onClick={() => (key === "random" || key === "foryou" || f.sort !== key ? apply({ sort: key }) : undefined)}
                className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", f.sort === key ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
              >
                <Icon className="size-4 max-2xl:sm:hidden" /> {labels.sorts[key]}
              </button>
            ))}
          </div>
          {/* Both languages, the page's own first; one tap keeps only one. */}
          <div role="group" aria-label={labels.language} className="inline-flex shrink-0 gap-1 rounded-full bg-foreground/[0.05] p-1">
            {([null, "bn", "en"] as const).map((l) => (
              <button key={l ?? "all"} type="button" aria-pressed={f.lang === l} onClick={() => apply({ lang: l })} className={cn("inline-flex h-9 items-center rounded-full px-3 text-sm font-semibold transition", f.lang === l ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}>
                {l === "bn" ? "বাংলা" : l === "en" ? "English" : labels.all}
              </button>
            ))}
          </div>
          <button type="button" disabled={!items.length} onClick={() => setFull({ items, at: 0, next: (have) => page(f, have) })} aria-label={labels.full.title} title={labels.full.title} className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground/[0.05] text-muted-foreground transition hover:text-foreground disabled:opacity-40">
            <Maximize2 className="size-[18px]" />
          </button>
        </div>
        {full && <FullView start={full} locale={locale} labels={labels} onClose={() => setFull(null)} />}

        {/* Topics (phones and tablets; the side menu has them on computers) and authors (until there is a right column) */}
        <div className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 lg:hidden">
          <button type="button" onClick={() => apply({ cat: null }, { scroll: true })} className={chip(!f.cat)}>
            {labels.all}
          </button>
          {topics.map((t) => (
            <button key={t.slug} type="button" onClick={() => apply({ cat: f.cat === t.slug ? null : t.slug }, { scroll: true })} className={chip(f.cat === t.slug)}>
              {t.name}
            </button>
          ))}
        </div>
        {!of && authors.length > 0 && (
          <div className="no-scrollbar -mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 xl:hidden">
            {authors.map((a) => (
              <button key={a.slug} type="button" onClick={() => apply({ author: f.author === a.slug ? null : a.slug }, { scroll: true })} className={cn(chip(f.author === a.slug), "h-8 text-[13px]")}>
                {a.author}
              </button>
            ))}
          </div>
        )}

        {filtered && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">{labels.filteredBy}</span>
            {topicName && <Pill onClear={() => apply({ cat: null })} label={topicName} clear={labels.clear} />}
            {authorName && <Pill onClear={() => apply({ author: null })} label={authorName} clear={labels.clear} />}
            {f.tag && <Pill onClear={() => apply({ tag: null })} label={`#${tags.find((x) => x.slug === f.tag)?.name ?? f.tag}`} clear={labels.clear} />}
            {f.q && <Pill onClear={() => setTyped("")} label={`“${f.q}”`} clear={labels.clear} />}
          </div>
        )}

      </div>

        {/* Quotes */}
        {!settled && (
          <div aria-hidden className="member-only mt-3 sm:mt-4" data-quotes-wait>
            <QuoteBones />
          </div>
        )}
        <div aria-busy={busy} className={cn(!settled && "guest-only", "mt-3 flex flex-col gap-2 sm:mt-4 sm:gap-4", busy && items.length > 0 && "opacity-60 transition-opacity")}>
          {items.map((q, i) => (
            <QuoteCard key={q.id} q={q} locale={locale} labels={labels} dark={i % 7 === 3} onTopic={(c) => apply({ cat: c }, { scroll: true })} />
          ))}
        </div>
        {!busy && items.length === 0 && !failed && (
          <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
            <p>{labels.empty}</p>
            {filtered && (
              <button type="button" onClick={() => (setTyped(""), apply({ cat: null, author: null, tag: null, lang: null, q: "" }))} className="mt-3 rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-foreground hover:bg-muted">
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
            <button type="button" onClick={() => void load(f, items)} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
              {labels.error} {labels.retry}
            </button>
          )}
          {settled && !busy && !failed && more && (
            <button type="button" onClick={() => void load(f, items)} className="rounded-full border border-border bg-card px-5 py-2 text-sm font-semibold shadow-soft hover:bg-muted">
              {labels.loadMore}
            </button>
          )}
        </div>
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

/** Three cards to come, as tall as a short quote's. */
function QuoteBones() {
  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="animate-pulse rounded-3xl border border-border bg-card p-5 sm:p-6">
          <div className="size-7 rounded-lg bg-foreground/[0.07]" />
          <div className="mt-5 h-5 w-full rounded-full bg-foreground/[0.07]" />
          <div className="mt-3 h-5 w-3/4 rounded-full bg-foreground/[0.07]" />
          <div className="mt-6 h-4 w-40 rounded-full bg-foreground/[0.07]" />
          <div className="mt-5 h-8 border-t border-border" />
        </div>
      ))}
    </div>
  );
}
