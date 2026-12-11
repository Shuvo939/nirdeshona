/*
 * Result sheets (merit list / full results) as A4 pages. The browser draws each page as HTML
 * and turns it into a PDF page, so Bangla text shapes correctly and nothing runs on the server.
 */

export type SheetColumn = { label: string; width: number; align?: "left" | "right" | "center" };
export type SheetPage = { index: number; total: number; rows: string[][]; first: boolean };

/** A4 portrait at 96 dpi. */
export const PAGE_W = 794;
export const PAGE_H = 1123;
/** Rows that fit under the full header on page 1, and under the short header after it. */
export const FIRST_ROWS = 22;
export const NEXT_ROWS = 26;

export function paginate(rows: string[][], first = FIRST_ROWS, next = NEXT_ROWS): SheetPage[] {
  const chunks: string[][][] = [rows.slice(0, first)];
  for (let i = first; i < rows.length; i += next) chunks.push(rows.slice(i, i + next));
  return chunks.map((r, index) => ({ index, total: chunks.length, rows: r, first: index === 0 }));
}

/** A safe file name from a title: letters (any script), digits and dashes. */
export function sheetFileName(title: string, suffix: string): string {
  const base = title
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "results"}-${suffix}`;
}
