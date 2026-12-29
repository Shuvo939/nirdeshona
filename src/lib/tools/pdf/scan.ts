import { A4 } from "./model";

/*
 * A page photographed at a slant becomes a flat page (pure): its four corners are found, and what lies between
 * them is pulled straight. Points are parts of the photo's width and height.
 */
export type Pt = { x: number; y: number };
/** Top left, top right, bottom right, bottom left. */
export type Quad = [Pt, Pt, Pt, Pt];
export const FULL: Quad = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
/** When no page was found: a frame a little inside, so its corners can be taken hold of. */
export const INSIDE: Quad = [{ x: 0.06, y: 0.06 }, { x: 0.94, y: 0.06 }, { x: 0.94, y: 0.94 }, { x: 0.06, y: 0.94 }];

function blur(g: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(g.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      let n = 0;
      for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++, n++) s += g[j * w + i];
      out[y * w + x] = s / n;
    }
  return out;
}
/** Otsu: the brightness that parts the picture best into a dark and a light half, and how well it does (0 to 1). */
function parting(g: Uint8ClampedArray): { at: number; well: number } {
  const hist = new Float64Array(256);
  for (const v of g) hist[v]++;
  const all = hist.reduce((s, v, i) => s + v * i, 0);
  const mean = all / g.length;
  const spread = hist.reduce((s, v, i) => s + v * (i - mean) ** 2, 0) / g.length;
  let [n0, s0, best, at] = [0, 0, 0, 128];
  for (let i = 0; i < 255; i++) {
    n0 += hist[i];
    s0 += hist[i] * i;
    const n1 = g.length - n0;
    if (!n0 || !n1) continue;
    const between = ((n0 * n1) / g.length ** 2) * (s0 / n0 - (all - s0) / n1) ** 2;
    if (between > best) [best, at] = [between, i];
  }
  return { at, well: spread ? best / spread : 0 };
}
export const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
function hull(p: Pt[]): Pt[] {
  const s = [...p].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (q: Pt[]) => {
    const out: Pt[] = [];
    for (const v of q) {
      while (out.length > 1 && cross(out.at(-2)!, out.at(-1)!, v) <= 0) out.pop();
      out.push(v);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half(s.reverse())];
}
export const area = (p: readonly Pt[]) => Math.abs(p.reduce((s, a, i) => s + a.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * a.y, 0)) / 2;
function meet(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
  if (Math.abs(den) < 1e-9) return null;
  const [m, n] = [a.x * b.y - a.y * b.x, c.x * d.y - c.y * d.x];
  return { x: (m * (c.x - d.x) - (a.x - b.x) * n) / den, y: (m * (c.y - d.y) - (a.y - b.y) * n) / den };
}
/** Four sides round a shape: again and again the side whose loss adds least is left out and its neighbours are run on until they meet. */
function fourSides(shape: Pt[]): Pt[] | null {
  let p = shape;
  while (p.length > 4) {
    let best: { cost: number; next: Pt[] } | null = null;
    for (let i = 0; i < p.length; i++) {
      const [a, b, c, d] = [p[(i + p.length - 1) % p.length], p[i], p[(i + 1) % p.length], p[(i + 2) % p.length]];
      const m = meet(a, b, c, d);
      // They must meet beyond the side, not behind it.
      if (!m || cross(b, c, m) >= 0) continue;
      const cost = area([b, m, c]);
      if (!best || cost < best.cost) best = { cost, next: p.map((v, j) => (j === i ? m : v)).filter((_, j) => j !== (i + 1) % p.length) };
    }
    if (!best) return null;
    p = best.next;
  }
  return p.length === 4 ? p : null;
}
/**
 * Each side laid along the edge that is really there. `edge` gives, for a side, how far out (+) or in (-) the edge
 * lies at places along it.
 */
function alongEdge(four: Quad, edge: (a: Pt, u: Pt, len: number) => [number, number][]): Quad {
  const sides = four.map((a, i) => {
    const b = four[(i + 1) % 4];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    let kept = edge(a, u, len);
    if (kept.length < 10) return [a, b] as const;
    let [m, c] = [0, 0];
    // A straight line through them; what lies far off it (a finger, a curl) is left out the next time.
    for (let round = 0; round < 4; round++) {
      const n = kept.length;
      const [mt, md] = [kept.reduce((s, v) => s + v[0], 0) / n, kept.reduce((s, v) => s + v[1], 0) / n];
      m = kept.reduce((s, v) => s + (v[0] - mt) * (v[1] - md), 0) / (kept.reduce((s, v) => s + (v[0] - mt) ** 2, 0) || 1);
      c = md - m * mt;
      const far = (v: [number, number]) => Math.abs(v[1] - m * v[0] - c);
      const most = Math.max(0.5, kept.map(far).sort((x, y) => x - y)[Math.floor(n * 0.8)]);
      const next = kept.filter((v) => far(v) <= most);
      if (next.length < 10) break;
      kept = next;
    }
    const at = (t: number) => ({ x: a.x + u.x * t + u.y * (m * t + c), y: a.y + u.y * t - u.x * (m * t + c) });
    return [at(0), at(len)] as const;
  });
  const out = sides.map((s, i) => meet(...sides[(i + 3) % 4], ...s));
  return out.every((v) => v) ? (out as Quad) : four;
}
/**
 * The corners told from a small photo, set right on a larger one: across every side the place is looked for where
 * paper turns into desk. A hair inside it, so no thread of the desk comes along.
 */
export function sharpen(quad: Quad, g: Uint8ClampedArray, w: number, h: number): Quad {
  const reach = Math.round(Math.max(w, h) * 0.022);
  const see = (x: number, y: number) => g[Math.min(h - 1, Math.max(0, Math.round(y))) * w + Math.min(w - 1, Math.max(0, Math.round(x)))];
  const fine = alongEdge(quad.map((p) => ({ x: p.x * w, y: p.y * h })) as Quad, (a, u, len) => {
    const found: [number, number][] = [];
    for (let i = 0; i < 60; i++) {
      const t = len * (0.05 + (0.9 * i) / 59);
      // The light along a short line from inside to outside, each place a mean of three beside each other.
      const line = Array.from({ length: 2 * reach + 1 }, (_, j) => {
        const d = j - reach;
        let s = 0;
        for (let k = -2; k <= 2; k += 2) s += see(a.x + u.x * (t + k) + u.y * d, a.y + u.y * (t + k) - u.x * d);
        return s / 3;
      });
      let [drop, at] = [14, NaN];
      for (let j = 3; j < line.length - 3; j++) {
        const v = (line[j - 1] + line[j - 2] + line[j - 3] - line[j + 1] - line[j + 2] - line[j + 3]) / 3;
        if (v > drop) [drop, at] = [v, j - reach];
      }
      if (!Number.isNaN(at)) found.push([t, at - 1]);
    }
    return found;
  });
  const c = { x: fine.reduce((s, v) => s + v.x, 0) / 4, y: fine.reduce((s, v) => s + v.y, 0) / 4 };
  const hold = (v: number, m: number) => Math.min(1, Math.max(0, v / m));
  return fine.map((p) => ({ x: hold(c.x + (p.x - c.x) * 0.996, w), y: hold(c.y + (p.y - c.y) * 0.996, h) })) as Quad;
}
/** Starts at the top left and goes round with the clock. */
export function inOrder(p: readonly Pt[]): Quad {
  const c = { x: p.reduce((s, v) => s + v.x, 0) / 4, y: p.reduce((s, v) => s + v.y, 0) / 4 };
  const round = [...p].sort((a, b) => Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x));
  const first = round.reduce((m, v, i) => (v.x + v.y < round[m].x + round[m].y ? i : m), 0);
  return [0, 1, 2, 3].map((i) => round[(first + i) % 4]) as Quad;
}

