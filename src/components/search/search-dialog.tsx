"use client";

import {
  ArrowRight,
  ClipboardCheck,
  CornerDownLeft,
  FileText,
  FolderOpen,
  Loader2,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

type Hit = {
  kind: "article" | "exam" | "document" | "category";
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
};

const OPEN_EVENT = "nd-open-search";
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

const icons: Record<Hit["kind"], ReactNode> = {
  article: <FileText className="size-4" />,
  exam: <ClipboardCheck className="size-4" />,
  document: <FolderOpen className="size-4" />,
  category: <ArrowRight className="size-4" />,
};

const noop = () => () => {};

/** Command-palette style live search. Opens from any SearchTrigger, Ctrl/⌘K or "/". */
export function SearchDialog({
  locale,
  labels,
}: {
  locale: string;
  labels: SearchLabels;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        setOpen(true);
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
    const id = requestAnimationFrame(() => input.current?.focus());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", onKey);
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
        const res = await fetch(
          `/api/search?lang=${locale}&q=${encodeURIComponent(term)}`,
          { signal: ctrl.signal },
        );
        const data = (await res.json()) as { hits: Hit[] };
        setHits(data.hits);
        setActive(0);
      } catch {
        /* aborted or offline */
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, locale]);

  const close = () => setOpen(false);
  const term = q.trim();
  const shown = term.length >= 2 ? (hits ?? []) : [];
  const allHref = `/${locale}/search?q=${encodeURIComponent(term)}`;

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, shown.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && term.length >= 2) {
      e.preventDefault();
      const hit = shown[active];
      router.push(hit ? `/${hit.lang}${hit.path}` : allHref);
      close();
    }
  };

  const dialog = (
    <div
      className="fixed inset-0 z-[70] flex h-dvh items-start justify-center sm:p-6 sm:pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label={labels.search}
    >
      <button
        type="button"
        aria-label={labels.close}
        className="absolute inset-0 hidden bg-black/45 backdrop-blur-[2px] sm:block"
        onClick={close}
      />
      {/* Phones: the whole screen. Larger screens: a centred panel. */}
      <div className="animate-menu-in relative flex h-full w-full flex-col overflow-hidden bg-card sm:h-auto sm:max-h-[80vh] sm:max-w-xl sm:rounded-3xl sm:border sm:border-border sm:shadow-float">
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
          <div className="search-field flex min-w-0 flex-1 items-center gap-2.5 pl-4 pr-2">
            <Search className="size-5 shrink-0 text-primary" />
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onInputKey}
              placeholder={labels.placeholder}
              aria-label={labels.search}
              className="h-12 min-w-0 flex-1 appearance-none border-0 bg-transparent text-base shadow-none outline-none ring-0 placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus-visible:outline-none"
              enterKeyHint="search"
            />
            {loading && (
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            )}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={labels.close}
            className="hidden size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted sm:grid"
          >
            <X className="size-4" />
          </button>
          <button
            type="button"
            onClick={close}
            className="min-h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-primary hover:bg-muted sm:hidden"
          >
            {labels.close}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {term.length < 2 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {labels.hint}
            </p>
          ) : hits === null || (loading && shown.length === 0) ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {labels.searching}
            </p>
          ) : shown.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {labels.empty}
            </p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {shown.map((h, i) => (
                <li key={`${h.kind}-${h.id}`}>
                  <Link
                    href={`/${h.lang}${h.path}`}
                    onClick={close}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex items-start gap-3 rounded-2xl px-3 py-2.5",
                      i === active ? "bg-secondary" : "hover:bg-muted",
                    )}
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-muted text-primary">
                      {icons[h.kind]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-semibold">
                          {h.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[0.7rem] text-muted-foreground">
                          {labels.kinds[h.kind]}
                        </span>
                        {h.lang !== locale && (
                          <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[0.7rem] text-muted-foreground">{h.lang === "en" ? "English" : "বাংলা"}</span>
                        )}
                      </span>
                      {h.snippet && (
                        <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
                          {h.snippet}
                        </span>
                      )}
                    </span>
                    {i === active && (
                      <CornerDownLeft className="mt-2 hidden size-4 shrink-0 text-muted-foreground sm:block" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {term.length >= 2 && (
          <Link
            href={allHref}
            onClick={close}
            className="flex shrink-0 items-center justify-center gap-2 border-t border-border px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm font-semibold text-primary hover:bg-muted"
          >
            {labels.all} <ArrowRight className="size-4" />
          </Link>
        )}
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
      aria-label={label}
      title={`${label} (Ctrl K)`}
      className={cn(
        "grid size-9 place-items-center rounded-xl sm:size-10 text-foreground/75 transition hover:bg-muted hover:text-primary",
        className,
      )}
    >
      <Search className="size-[1.15rem]" />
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
        className={cn("shrink-0 text-primary", large ? "size-5" : "size-4")}
      />
      <span className="flex-1 truncate">{placeholder}</span>
      <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-xs sm:inline">
        Ctrl K
      </kbd>
    </button>
  );
}
