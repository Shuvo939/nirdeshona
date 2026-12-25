"use client";

import {
  ArrowRight,
  CornerDownLeft,
  FileText,
  Hash,
  History,
  Loader2,
  MessageCircle,
  Search,
  X,
} from "@/components/icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { SathiLink } from "@/components/dashboard/sathi-link";
import { searchDocs, snippet, type SearchEntry } from "@/lib/docs/search";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

type Labels = {
  search: string;
  searchShort: string;
  searchPh: string;
  noResults: string;
  tryAsk: string;
  recent: string;
  popular: string;
  hintNav: string;
  hintOpen: string;
  hintClose: string;
  close: string;
};
type Quick = { title: string; href: string };

const RECENT = "nd.docs.recent.v1";

function Mark({ text, q }: { text: string; q: string }) {
  const w = q.trim().toLowerCase().split(/\s+/)[0];
  const i = w ? text.toLowerCase().indexOf(w) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-warning-soft px-0.5 text-foreground">
        {text.slice(i, i + w.length)}
      </mark>
      {text.slice(i + w.length)}
    </>
  );
}

/**
 * Search for the docs: a button in the header and a command palette (Ctrl/⌘ K or "/").
 * The index (titles, headings, text) loads on first open; team pages are in it only for staff.
 */