/** The corners of the page on a small grey photo (about 300 pixels). Null when no page stands out from what lies round it. */
export function findPage(grey: Uint8ClampedArray, w: number, h: number): Quad | null {
  const g = blur(grey, w, h);
  const { at, well } = parting(g);
  if (well < 0.55) return null;
  // The biggest light patch. Letters are dark holes in it: they don't matter to its outline.
  const seen = new Uint8Array(g.length);
  const queue = new Int32Array(g.length);
  let page: Pt[] = [];
  let most = 0;
  for (let s = 0; s < g.length; s++) {
    if (seen[s] || g[s] <= at) continue;
    let [from, to] = [0, 0];
    queue[to++] = s;
    seen[s] = 1;
    while (from < to) {
      const q = queue[from++];
      const x = q % w;
      for (const r of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w])
        if (r >= 0 && r < g.length && !seen[r] && g[r] > at) {
          seen[r] = 1;
          queue[to++] = r;
        }
    }
    if (to <= most) continue;
    most = to;
    // Only the two ends of each row can lie on the outline.
    const [lo, hi] = [new Int32Array(h).fill(w), new Int32Array(h).fill(-1)];
    for (let i = 0; i < to; i++) {
      const [x, y] = [queue[i] % w, Math.floor(queue[i] / w)];
      lo[y] = Math.min(lo[y], x);
      hi[y] = Math.max(hi[y], x);
    }
    page = [];
    for (let y = 0; y < h; y++) if (hi[y] >= 0) page.push({ x: lo[y], y }, { x: hi[y] + 1, y }, { x: lo[y], y: y + 1 }, { x: hi[y] + 1, y: y + 1 });
  }
  if (page.length < 8) return null;
  const outline = hull(page);
  const four = fourSides(outline);
  if (!four) return null;
  const size = area(four);
  // A page fills its four sides, and is neither a scrap nor the whole photo.
  if (size < w * h * 0.12 || size > w * h * 0.985 || area(outline) < size * 0.88) return null;
  const hold = (v: number, m: number) => Math.min(1, Math.max(0, v / m));
  if (four.some((p) => p.x < -w * 0.06 || p.y < -h * 0.06 || p.x > w * 1.06 || p.y > h * 1.06)) return null;
  return inOrder(four.map((p) => ({ x: hold(p.x, w), y: hold(p.y, h) })));
}

