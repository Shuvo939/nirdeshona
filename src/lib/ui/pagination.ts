/* Which page numbers a pager shows (pure; tested). */

export type PageItem = number | "gap";

/**
 * Pages to show: the first and last `edges` pages, `around` on each side of `page`, gaps as "gap"
 * (edges 2, around 0 on page 5 of 10 → 1 2 … 5 … 9 10).
 * With an unknown total (`pages` null, only `hasNext`), the list ends at page + 1 followed by a gap.
 */
export function pageItems(page: number, pages: number | null, hasNext = false, around = 1, edges = 1): PageItem[] {
  const last = pages ?? (hasNext ? page + 1 : page);
  const want = new Set<number>();
  for (let i = 0; i < edges; i++) {
    if (1 + i <= last) want.add(1 + i);
    if (last - i >= 1) want.add(last - i);
  }
  for (let p = page - around; p <= page + around; p++) if (p >= 1 && p <= last) want.add(p);
  // Avoid a gap that hides a single page: show it instead.
  const sorted = [...want].sort((a, b) => a - b);
  const out: PageItem[] = [];
  for (const p of sorted) {
    const prev = out[out.length - 1];
    if (typeof prev === "number" && p - prev === 2) out.push(prev + 1);
    else if (typeof prev === "number" && p - prev > 2) out.push("gap");
    out.push(p);
  }
  if (pages === null && hasNext) out.push("gap");
  return out;
}

/** "21–40" for page 2 of 20 per page, clipped to the total. */
export function rangeOf(page: number, per: number, total: number): { from: number; to: number } {
  const from = total === 0 ? 0 : (page - 1) * per + 1;
  return { from, to: Math.min(total, page * per) };
}
