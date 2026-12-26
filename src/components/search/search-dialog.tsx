"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { ArrowRight, Bell, BookOpen, Briefcase, Calculator, ClipboardCheck, ClipboardList, Clock, Compass, CornerDownLeft, FileText, FolderOpen, GraduationCap, Hash, LifeBuoy, Loader2, Megaphone, MessageCircleQuestion, MessageSquareText, NotebookPen, Search, UserRound, UserRoundSearch, UsersRound, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

type Hit = {
  kind: "article" | "exam" | "document" | "category" | "course" | "question" | "post" | "group" | "tutor" | "tuition" | "circular" | "person" | "guide" | "help" | "tool" | "notice" | "survey" | "opening";
  lang: "bn" | "en";
  id: string;
  title: string;
  snippet: string | null;
  path: string;
};
export type SearchLabels = {
  search: string;
  placeholder: string;
  hint: string;
  empty: string;
  all: string;
  searching: string;
  close: string;
  kinds: Record<Hit["kind"], string>;
  quick: string;
  recent: string;
  cancel: string;
  clear: string;
  noFor: string;
  tryOther: string;
  navigate: string;
  open: string;
  anywhere: string;
  or: string;
  remove: string;
};
export type QuickLink = { href: string; label: string; desc: string | null; icon: "section" | "exam" | "course" };

const OPEN_EVENT = "nd-open-search";
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

const KIND_ICON: Record<Hit["kind"], typeof FileText> = {
  article: FileText,
  exam: ClipboardCheck,
  document: FolderOpen,
  category: Hash,
  course: GraduationCap,
  question: MessageCircleQuestion,
  guide: BookOpen,
  help: LifeBuoy,
  post: MessageSquareText,
  group: UsersRound,
  tutor: UserRoundSearch,
  tuition: NotebookPen,
  circular: Megaphone,
  person: UserRound,
  tool: Calculator,
  notice: Bell,
  survey: ClipboardList,
  opening: Briefcase,
};
const QUICK_ICON: Record<QuickLink["icon"], typeof FileText> = { section: Compass, exam: ClipboardCheck, course: GraduationCap };
// Mirrors SEARCH_KINDS in lib/search (server-only module).
const ORDER: Hit["kind"][] = ["category", "exam", "course", "article", "post", "question", "group", "tutor", "tuition", "circular", "opening", "notice", "survey", "tool", "document", "person", "help", "guide"];
const RECENT_KEY = "nd-recent-searches";

function readRecent(): string[] {
  try {
    return (JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[]).slice(0, 5);
  } catch {
    return [];
  }
}
function writeRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* private mode */
  }
}
function saveRecent(q: string) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([q, ...readRecent().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 5)));
  } catch {
    /* private mode */
  }
}

