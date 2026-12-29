/*
 * Makes a photo of a page readable for the on-device reader (lib/browser/ocr.ts): grey, the paper's
 * own shade divided out (shadows, yellow light), then the contrast stretched. Pure, so it is tested.
 */

/** RGBA → grey. */
export function toGrey(rgba: Uint8ClampedArray | Uint8Array, n = rgba.length / 4): Uint8ClampedArray {
  const g = new Uint8ClampedArray(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 151 + rgba[j + 2] * 28) >> 8;
  return g;
}

/**
 * The page's own brightness at every point, from a coarse grid: in each square the bright part (the
 * paper between the letters), smoothed over its neighbours.
 */
function paper(g: Uint8ClampedArray, w: number, h: number, cell: number): { grid: Float32Array; gw: number; gh: number } {
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  const raw = new Float32Array(gw * gh);
  const hist = new Uint32Array(256);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      hist.fill(0);
      let n = 0;
      for (let j = y * cell; j < Math.min(h, (y + 1) * cell); j += 2) for (let i = x * cell; i < Math.min(w, (x + 1) * cell); i += 2, n++) hist[g[j * w + i]]++;
      let left = n * 0.15;
      let v = 255;
      while (v > 0 && (left -= hist[v]) > 0) v--;
      raw[y * gw + x] = Math.max(1, v);
    }
  const grid = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      let s = 0;
      let n = 0;
      for (let j = Math.max(0, y - 1); j <= Math.min(gh - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(gw - 1, x + 1); i++, n++) s += raw[j * gw + i];
      grid[y * gw + x] = s / n;
    }
  return { grid, gw, gh };
}

/** The paper's own shade divided out: every place as bright as if the light had been even. */
function evenly(g: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const cell = Math.max(16, Math.round(Math.max(w, h) / 40));
  const { grid, gw, gh } = paper(g, w, h, cell);
  const out = new Uint8ClampedArray(g.length);
  // Between the squares the shade runs evenly: first down, for a whole row at once, then along it.
  const row = new Float32Array(gw + 1);
  const at = new Uint16Array(w);
  const part = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const fx = Math.min(gw - 1, Math.max(0, x / cell - 0.5));
    at[x] = fx;
    part[x] = fx - at[x];
  }
  for (let y = 0; y < h; y++) {
    const fy = Math.min(gh - 1, Math.max(0, y / cell - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(gh - 1, y0 + 1);
    for (let i = 0; i < gw; i++) row[i] = grid[y0 * gw + i] + (grid[y1 * gw + i] - grid[y0 * gw + i]) * (fy - y0);
    row[gw] = row[gw - 1];
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const k = at[x];
      out[i] = (g[i] * 255) / (row[k] + (row[k + 1] - row[k]) * part[x]);
    }
  }
  return out;
}
/** The darkest 2% is ink: from there to nearly white is what gets stretched. */
function inkAndPaper(g: Uint8ClampedArray): { lo: number; k: number } {
  const hist = new Uint32Array(256);
  for (const v of g) hist[v]++;
  let left = g.length * 0.02;
  let lo = 0;
  while (lo < 200 && (left -= hist[lo]) > 0) lo++;
  const hi = 235;
  return { lo, k: 255 / Math.max(30, hi - lo) };
}

/** Even white paper, dark ink. */
export function cleanGrey(g: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const out = evenly(g, w, h);
  const { lo, k } = inkAndPaper(out);
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) * k;
  return out;
}

/** The same with its colours kept: yellow light and shadows go, a blue stamp stays blue. Changes `px`. */
export function cleanColour(px: Uint8ClampedArray, w: number, h: number): void {
  const n = w * h;
  const one = new Uint8ClampedArray(n);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < n; i++) one[i] = px[i * 4 + c];
    const even = evenly(one, w, h);
    for (let i = 0; i < n; i++) px[i * 4 + c] = even[i];
  }
  const { lo, k } = inkAndPaper(toGrey(px));
  for (let i = 0; i < n * 4; i++) if (i % 4 !== 3) px[i] = (px[i] - lo * 0.7) * (k * 0.92);
}

/** How sharp a grey picture is (spread of its edges): under about 60 the letters are too soft to read. */
export function sharpness(g: Uint8ClampedArray, w: number, h: number): number {
  let s = 0;
  let q = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y += 2)
    for (let x = 1; x < w - 1; x += 2, n++) {
      const i = y * w + x;
      const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
      s += l;
      q += l * l;
    }
  return n ? q / n - (s / n) ** 2 : 0;
}
