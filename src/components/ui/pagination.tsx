import { ChevronLeft, ChevronRight } from "lucide-react";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { pageItems, rangeOf } from "@/lib/ui/pagination";
import { cn } from "@/lib/utils";

import { PageJump } from "./page-jump";

const TEXT = {
  en: { nav: "Pages", back: "Back", forward: "Next", prev: "Previous page", next: "Next page", page: "Page", of: "of", showing: "Showing {from}–{to} of {total}", jump: "Go to", go: "Go" },
  bn: { nav: "পাতা", back: "আগের", forward: "পরের", prev: "আগের পাতা", next: "পরের পাতা", page: "পাতা", of: "/", showing: "{total}টির মধ্যে {from}–{to}", jump: "পাতা নম্বর", go: "যান" },
};

const MARK = 987654321;

/**
 * Numbered pager: arrows, first/last page, neighbours and gaps; "Showing 21–40 of 312" and a
 * go-to-page box when the total is known; a compact "Page 3 / 16" between arrows on phones.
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
  const items = pageItems(page, pages, hasNext);
  const range = pages !== null && per ? rangeOf(page, per, total!) : null;
  // One look everywhere (main site and admin): separate rounded boxes, "‹ Back" and "Next ›" in
  // words, the current page filled black, "…" in its own box. On a narrow phone the row scrolls
  // sideways instead of wrapping.
  const box = "grid h-11 min-w-11 shrink-0 place-items-center rounded-xl border border-border bg-card px-3 text-[15px] tabular-nums transition";
  const step = cn(box, "flex gap-1.5 px-4 font-medium");

  return (
    <nav aria-label={T.nav} className={cn("mt-6 flex flex-col items-center gap-3", className)}>
      <div className="no-scrollbar -mx-4 max-w-[calc(100%+2rem)] overflow-x-auto px-4 sm:mx-0 sm:max-w-full sm:px-0">
        <ol className="mx-auto flex w-max items-center gap-2 py-0.5">
          <li>
            {page > 1 ? (
              <Link href={hrefFor(page - 1)} className={cn(step, "hover:bg-muted")} aria-label={T.prev} rel="prev">
                <ChevronLeft className="size-4" /> {T.back}
              </Link>
            ) : (
              <span className={cn(step, "text-muted-foreground/50")} aria-disabled="true">
                <ChevronLeft className="size-4" /> {T.back}
              </span>
            )}
          </li>
          {items.map((it, i) =>
            it === "gap" ? (
              <li key={`g${i}`} aria-hidden className={cn(box, "text-muted-foreground")}>
                …
              </li>
            ) : (
              <li key={it}>
                {it === page ? (
                  <span aria-current="page" className={cn(box, "border-foreground bg-foreground font-bold text-background")}>
                    {n(it)}
                  </span>
                ) : (
                  <Link href={hrefFor(it)} className={cn(box, "text-foreground/85 hover:bg-muted hover:text-foreground")} aria-label={`${T.page} ${n(it)}`}>
                    {n(it)}
                  </Link>
                )}
              </li>
            ),
          )}
          <li>
            {more ? (
              <Link href={hrefFor(page + 1)} className={cn(step, "hover:bg-muted")} aria-label={T.next} rel="next">
                {T.forward} <ChevronRight className="size-4" />
              </Link>
            ) : (
              <span className={cn(step, "text-muted-foreground/50")} aria-disabled="true">
                {T.forward} <ChevronRight className="size-4" />
              </span>
            )}
          </li>
        </ol>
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
