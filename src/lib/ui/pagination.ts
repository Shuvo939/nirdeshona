/* Which page numbers a pager shows (pure; tested). */

export type PageItem = number | "gap";

/**
 * Pages to show around `page`: always the first and last, `around` on each side, gaps as "gap".
 * With an unknown total (`pages` null, only `hasNext`), the list ends at page + 1 followed by a gap.
 */
export function pageItems(page: number, pages: number | null, hasNext = false, around = 1): PageItem[] {
  const last = pages ?? (hasNext ? page + 1 : page);
  const want = new Set<number>([1, last]);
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
