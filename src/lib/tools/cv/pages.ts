/*
 * Cutting a column into A4 pages. The browser measures every block (a heading, an entry, a point); this
 * decides which page each one stands on, so what is on the screen is exactly what is printed.
 */
export type Block = { /** Height with the space above it, in px. */ height: number; /** Space above that is dropped at the top of a page. */ above?: number; /** Stays with the block after it (a heading, the first line of an entry). */ keep?: boolean; /** Asked to begin a new page. */ fresh?: boolean };

/** Steps for bringing a document to one page less: space first, then the letters, never below what reads well. */
export const TIGHTER = [
  { gap: 85, size: 100 },
  { gap: 70, size: 100 },
  { gap: 70, size: 96 },
  { gap: 60, size: 93 },
  { gap: 60, size: 90 },
] as const;

/** For each page, the numbers of its blocks. `first`: the room on page one, `rest`: on the others. */
export function paginate(blocks: Block[], first: number, rest: number): number[][] {
  const pages: number[][] = [[]];
  let used = 0;
  let i = 0;
  while (i < blocks.length) {
    // Blocks that must stay together move as one.
    let end = i;
    while (blocks[end].keep && end + 1 < blocks.length) end++;
    const group = blocks.slice(i, end + 1);
    const tall = group.reduce((n, b) => n + b.height, 0);
    const page = pages[pages.length - 1];
    const room = pages.length === 1 ? first : rest;
    const top = page.length ? 0 : (group[0].above ?? 0);
    if (page.length && (group[0].fresh || used + tall > room + 0.5)) {
      pages.push([]);
      used = 0;
      continue;
    }
    // A group taller than a whole page is let go block by block.
    if (!page.length && tall - top > room && group.length > 1) {
      page.push(i);
      used += blocks[i].height - top;
      blocks = blocks.map((b, n) => (n >= i && n < end ? { ...b, keep: false } : b));
      i++;
      continue;
    }
    for (let n = i; n <= end; n++) page.push(n);
    used += tall - top;
    i = end + 1;
  }
  return pages;
}
