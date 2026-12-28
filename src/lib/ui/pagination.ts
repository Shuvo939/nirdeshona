/* Which page numbers a pager shows (pure; tested). */

export type PageItem = number | "gap";

/**
 * Pages to show: the first and last `edges` pages, `around` on each side of `page`, gaps as "gap"
 * (edges 2, around 0 on page 5 of 9: 1 2 … 5 … 8 9).
 */
export function pageItems(page: number, pages: number, around = 1, edges = 1): PageItem[] {
  const want = new Set<number>();
  for (let i = 0; i < edges; i++) {
    if (1 + i <= pages) want.add(1 + i);
    if (pages - i >= 1) want.add(pages - i);
  }
  for (let p = page - around; p <= page + around; p++) if (p >= 1 && p <= pages) want.add(p);
  const out: PageItem[] = [];
  for (const p of [...want].sort((a, b) => a - b)) {
    const prev = out[out.length - 1];
    // Never a gap that hides a single page: show it instead.
    if (typeof prev === "number" && p - prev === 2) out.push(prev + 1);
    else if (typeof prev === "number" && p - prev > 2) out.push("gap");
    out.push(p);
  }
  return out;
}