export function DocsSearch({
  locale,
  labels: L,
  popular,
  variant = "header",
  source = "docs",
}: {
  locale: string;
  labels: Labels;
  popular: Quick[];
  variant?: "header" | "hero";
  /** Which index to search: the docs, or the help centre's articles (same palette, own recent list). */
  source?: "docs" | "help";
}) {
  const recentKey = source === "help" ? "nd.help.recent.v1" : RECENT;
  const openEvent = `nd:${source}-search`;
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<Quick[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();

  useEffect(() => queueMicrotask(() => setMounted(true)), []);

  const show = useCallback(() => {
    setOpen(true);
    try {
      setRecent(JSON.parse(localStorage.getItem(recentKey) ?? "[]") as Quick[]);
    } catch {}
  }, [recentKey]);

  // Keyboard: Ctrl/⌘ K anywhere, "/" when not typing. The hero copy doesn't listen (the header one does).
  useEffect(() => {
    if (variant !== "header") return;
    const k = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        show();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        show();
      }
    };
    const fromHero = () => show();
    document.addEventListener("keydown", k);
    window.addEventListener(openEvent, fromHero);
    return () => {
      document.removeEventListener("keydown", k);
      window.removeEventListener(openEvent, fromHero);
    };
  }, [variant, show, openEvent]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    queueMicrotask(() => input.current?.focus());
    if (!index)
      fetch(`/api/${source}/index?lang=${locale}`, { credentials: "same-origin" })
        .then((r) => (r.ok ? (r.json() as Promise<SearchEntry[]>) : []))
        .then(setIndex)
        .catch(() => setIndex([]));
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open, index, locale, source]);

  const results = useMemo(
    () => (index && q.trim() ? searchDocs(index, q, 10) : []),
    [index, q],
  );
  const items: Quick[] = q.trim()
    ? results.map((r) => ({
        title: r.entry.title,
        href: r.entry.href + (r.heading ? `#${r.heading.id}` : ""),
      }))
    : recent.length
      ? recent
      : popular;

  const go = (it: Quick) => {
    const next = [it, ...recent.filter((r) => r.href !== it.href)].slice(0, 6);
    try {
      localStorage.setItem(recentKey, JSON.stringify(next));
    } catch {}
    setOpen(false);
    setQ("");
    router.push(it.href);
  };

  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-i="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (variant === "hero")
    return (
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(openEvent))}
        className="search-field mt-6 flex w-full max-w-xl items-center gap-3 bg-card p-1.5 pl-4 text-left text-muted-foreground transition hover:shadow-hover"
      >
        <Search className="size-[18px] shrink-0" />
        <span className="min-w-0 flex-1 truncate py-2 text-[15px]">
          {L.searchPh}
        </span>
        <kbd className="hidden rounded-lg border border-border bg-muted px-2 py-1 font-sans text-xs sm:block">
          Ctrl K
        </kbd>
        <span className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
          {L.searchShort}
        </span>
      </button>
    );

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={L.search}
        className="flex h-10 items-center gap-2 rounded-full transition max-md:w-10 max-md:justify-center max-md:bg-foreground/[0.07] max-md:text-foreground max-md:hover:bg-foreground/[0.12] max-md:active:scale-95 md:w-72 md:text-muted-foreground md:hover:text-foreground md:border md:border-border md:bg-card md:pl-3.5 md:pr-1.5 md:hover:border-foreground/30 lg:w-80"
      >
        <Search className="size-[18px] shrink-0" />
        <span className="hidden flex-1 truncate text-left text-sm md:block">
          {L.search}
        </span>
        <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-[11px] md:block">
          Ctrl K
        </kbd>
      </button>
      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-start justify-center p-0 sm:p-6 sm:pt-[10vh]"
            role="dialog"
            aria-modal="true"
            aria-label={L.search}
          >
            <button
              type="button"
              aria-label={L.close}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
            />
            <div className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-card shadow-2xl sm:h-auto sm:max-h-[75vh] sm:rounded-3xl">
              <div className="flex items-center gap-3 border-b border-border px-4">
                <Search className="size-5 shrink-0 text-muted-foreground" />
                <input
                  ref={input}
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActive((a) => Math.min(a + 1, items.length - 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActive((a) => Math.max(a - 1, 0));
                    } else if (e.key === "Enter" && items[active]) {
                      e.preventDefault();
                      go(items[active]);
                    } else if (e.key === "Escape") setOpen(false);
                  }}
                  placeholder={L.searchPh}
                  aria-label={L.search}
                  role="combobox"
                  aria-expanded
                  aria-controls="docs-search-list"
                  aria-activedescendant={
                    items[active] ? `docs-hit-${active}` : undefined
                  }
                  className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none"
                />
                <VoiceButton onText={(t) => (setQ(t), setActive(0))} />
                {index === null && (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={L.close}
                  className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted sm:hidden"
                >
                  <X className="size-5" />
                </button>
                <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground sm:block">
                  Esc
                </kbd>
              </div>

              <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto p-2">
                {!q.trim() && (
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {recent.length ? L.recent : L.popular}
                  </p>
                )}
                {q.trim() && index && !results.length ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-muted-foreground">
                      {L.noResults.replace("{q}", q.trim())}
                    </p>
                    <SathiLink
                      question={q.trim()}
                      onOpen={() => setOpen(false)}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                    >
                      <MessageCircle className="size-4" /> {L.tryAsk}
                    </SathiLink>
                  </div>
                ) : (
                  <ul
                    ref={list}
                    id="docs-search-list"
                    role="listbox"
                    className="flex flex-col gap-0.5"
                  >
                    {items.map((it, i) => {
                      const r = q.trim() ? results[i] : null;
                      return (
                        <li
                          key={it.href}
                          id={`docs-hit-${i}`}
                          data-i={i}
                          role="option"
                          aria-selected={i === active}
                        >
                          <button
                            type="button"
                            onMouseMove={() => setActive(i)}
                            onClick={() => go(it)}
                            className={cn(
                              "flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition",
                              i === active ? "bg-muted" : "hover:bg-muted/60",
                            )}
                          >
                            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-background text-muted-foreground shadow-soft">
                              {r?.heading ? (
                                <Hash className="size-4" />
                              ) : !q.trim() && recent.length ? (
                                <History className="size-4" />
                              ) : (
                                <FileText className="size-4" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              {r && (
                                <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                  {r.entry.section}
                                </span>
                              )}
                              <span className="block font-semibold leading-snug">
                                <Mark text={it.title} q={q} />
                              </span>
                              {r?.heading && (
                                <span className="mt-0.5 flex items-center gap-1 text-sm text-foreground/80">
                                  <ArrowRight className="size-3.5 shrink-0" />{" "}
                                  <Mark text={r.heading.text} q={q} />
                                </span>
                              )}
                              {r && (
                                <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
                                  <Mark text={snippet(r.entry.text, q)} q={q} />
                                </span>
                              )}
                            </span>
                            {i === active && (
                              <CornerDownLeft className="mt-1.5 size-4 shrink-0 text-muted-foreground" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex">
                <span className="flex items-center gap-1.5">
                  <kbd className="rounded border border-border bg-muted px-1.5 font-sans">
                    ↑
                  </kbd>
                  <kbd className="rounded border border-border bg-muted px-1.5 font-sans">
                    ↓
                  </kbd>{" "}
                  {L.hintNav}
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="rounded border border-border bg-muted px-1.5 font-sans">
                    ↵
                  </kbd>{" "}
                  {L.hintOpen}
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="rounded border border-border bg-muted px-1.5 font-sans">
                    Esc
                  </kbd>{" "}
                  {L.hintClose}
                </span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
