/*
 * Making a PDF lighter (pure): almost all the weight of a heavy one is its photos. Which step of smaller and
 * coarser photos brings it under a limit is guessed from a few of them, so not every step has to be made.
 */
export type Step = { /** Longest side of a photo, in pixels. */ side: number; q: number };
export const STEPS: Step[] = [
  { side: 2400, q: 0.82 },
  { side: 1800, q: 0.74 },
  { side: 1500, q: 0.64 },
  { side: 1200, q: 0.55 },
  { side: 950, q: 0.46 },
  { side: 720, q: 0.38 },
];
/** The first step that should fit; `ratios`: the weight of the tried photos at each step as a part of what it was. */
export function firstStep(total: number, photos: number, ratios: number[], limit: number): number {
  const rest = total - photos;
  const i = ratios.findIndex((r) => rest + photos * Math.min(1, r) <= limit);
  return i < 0 ? ratios.length - 1 : i;
}

/** Undoes the PNG-like filters some PDFs keep before their photos are packed (Predictor 10 to 15). Null when it doesn't add up. */
export function unfilter(data: Uint8Array, w: number, h: number, colours: number): Uint8Array | null {
  const row = w * colours;
  if (data.length < h * (row + 1)) return null;
  const out = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) {
    const kind = data[y * (row + 1)];
    const at = y * (row + 1) + 1;
    for (let x = 0; x < row; x++) {
      const a = x >= colours ? out[y * row + x - colours] : 0;
      const b = y ? out[(y - 1) * row + x] : 0;
      const c = x >= colours && y ? out[(y - 1) * row + x - colours] : 0;
      let add = 0;
      if (kind === 1) add = a;
      else if (kind === 2) add = b;
      else if (kind === 3) add = (a + b) >> 1;
      else if (kind === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (kind !== 0) return null;
      out[y * row + x] = data[at + x] + add;
    }
  }
  return out;
}
/** Plain pixels, one or three colours each, as a canvas wants them. Null when there are too few. */
export function toRgba(data: Uint8Array, w: number, h: number, colours: 1 | 3): Uint8ClampedArray<ArrayBuffer> | null {
  if (data.length < w * h * colours) return null;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    const k = i * colours;
    out[j] = data[k];
    out[j + 1] = data[k + (colours === 3 ? 1 : 0)];
    out[j + 2] = data[k + (colours === 3 ? 2 : 0)];
    out[j + 3] = 255;
  }
  return out;
}