/** The size of the flat page, `side` pixels at most. Close to A4 it is made A4: a slant hides the true shape a little. */
export function flatSize(q: Quad, w: number, h: number, side = 2000): { w: number; h: number } {
  const far = (a: Pt, b: Pt) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
  let W = Math.max(far(q[0], q[1]), far(q[3], q[2]));
  let H = Math.max(far(q[0], q[3]), far(q[1], q[2]));
  const a4 = A4.h / A4.w;
  const tall = H >= W;
  const ratio = tall ? H / W : W / H;
  if (Math.abs(ratio / a4 - 1) < 0.12) {
    if (tall) H = W * a4;
    else W = H * a4;
  }
  const k = Math.min(1, side / Math.max(W, H));
  return { w: Math.max(8, Math.round(W * k)), h: Math.max(8, Math.round(H * k)) };
}
/** The eight numbers that carry the unit square onto the four points. */
export function projection(q: readonly Pt[]): number[] {
  const [a, b, c, d] = q;
  const [dx1, dx2, dx3] = [b.x - c.x, d.x - c.x, a.x - b.x + c.x - d.x];
  const [dy1, dy2, dy3] = [b.y - c.y, d.y - c.y, a.y - b.y + c.y - d.y];
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const h = (dx1 * dy3 - dx3 * dy1) / den;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h];
}
export function through(m: number[], u: number, v: number): Pt {
  const z = m[6] * u + m[7] * v + 1;
  return { x: (m[0] * u + m[1] * v + m[2]) / z, y: (m[3] * u + m[4] * v + m[5]) / z };
}
/** What lies between the corners, pulled flat onto W×H pixels. */
export function flatten(px: Uint8ClampedArray, w: number, h: number, q: Quad, W: number, H: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(W * H * 4);
  const m = projection(q);
  for (let y = 0, o = 0; y < H; y++)
    for (let x = 0; x < W; x++, o += 4) {
      const [u, v] = [(x + 0.5) / W, (y + 0.5) / H];
      const z = m[6] * u + m[7] * v + 1;
      const sx = Math.min(w - 1.001, Math.max(0, ((m[0] * u + m[1] * v + m[2]) / z) * w - 0.5));
      const sy = Math.min(h - 1.001, Math.max(0, ((m[3] * u + m[4] * v + m[5]) / z) * h - 0.5));
      const [ix, iy] = [sx | 0, sy | 0];
      const [fx, fy] = [sx - ix, sy - iy];
      const i = (iy * w + ix) * 4;
      const j = i + w * 4;
      for (let c = 0; c < 3; c++) out[o + c] = (px[i + c] * (1 - fx) + px[i + 4 + c] * fx) * (1 - fy) + (px[j + c] * (1 - fx) + px[j + 4 + c] * fx) * fy;
      out[o + 3] = 255;
    }
  return out;
}
