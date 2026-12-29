import { cleanGrey, toGrey } from "@/lib/browser/clean-photo";

/*
 * A signature on paper becomes ink on nothing (pure): shadows and the paper's own shade go, the strokes stay
 * with their soft edges, and what lies round them is cut away.
 */
export type Ink = "own" | "black" | "blue";
export const INKS: Record<Exclude<Ink, "own">, [number, number, number]> = { black: [12, 12, 14], blue: [20, 46, 150] };

/** `strength` 0 to 100: how faint a mark still counts as ink. Changes `px` in place; the fourth channel is the ink. */
export function inkOnly(px: Uint8ClampedArray, w: number, h: number, ink: Ink, strength = 50): void {
  const clean = cleanGrey(toGrey(px), w, h);
  // Marks lighter than this are paper.
  const paper = 110 + strength * 1.2;
  const full = paper * 0.45;
  for (let i = 0; i < clean.length; i++) {
    const a = Math.min(1, Math.max(0, (paper - clean[i]) / (paper - full)));
    const j = i * 4;
    if (ink !== "own") [px[j], px[j + 1], px[j + 2]] = INKS[ink];
    px[j + 3] = a * 255;
  }
}

/** The box round the ink, a little wider; specks of dirt do not count. Null when there is none. */
export function inkBox(px: Uint8ClampedArray, w: number, h: number): { x: number; y: number; w: number; h: number } | null {
  const rows = new Uint32Array(h);
  const cols = new Uint32Array(w);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > 110) {
        rows[y]++;
        cols[x]++;
      }
  const least = Math.max(1, Math.round(Math.max(w, h) / 500));
  const ends = (a: Uint32Array) => {
    let from = 0;
    let to = a.length - 1;
    while (from < to && a[from] < least) from++;
    while (to > from && a[to] < least) to--;
    return [from, to];
  };
  const [y0, y1] = ends(rows);
  const [x0, x1] = ends(cols);
  if (x1 - x0 < 8 || y1 - y0 < 4) return null;
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03) + 2;
  const x = Math.max(0, x0 - m);
  const y = Math.max(0, y0 - m);
  return { x, y, w: Math.min(w, x1 + m + 1) - x, h: Math.min(h, y1 + m + 1) - y };
}
