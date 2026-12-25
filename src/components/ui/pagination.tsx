import { ChevronLeft, ChevronRight } from "@/components/icons";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { pageItems, rangeOf } from "@/lib/ui/pagination";
import { cn } from "@/lib/utils";

import { PageJump } from "./page-jump";

const TEXT = {
  en: { nav: "Pages", prev: "Previous page", next: "Next page", page: "Page", of: "of", showing: "Showing {from}–{to} of {total}", jump: "Go to", go: "Go" },
  bn: { nav: "পাতা", prev: "আগের পাতা", next: "পরের পাতা", page: "পাতা", of: "/", showing: "{total}টির মধ্যে {from}–{to}", jump: "পাতা নম্বর", go: "যান" },
};

const MARK = 987654321;

/**
 * Numbered pager: arrow buttons, the first and last pages (two on desktop, one on phones), the current page and gaps;
 * "Showing 21–40 of 312" and a go-to-page box when the total is known.
 * Pass `total` + `per` when the count is known, else `hasNext` (the list ends at the next page).
 */
export function Pagination({
  page,
  hrefFor,
  hasNext = false,
  total,
  per,
  locale = "en",
  className,
}: {
  page: number;
  hrefFor: (p: number) => string;
  hasNext?: boolean;
  total?: number;
  per?: number;
  locale?: Locale;
  className?: string;
}) {
  const T = TEXT[locale];
  const n = (v: number) => formatNumber(v, locale);
  const pages = total !== undefined && per ? Math.max(1, Math.ceil(total / per)) : null;
  const more = pages !== null ? page < pages : hasNext;
  if (page <= 1 && !more) {
    return total !== undefined && per && total > 0 ? <p className={cn("mt-5 text-center text-xs text-muted-foreground", className)}>{T.showing.replace("{from}", n(1)).replace("{to}", n(total)).replace("{total}", n(total))}</p> : null;
  }
  // The first and last pages stay visible around the current one: desktop "1 2 … 5 … 9 10",
  // phones "1 … 5 … 10".
  const wide = pageItems(page, pages, hasNext, 0, 2);
  const narrow = pageItems(page, pages, hasNext, 0, 1);
  const range = pages !== null && per ? rangeOf(page, per, total!) : null;
  // One look everywhere (main site and admin): arrow buttons in white boxes, plain page numbers,
  // the current page black (the site's dark & white), "…" for skipped pages.
  const arrow = "grid size-10 shrink-0 place-items-center rounded-xl bg-card text-foreground shadow-soft transition hover:bg-muted sm:size-11";
  const num = "grid h-9 min-w-8 shrink-0 place-items-center rounded-lg px-1.5 text-[15px] tabular-nums transition";
  const list = (items: ReturnType<typeof pageItems>, cls: string) => (
    <ol className={cn("items-center gap-0.5 sm:gap-1", cls)}>
      {items.map((it, i) =>
        it === "gap" ? (
          <li key={`g${i}`} aria-hidden className="grid h-9 w-5 place-items-center text-sm text-muted-foreground">
            …
          </li>
        ) : (
          <li key={it}>
            {it === page ? (
              <span aria-current="page" className={cn(num, "bg-foreground font-bold text-background")}>
                {n(it)}
              </span>
            ) : (
              <Link href={hrefFor(it)} className={cn(num, "text-foreground/85 hover:bg-muted hover:text-foreground")} aria-label={`${T.page} ${n(it)}`}>
                {n(it)}
              </Link>
            )}
          </li>
        ),
      )}
    </ol>
  );

  return (
    <nav aria-label={T.nav} className={cn("mt-6 flex flex-col items-center gap-3", className)}>
      <div className="flex items-center gap-2 sm:gap-4">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={arrow} aria-label={T.prev} rel="prev">
            <ChevronLeft className="size-5" />
          </Link>
        ) : (
          <span className={cn(arrow, "pointer-events-none opacity-40")} aria-hidden>
            <ChevronLeft className="size-5" />
          </span>
        )}
        {list(narrow, "flex sm:hidden")}
        {list(wide, "hidden sm:flex")}
        {more ? (
          <Link href={hrefFor(page + 1)} className={arrow} aria-label={T.next} rel="next">
            <ChevronRight className="size-5" />
          </Link>
        ) : (
          <span className={cn(arrow, "pointer-events-none opacity-40")} aria-hidden>
            <ChevronRight className="size-5" />
          </span>
        )}
      </div>

      {(range || (pages !== null && pages > 5)) && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {range && (
            <p className="text-xs text-muted-foreground">
              {T.showing.replace("{from}", n(range.from)).replace("{to}", n(range.to)).replace("{total}", n(total!))}
            </p>
          )}
          {pages !== null && pages > 5 && <PageJump pattern={hrefFor(MARK).replace(String(MARK), "{page}")} pages={pages} label={T.jump} go={T.go} />}
        </div>
      )}
    </nav>
  );
}