function Highlight({ text, q }: { text: string; q: string }) {
  const terms = q
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 1)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.join("|")})`, "ig"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-accent-soft px-0.5 text-foreground">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

const noop = () => () => {};

type Row = { key: string; href: string; title: string; desc: string | null; Icon: typeof FileText; meta?: string };

/** Live search (web.nirdeshona.com style): a floating panel on every screen size. Opens from any trigger, Ctrl/⌘K or "/". */
export function SearchDialog({ locale, labels, quick = [] }: { locale: string; labels: SearchLabels; quick?: QuickLink[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  useEffect(() => {
    const show = () => {
      setRecent(readRecent());
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => input.current?.focus(), 30);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(id);
    };
  }, [open]);

  // Debounced fetch; stale responses are dropped through the abort signal.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?lang=${locale}&q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { hits: Hit[] };
        setHits(data.hits);
        setActive(0);
      } catch {
        /* aborted or offline */
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, locale]);

  const close = () => {
    setOpen(false);
    setQ("");
    setHits(null);
    setActive(0);
  };
  const term = q.trim();
  const searching = term.length >= 2;
  const allHref = `/${locale}/search?q=${encodeURIComponent(term)}`;

  const sections: { label: string; rows: Row[] }[] = useMemo(() => {
    if (!searching) return quick.length ? [{ label: labels.quick, rows: quick.map((l) => ({ key: l.href, href: l.href, title: l.label, desc: l.desc, Icon: QUICK_ICON[l.icon] })) }] : [];
    const groups = ORDER.map((kind) => ({
      label: labels.kinds[kind],
      rows: (hits ?? [])
        .filter((h) => h.kind === kind)
        .map((h) => ({ key: `${h.kind}-${h.id}`, href: href(h.lang, h.path), title: h.title, desc: h.snippet, Icon: KIND_ICON[h.kind], meta: h.lang !== locale ? (h.lang === "en" ? "English" : "বাংলা") : undefined })),
    }));
    return groups.filter((g) => g.rows.length);
  }, [searching, hits, quick, labels, locale]);
  const flat = sections.flatMap((s) => s.rows);
  // Position of each row in the flat list (keyboard selection).
  const indexOf = new Map(flat.map((r, i) => [r.key, i]));

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (to: string) => {
    if (searching) saveRecent(term);
    close();
    router.push(to);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) go(flat[active].href);
      else if (searching) go(allHref);
    }
  };

  const busy = searching && (loading || hits === null);
  const nothing = searching && !busy && flat.length === 0;

  const dialog = (
    <div className="fixed inset-0 z-[70] h-dvh w-screen" onKeyDown={onKey}>
      <button type="button" aria-label={labels.close} onClick={close} className="animate-fade-in absolute inset-0 hidden h-full w-full cursor-default bg-black/45 backdrop-blur-md sm:block" />
      {/* Phones: the whole screen. Larger screens: a floating panel. */}
      <div className="pointer-events-none relative flex h-full w-full justify-center sm:px-4 sm:pb-6 sm:pt-[10vh]">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={labels.search}
          className="animate-menu-in pointer-events-auto flex h-full w-full flex-col overflow-hidden bg-card pt-[env(safe-area-inset-top)] sm:h-fit sm:max-h-full sm:max-w-2xl sm:rounded-3xl sm:border sm:border-border sm:pt-0 sm:shadow-float"
        >
          <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 sm:px-5">
            {busy ? <Loader2 className="size-5 shrink-0 animate-spin text-muted-foreground" /> : <Search className="size-5 shrink-0 text-muted-foreground" />}
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              enterKeyHint="search"
              placeholder={labels.placeholder}
              aria-label={labels.search}
              className="h-16 min-w-0 flex-1 appearance-none border-0 bg-transparent text-base shadow-none outline-none ring-0 placeholder:text-muted-foreground focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
            />
            <VoiceButton onText={setQ} />
            {q && (
              <button type="button" onClick={() => (setQ(""), setHits(null), input.current?.focus())} aria-label={labels.clear} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="size-4" />
              </button>
            )}
            <button type="button" onClick={close} className="hidden rounded-md border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:block">
              ESC
            </button>
            <button type="button" onClick={close} className="-mr-1 shrink-0 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground sm:hidden">
              {labels.cancel}
            </button>
          </div>

          <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {!searching && recent.length > 0 && (
              <div className="px-2 pb-2 pt-1">
                <p className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{labels.recent}</p>
                <ul className="flex flex-col">
                  {recent.map((r) => (
                    <li key={r} className="group flex items-center rounded-xl transition hover:bg-muted">
                      <button type="button" onClick={() => setQ(r)} className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-2 text-left text-sm">
                        <Clock className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">{r}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`${labels.remove}: ${r}`}
                        onClick={() => {
                          const next = recent.filter((x) => x !== r);
                          writeRecent(next);
                          setRecent(next);
                        }}
                        className="mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {sections.map((section) => (
              <div key={section.label} className="pb-1">
                <p className="px-4 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{section.label}</p>
                {section.rows.map((row) => {
                  const i = indexOf.get(row.key) ?? 0;
                  const selected = i === active;
                  return (
                    <Link
                      key={row.key}
                      href={row.href}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => {
                        if (searching) saveRecent(term);
                        close();
                      }}
                      className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition", selected && "bg-muted")}
                    >
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl transition", selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        <row.Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          <Highlight text={row.title} q={term} />
                        </span>
                        {row.desc && (
                          <span className="block truncate text-xs text-muted-foreground">
                            <Highlight text={row.desc} q={term} />
                          </span>
                        )}
                      </span>
                      {row.meta && <span className="hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground sm:block">{row.meta}</span>}
                      {selected && <CornerDownLeft className="hidden size-4 shrink-0 text-muted-foreground sm:block" />}
                    </Link>
                  );
                })}
              </div>
            ))}

            {searching && busy && flat.length === 0 && <p className="px-3 py-10 text-center text-sm text-muted-foreground">{labels.searching}</p>}

            {nothing && (
              <div className="px-6 py-10 text-center">
                <Search className="mx-auto size-6 text-muted-foreground/50" />
                <p className="mt-3 text-sm font-semibold">
                  {labels.noFor} “{term}”
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{labels.tryOther}</p>
              </div>
            )}
            {!searching && q.length > 0 && <p className="px-3 py-3 text-center text-xs text-muted-foreground">{labels.hint}</p>}

            {searching && !busy && (
              <Link href={allHref} onClick={() => (saveRecent(term), close())} className="mt-1 flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition hover:bg-muted">
                <span className="truncate">
                  {labels.all}: “{term}”
                </span>
                <ArrowRight className="size-4 shrink-0" />
              </Link>
            )}
          </div>

          <div className="hidden items-center gap-4 border-t border-border bg-muted/60 px-5 py-2.5 text-[11px] text-muted-foreground sm:flex">
            <span>
              <kbd className="font-sans">↑↓</kbd> {labels.navigate}
            </span>
            <span>
              <kbd className="font-sans">↵</kbd> {labels.open}
            </span>
            <span>
              <kbd className="font-sans">Ctrl K</kbd> {labels.or} <kbd className="font-sans">/</kbd> {labels.anywhere}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return mounted && open ? createPortal(dialog, document.body) : null;
}

/** Icon button (header). */
export function SearchButton({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={openSearch}
      data-tour="search"
      aria-label={label}
      title={`${label} (Ctrl K)`}
      className={cn(
        HEADER_BTN,
        className,
      )}
    >
      <Search className={HEADER_ICON} />
    </button>
  );
}

/** Display-only search bar (hero, drawer): looks like an input, opens the dialog. */
export function SearchBar({
  placeholder,
  className,
  large,
  onOpen,
}: {
  placeholder: string;
  className?: string;
  large?: boolean;
  onOpen?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen ?? openSearch}
      className={cn(
        "search-field flex w-full items-center gap-3 text-left text-muted-foreground",
        large ? "h-14 px-5 text-base" : "h-11 px-4 text-sm",
        className,
      )}
    >
      <Search
        className={cn("shrink-0", large ? "size-5" : "size-4")}
      />
      <span className="flex-1 truncate">{placeholder}</span>
      <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-xs sm:inline">
        Ctrl K
      </kbd>
    </button>
  );
}
