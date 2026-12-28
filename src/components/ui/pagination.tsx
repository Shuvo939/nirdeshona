import { ChevronLeft, ChevronRight } from "@/components/icons";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { pageItems } from "@/lib/ui/pagination";
import { cn } from "@/lib/utils";

const TEXT = {
  en: { nav: "Pages", prev: "Previous page", next: "Next page", page: "Page" },
  bn: { nav: "পাতা", prev: "আগের পাতা", next: "পরের পাতা", page: "পাতা" },
};

// `bg-(--card)`, not `bg-card`: on phones a card in a feed grows to the screen's edges (globals.css), a box here must not.
const cell = "grid h-10 min-w-10 shrink-0 place-items-center rounded-[0.8rem] border px-1.5 text-[15px] font-semibold tabular-nums sm:h-12 sm:min-w-12 sm:rounded-[0.95rem] sm:text-base";
const open = "border-border bg-(--card) text-foreground transition hover:border-pager/50 hover:bg-muted";

/**
 * The one pager of the whole site and the admin (Shuvo's sample, 28 Dec 2026): a row of equal rounded boxes, arrows
 * at both ends, the first and last pages always there, the open page in blue. Nothing is shown for a single page.
 * Give `pages`, or `total` + `per`. Links by default; `onPage` for lists that load without a new address.
 */
export function Pagination({
  page,
  hrefFor,
  onPage,
  pages: known,
  total = 0,
  per,
  busy = false,
  locale = "en",
  className,
}: {
  page: number;
  hrefFor?: (p: number) => string;
  onPage?: (p: number) => void;
  pages?: number;
  total?: number;
  per?: number;
  busy?: boolean;
  locale?: Locale;
  className?: string;
}) {
  const T = TEXT[locale];
  const n = (v: number) => formatNumber(v, locale);
  // An address past the end still shows where one is, and the way back.
  const pages = Math.max(page, known ?? (per ? Math.ceil(total / per) : 1));
  if (pages <= 1) return null;

  const go = (p: number, label: string, children: ReactNode, rel?: "prev" | "next") =>
    p < 1 || p > pages ? (
      <span aria-hidden className={cn(cell, "border-border bg-(--card) text-muted-foreground/50")}>{children}</span>
    ) : hrefFor ? (
      <Link href={hrefFor(p)} rel={rel} aria-label={label} className={cn(cell, open)}>{children}</Link>
    ) : (
      <button type="button" disabled={busy} onClick={() => onPage?.(p)} aria-label={label} className={cn(cell, open, "disabled:opacity-60")}>{children}</button>
    );

  const list = (edges: number, cls: string) => (
    <ol className={cn("items-center gap-1.5 sm:gap-2.5", cls)}>
      {pageItems(page, pages, 0, edges).map((it, i) => (
        <li key={it === "gap" ? `g${i}` : it}>
          {it === "gap" ? (
            <span aria-hidden className="grid w-5 place-items-center text-lg font-semibold tracking-wider text-foreground sm:w-8">…</span>
          ) : it === page ? (
            <span aria-current="page" aria-label={`${T.page} ${n(it)}`} className={cn(cell, "border-pager bg-pager text-white")}>{n(it)}</span>
          ) : (
            go(it, `${T.page} ${n(it)}`, n(it))
          )}
        </li>
      ))}
    </ol>
  );

  return (
    <nav aria-label={T.nav} aria-busy={busy || undefined} className={cn("mt-6 flex items-center justify-center gap-1.5 sm:gap-2.5", className)}>
      {go(page - 1, T.prev, <ChevronLeft className="size-5" />, "prev")}
      {list(1, "flex sm:hidden")}
      {list(2, "hidden sm:flex")}
      {go(page + 1, T.next, <ChevronRight className="size-5" />, "next")}
    </nav>
  );
}
