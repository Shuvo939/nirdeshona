"use client";

import { ArrowRight, History, Search, Sparkles, Star, X } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import Link from "@/components/ui/link";
import { toBanglaDigits } from "@/lib/tools/amount-words";
import { cn } from "@/lib/utils";

import { TOOL_CATALOG, TOOL_CATS, type ToolCat, type ToolInfo } from "./catalog";
import { favourites, onPrefs, recents, toggleFavourite } from "./prefs";
import { VoiceButton } from "@/components/ui/voice-button";

export type HubItem = { slug: string; short: string; text: string; href: string };
export type HubLabels = {
  searchPh: string;
  all: string;
  cats: Record<ToolCat, string>;
  favorites: string;
  recent: string;
  none: string;
  count: string;
  isNew: string;
  pin: string;
  unpin: string;
  open: string;
};

const fold = (s: string) => s.toLowerCase().normalize("NFC").replace(/[\s\-_]+/g, " ").trim();

/** Tools hub: search, category chips, favourites and recently used (both on this device only). */
export function ToolsHub({ items, labels: L, bn }: { items: HubItem[]; labels: HubLabels; bn: boolean }) {
  const digits = (n: number) => (bn ? toBanglaDigits(n) : String(n));
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ToolCat | "all">("all");
  const [fav, setFav] = useState<string[]>([]);
  const [rec, setRec] = useState<string[]>([]);

  useEffect(() => {
    const load = () => {
      setFav(favourites());
      setRec(recents());
    };
    queueMicrotask(load);
    const off = onPrefs(load);
    return off;
  }, []);

  const info = useMemo(() => new Map<string, ToolInfo>(TOOL_CATALOG.map((x) => [x.slug, x])), []);
  const bySlug = useMemo(() => new Map(items.map((x) => [x.slug, x])), [items]);
  const query = fold(q);
  const shown = items.filter((x) => {
    const i = info.get(x.slug);
    if (cat !== "all" && i?.cat !== cat) return false;
    if (!query) return true;
    return query.split(" ").every((w) => fold(`${x.short} ${x.text} ${x.slug}`).includes(w));
  });
  const browsing = !query && cat === "all";
  const favItems = fav.map((s) => bySlug.get(s)).filter((x): x is HubItem => !!x);
  const recItems = rec.map((s) => bySlug.get(s)).filter((x): x is HubItem => !!x);

  const chip = (id: ToolCat | "all", label: string, n: number) => (
    <button
      key={id}
      type="button"
      aria-pressed={cat === id}
      onClick={() => setCat(id)}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition",
        cat === id ? "bg-foreground text-background" : "bg-card text-foreground shadow-soft hover:bg-muted",
      )}
    >
      {label}
      <span className={cn("rounded-full px-1.5 text-xs tabular-nums", cat === id ? "bg-background/20" : "bg-muted text-muted-foreground")}>{digits(n)}</span>
    </button>
  );

  const star = (slug: string, on: boolean, className?: string) => (
    <button
      type="button"
      onClick={() => toggleFavourite(slug)}
      aria-pressed={on}
      aria-label={on ? L.unpin : L.pin}
      title={on ? L.unpin : L.pin}
      className={cn("relative z-10 grid size-9 place-items-center rounded-full transition hover:bg-muted", on ? "text-amber-500" : "text-muted-foreground/60 hover:text-foreground", className)}
    >
      <Star className={cn("size-[18px]", on && "fill-current")} />
    </button>
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-12">
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">{L.searchPh}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L.searchPh}
            className="h-14 w-full rounded-2xl border border-border bg-card pl-12 pr-24 text-base shadow-soft outline-none transition focus:border-foreground"
          />
          <VoiceButton onText={setQ} className={cn("absolute top-1/2 -translate-y-1/2", q ? "right-12" : "right-3")} />
          {q ? (
            <button type="button" onClick={() => setQ("")} aria-label="×" className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full hover:bg-muted">
              <X className="size-4" />
            </button>
          ) : null}
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group">
          {chip("all", L.all, items.length)}
          {TOOL_CATS.map((c) => chip(c, L.cats[c], items.filter((x) => info.get(x.slug)?.cat === c).length))}
        </div>
      </div>

      {browsing && recItems.length > 0 && (
        <section aria-label={L.recent}>
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <History className="size-4" /> {L.recent}
          </h2>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {recItems.map((x) => {
              const Icon = info.get(x.slug)!.icon;
              return (
                <Link key={x.slug} href={x.href} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-card px-4 text-sm font-medium shadow-soft hover:bg-muted">
                  <Icon className="size-4" /> {x.short}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {browsing && favItems.length > 0 && (
        <section aria-label={L.favorites}>
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <Star className="size-4 fill-amber-500 text-amber-500" /> {L.favorites}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {favItems.map((x) => {
              const Icon = info.get(x.slug)!.icon;
              return (
                <li key={x.slug} className="relative flex items-center gap-3 rounded-2xl bg-foreground p-3 text-background">
                  <Icon className="size-5 shrink-0" />
                  <Link href={x.href} className="min-w-0 flex-1 truncate text-sm font-semibold after:absolute after:inset-0">
                    {x.short}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-live="polite">
        <p className="mb-3 text-sm text-muted-foreground">{L.count.replace("{n}", digits(shown.length))}</p>
        {shown.length === 0 ? (
          <p className="rounded-3xl bg-card p-10 text-center text-muted-foreground shadow-soft">{L.none}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((x) => {
              const i = info.get(x.slug)!;
              const on = fav.includes(x.slug);
              return (
                <li key={x.slug} className="group relative flex gap-4 rounded-3xl bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-float sm:flex-col sm:p-6">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-foreground text-background">
                    <i.icon className="size-5" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start gap-2 pr-8 sm:pr-0">
                      <h3 className="text-base font-semibold sm:text-lg">
                        <Link href={x.href} className="after:absolute after:inset-0 after:rounded-3xl">
                          {x.short}
                        </Link>
                      </h3>
                      {i.isNew && (
                        <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-bold text-accent">
                          <Sparkles className="size-3" /> {L.isNew}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground sm:line-clamp-3 sm:flex-1">{x.text}</p>
                    <span className="mt-3 hidden items-center gap-1.5 text-sm font-semibold sm:inline-flex">
                      {L.open} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  {star(x.slug, on, "absolute right-2 top-2 sm:right-3 sm:top-3")}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
