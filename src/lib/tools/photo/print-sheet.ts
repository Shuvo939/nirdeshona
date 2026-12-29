/* Passport photos on one sheet of paper (pure, in mm). */
export type Paper = { key: "a4" | "r4" | "r3"; w: number; h: number };
export const PAPERS: Paper[] = [
  { key: "a4", w: 210, h: 297 },
  { key: "r4", w: 102, h: 152 },
  { key: "r3", w: 89, h: 127 },
];
export type Spot = { x: number; y: number };
export type Layout = { paper: Paper; /** The paper lying on its side. */ wide: boolean; w: number; h: number; most: number; spots: Spot[] };

/** Room at the edge no printer reaches, and between two photos for the scissors. */
const EDGE = 4;
const GAP = 2;

function grid(W: number, H: number, w: number, h: number) {
  const cols = Math.floor((W - 2 * EDGE + GAP) / (w + GAP));
  const rows = Math.floor((H - 2 * EDGE + GAP) / (h + GAP));
  return { cols, rows, n: Math.max(0, cols) * Math.max(0, rows) };
}

/** Up to `count` photos, in full rows from the top, on the side of the paper that holds more. */
export function layout(paper: Paper, [w, h]: readonly [number, number], count = Infinity): Layout {
  const up = grid(paper.w, paper.h, w, h);
  const side = grid(paper.h, paper.w, w, h);
  const wide = side.n > up.n;
  const g = wide ? side : up;
  const [W, H] = wide ? [paper.h, paper.w] : [paper.w, paper.h];
  const n = Math.min(count, g.n);
  const cols = Math.min(g.cols, n);
  const left = (W - (cols * w + (cols - 1) * GAP)) / 2;
  const spots = Array.from({ length: n }, (_, i) => ({ x: left + (i % g.cols) * (w + GAP), y: EDGE + Math.floor(i / g.cols) * (h + GAP) }));
  return { paper, wide, w: W, h: H, most: g.n, spots };
}
