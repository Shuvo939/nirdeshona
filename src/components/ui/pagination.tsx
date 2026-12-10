import { ChevronLeft, ChevronRight } from "lucide-react";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { pageItems, rangeOf } from "@/lib/ui/pagination";
import { cn } from "@/lib/utils";

import { PageJump } from "./page-jump";

const TEXT = {
  en: { nav: "Pages", prev: "Previous", next: "Next", page: "Page", of: "of", showing: "Showing {from}–{to} of {total}", jump: "Go to", go: "Go" },
  bn: { nav: "পাতা", prev: "আগের পাতা", next: "পরের পাতা", page: "পাতা", of: "/", showing: "{total}টির মধ্যে {from}–{to}", jump: "পাতা নম্বর", go: "যান" },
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
  const arrow = "grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card shadow-soft transition hover:bg-muted";
  const off = "grid size-10 shrink-0 place-items-center rounded-full border border-border/60 text-muted-foreground/40";

  return (
    <nav aria-label={T.nav} className={cn("mt-6 flex flex-col items-center gap-3", className)}>
      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={arrow} aria-label={T.prev} rel="prev">
            <ChevronLeft className="size-4" />
          </Link>
        ) : (
          <span className={off} aria-hidden>
            <ChevronLeft className="size-4" />
          </span>
        )}

        <span className="px-3 text-sm font-medium tabular-nums sm:hidden">
          {T.page} {n(page)}
          {pages !== null && ` ${T.of} ${n(pages)}`}
        </span>

        <ol className="hidden items-center gap-1 rounded-full border border-border bg-card p-1 shadow-soft sm:flex">
          {items.map((it, i) =>
            it === "gap" ? (
              <li key={`g${i}`} aria-hidden className="grid h-8 w-6 place-items-center text-sm text-muted-foreground">
                …
              </li>
            ) : (
              <li key={it}>
                {it === page ? (
                  <span aria-current="page" className="grid h-8 min-w-8 place-items-center rounded-full bg-foreground px-2.5 text-sm font-semibold tabular-nums text-background">
                    {n(it)}
                  </span>
                ) : (
                  <Link href={hrefFor(it)} className="grid h-8 min-w-8 place-items-center rounded-full px-2.5 text-sm tabular-nums text-foreground/80 transition hover:bg-muted hover:text-foreground">
                    {n(it)}
                  </Link>
                )}
              </li>
            ),
          )}
        </ol>

        {more ? (
          <Link href={hrefFor(page + 1)} className={arrow} aria-label={T.next} rel="next">
            <ChevronRight className="size-4" />
          </Link>
        ) : (
          <span className={off} aria-hidden>
            <ChevronRight className="size-4" />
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
