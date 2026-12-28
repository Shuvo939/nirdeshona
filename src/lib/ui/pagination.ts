/* Which page numbers a pager shows (pure; tested). */

export type PageItem = number | "gap";

/**
 * Pages to show. Up to `all` pages: every one. More: the first and last two, `around` on each side of `page`, and
 * three together at the end one stands at; gaps as "gap" (page 5 of 9: 1 2 … 5 … 8 9; page 1 of 9: 1 2 3 … 8 9).
 */
export function pageItems(page: number, pages: number, { all = 6, around = 0 }: { all?: number; around?: number } = {}): PageItem[] {
  const every = Array.from({ length: pages }, (_, i) => i + 1);
  if (pages <= all) return every;
  const from = page <= 2 ? 1 : page - around;
  const to = page >= pages - 1 ? pages : page + around;
  const want = every.filter((p) => p <= 2 || p > pages - 2 || (p >= from && p <= to) || (page <= 2 && p === 3) || (page >= pages - 1 && p === pages - 2));
  const out: PageItem[] = [];
  for (const p of want) {
    const prev = out[out.length - 1];
    // Never a gap that hides a single page: show it instead.
    if (typeof prev === "number" && p - prev === 2) out.push(prev + 1);
    else if (typeof prev === "number" && p - prev > 2) out.push("gap");
    out.push(p);
  }
  return out;
}
