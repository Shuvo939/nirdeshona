/*
 * Photo and signature resizer (pure parts; the canvas work is in components/tools/photo-resizer).
 * Online application forms in Bangladesh want exact pixel sizes and a file-size cap.
 */

export type Preset = { key: string; w: number; h: number; maxKb: number };

/** Common sizes. Always check the circular: forms change their rules. */
export const PRESETS: Preset[] = [
  { key: "jobPhoto", w: 300, h: 300, maxKb: 100 },
  { key: "jobSign", w: 300, h: 80, maxKb: 60 },
  { key: "passport", w: 450, h: 570, maxKb: 200 },
  { key: "visa", w: 600, h: 600, maxKb: 240 },
];

export type Fit = "crop" | "fit";

/**
 * Where to draw the source on the target canvas.
 * crop: fill the whole target, cutting the overflow evenly (photos);
 * fit: show everything, centred, the rest left as background (signatures).
 */
export function placement(srcW: number, srcH: number, w: number, h: number, fit: Fit) {
  const scale = fit === "crop" ? Math.max(w / srcW, h / srcH) : Math.min(w / srcW, h / srcH);
  const dw = srcW * scale;
  const dh = srcH * scale;
  return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
}

/**
 * The best JPEG quality that stays under maxBytes (binary search, 7 tries).
 * `encode` turns a quality (0–1) into a size in bytes.
 */
export async function bestQuality(encode: (q: number) => Promise<number>, maxBytes: number): Promise<{ quality: number; bytes: number; fits: boolean }> {
  let lo = 0.3;
  let hi = 0.95;
  const top = await encode(hi);
  if (top <= maxBytes) return { quality: hi, bytes: top, fits: true };
  let best: { quality: number; bytes: number } | null = null;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    const size = await encode(mid);
    if (size <= maxBytes) {
      best = { quality: mid, bytes: size };
      lo = mid;
    } else hi = mid;
  }
  if (best) return { ...best, fits: true };
  const low = await encode(lo);
  return { quality: lo, bytes: low, fits: low <= maxBytes };
}

export const clampSize = (v: number) => Math.max(16, Math.min(4000, Math.round(v) || 16));
