/* Sizes and boxes for the photo worker (pure). */

/** Parts of the picture, 0 to 1. */
export type Box = { x: number; y: number; w: number; h: number };

/** The size a picture is cut out at: the short side about `side`, both sides in steps of 32, never very long. */
export function matteSize(w: number, h: number, side = 512): { w: number; h: number } {
  const k = Math.min(side / Math.min(w, h), (side * 2) / Math.max(w, h));
  const step = (v: number) => Math.max(64, Math.round((v * k) / 32) * 32);
  return { w: step(w), h: step(h) };
}

/** The face the photo is about: sure enough, and the biggest. `scores` are pairs (no face, face), `boxes` corners. */
export function bestFace(scores: ArrayLike<number>, boxes: ArrayLike<number>): Box | null {
  let best: Box | null = null;
  let most = 0;
  for (let i = 0; i < scores.length / 2; i++) {
    const p = scores[i * 2 + 1];
    if (p < 0.75) continue;
    const [x0, y0, x1, y1] = [0, 1, 2, 3].map((n) => Math.min(1, Math.max(0, boxes[i * 4 + n])));
    const size = (x1 - x0) * (y1 - y0) * p * p;
    if (size > most) {
      most = size;
      best = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
  }
  return best;
}
