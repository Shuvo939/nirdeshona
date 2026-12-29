/*
 * From the small mask the model gives to a clean edge at the photo's own size (pure): the mask follows the
 * photo's real edges (a fast guided filter), and what shows of the old background through the hair is taken
 * out, so a light wall leaves no pale line on a blue one.
 */

/** Mean over a square of side 2r+1, in one pass each way. */
export function boxMean(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const mid = new Float32Array(a.length);
  const out = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    let sum = 0;
    let n = 0;
    for (let x = 0; x < Math.min(r, w); x++) { sum += a[y * w + x]; n++; }
    for (let x = 0; x < w; x++) {
      if (x + r < w) { sum += a[y * w + x + r]; n++; }
      if (x - r - 1 >= 0) { sum -= a[y * w + x - r - 1]; n--; }
      mid[y * w + x] = sum / n;
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    let n = 0;
    for (let y = 0; y < Math.min(r, h); y++) { sum += mid[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      if (y + r < h) { sum += mid[(y + r) * w + x]; n++; }
      if (y - r - 1 >= 0) { sum -= mid[(y - r - 1) * w + x]; n--; }
      out[y * w + x] = sum / n;
    }
  }
  return out;
}

const mul = (a: Float32Array, b: Float32Array) => a.map((v, i) => v * b[i]);

/** How the mask depends on brightness round every point: mask = k · grey + b. */
export function guide(grey: Float32Array, mask: Float32Array, w: number, h: number, r = 3, eps = 1e-4): { k: Float32Array; b: Float32Array } {
  const mg = boxMean(grey, w, h, r);
  const mm = boxMean(mask, w, h, r);
  const gg = boxMean(mul(grey, grey), w, h, r);
  const gm = boxMean(mul(grey, mask), w, h, r);
  const k = gm.map((v, i) => (v - mg[i] * mm[i]) / (gg[i] - mg[i] * mg[i] + eps));
  const b = mm.map((v, i) => v - k[i] * mg[i]);
  return { k: boxMean(k, w, h, r), b: boxMean(b, w, h, r) };
}

/** Reads a small grid at the place of a pixel of the big picture. */
export function sampler(a: Float32Array, w: number, h: number, W: number, H: number) {
  const sx = w / W;
  const sy = h / H;
  return (X: number, Y: number) => {
    const x = Math.min(w - 1, Math.max(0, (X + 0.5) * sx - 0.5));
    const y = Math.min(h - 1, Math.max(0, (Y + 0.5) * sy - 0.5));
    const x0 = x | 0;
    const y0 = y | 0;
    const x1 = Math.min(w - 1, x0 + 1);
    const y1 = Math.min(h - 1, y0 + 1);
    const fx = x - x0;
    const fy = y - y0;
    return (a[y0 * w + x0] * (1 - fx) + a[y0 * w + x1] * fx) * (1 - fy) + (a[y1 * w + x0] * (1 - fx) + a[y1 * w + x1] * fx) * fy;
  };
}

const greyOf = (px: ArrayLike<number>, i: number) => (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) / 255;

/**
 * Cuts the person out of `big` in place: its fourth channel becomes the mask, and the colours at the edge
 * lose the old background. `small` is the same picture at the mask's size.
 */
export function cutOut(big: Uint8ClampedArray, W: number, H: number, small: ArrayLike<number>, alpha: ArrayLike<number>, w: number, h: number): void {
  const n = w * h;
  const grey = new Float32Array(n);
  const mask = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    grey[i] = greyOf(small, i * 4);
    mask[i] = alpha[i] / 255;
  }
  const g = guide(grey, mask, w, h);
  const K = sampler(g.k, w, h, W, H);
  const B = sampler(g.b, w, h, W, H);
  const M = sampler(mask, w, h, W, H);

  // The colour of what is surely person, and surely background, near every point.
  const r = Math.max(6, Math.round(Math.min(w, h) / 40));
  const fg = mask.map((m) => (m > 0.95 ? 1 : 0));
  const bg = mask.map((m) => (m < 0.05 ? 1 : 0));
  const near = [fg, bg].map((sure) => {
    const total = boxMean(sure, w, h, r);
    const colours = [0, 1, 2].map((c) => {
      const v = boxMean(sure.map((s, i) => s * small[i * 4 + c]), w, h, r);
      return sampler(v, w, h, W, H);
    });
    return { total: sampler(total, w, h, W, H), colours };
  });

  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const rough = M(x, y);
      if (rough < 0.004 || rough > 0.996) {
        big[i + 3] = rough < 0.5 ? 0 : 255;
        continue;
      }
      const fine = Math.min(1, Math.max(0, K(x, y) * greyOf(big, i) + B(x, y)));
      // A little firmer at both ends: no haze over the background, no holes in the person.
      const a = Math.min(1, Math.max(0, (Math.min(1, Math.max(0, 0.7 * fine + 0.3 * rough)) - 0.06) / 0.88));
      big[i + 3] = Math.round(a * 255);
      if (a <= 0.02 || a >= 0.98) continue;
      const tb = near[1].total(x, y);
      const tf = near[0].total(x, y);
      if (tb < 0.01) continue;
      for (let c = 0; c < 3; c++) {
        const back = near[1].colours[c](x, y) / tb;
        const own = Math.min(255, Math.max(0, (big[i + c] - (1 - a) * back) / Math.max(a, 0.15)));
        const body = tf > 0.01 ? near[0].colours[c](x, y) / tf : own;
        // The thinner the hair, the less its own pixel says about its colour.
        big[i + c] = own * a + body * (1 - a);
      }
    }
}

/**
 * Takes away what the model left standing beside the person: a flag, a chair. Anything clearly seen that is not
 * joined to the biggest shape and is under a seventh of it goes, with the soft edge round it.
 */
export function onlyPeople(a: Float32Array, w: number, h: number): void {
  const label = new Int32Array(w * h);
  const queue = new Int32Array(w * h);
  const size = [0];
  /** Spreads over the neighbours that are at least `least` clear, giving each the label of where it came from. */
  const spread = (from: number, to: number, least: number) => {
    let end = to;
    for (let i = from; i < end; i++) {
      const p = queue[i];
      const x = p % w;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= a.length || label[q] || a[q] <= least) continue;
        label[q] = label[p];
        queue[end++] = q;
      }
    }
    return end;
  };
  let end = 0;
  for (let p = 0; p < a.length; p++) {
    if (label[p] || a[p] <= 0.4) continue;
    label[p] = size.length;
    queue[end] = p;
    const next = spread(end, end + 1, 0.4);
    size.push(next - end);
    end = next;
  }
  const least = Math.max(...size.slice(0, 20_000)) / 7;
  spread(0, end, 0);
  for (let p = 0; p < a.length; p++) if (size[label[p]] < least) a[p] = 0;
}
