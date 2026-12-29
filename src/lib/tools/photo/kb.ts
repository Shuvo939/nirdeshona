/*
 * Files of an exact size (pure). A KB is counted as 1000 bytes: a form that counts 1024 is satisfied too.
 */
export const KB = 1000;

export type Fitted = { quality: number; scale: number; bytes: number; fits: boolean };

/**
 * The best picture under `max` bytes. `encode` gives the size at a quality (0 to 1) and a scale of the sides.
 * Quality goes down first; only when `shrink` allows it do the sides follow, and never below a tenth.
 */
export async function bestUnder(encode: (quality: number, scale: number) => Promise<number>, max: number, shrink = false): Promise<Fitted> {
  const HIGH = 0.95;
  const LOW = shrink ? 0.55 : 0.2;
  let scale = 1;
  for (let round = 0; ; round++) {
    const top = await encode(HIGH, scale);
    if (top <= max) return { quality: HIGH, scale, bytes: top, fits: true };
    const low = await encode(LOW, scale);
    if (low <= max) {
      let [lo, hi, bytes] = [LOW, HIGH, low];
      for (let i = 0; i < 6; i++) {
        const mid = (lo + hi) / 2;
        const size = await encode(mid, scale);
        if (size <= max) [lo, bytes] = [mid, size];
        else hi = mid;
      }
      return { quality: lo, scale, bytes, fits: true };
    }
    if (!shrink || scale <= 0.1 || round > 8) return { quality: LOW, scale, bytes: low, fits: false };
    // Size goes with the area: straight to about the right scale.
    scale = Math.max(0.1, scale * Math.min(0.9, Math.sqrt(max / low) * 0.97));
  }
}

/** Writes "300 dots an inch" into a JPEG, which some forms and every photo shop read. */
export function setDpi(jpeg: Uint8Array<ArrayBuffer>, dpi: number): Uint8Array<ArrayBuffer> {
  // SOI, then a JFIF block: "JFIF\0" at byte 6, the unit at 13, the two densities after it.
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || jpeg[2] !== 0xff || jpeg[3] !== 0xe0 || String.fromCharCode(...jpeg.slice(6, 10)) !== "JFIF") return jpeg;
  const out = jpeg.slice();
  out.set([1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255], 13);
  return out;
}

/** A form may refuse a file that is too small: a comment inside the JPEG makes it long enough, the picture stays as it is. */
export function padTo(jpeg: Uint8Array<ArrayBuffer>, min: number): Uint8Array<ArrayBuffer> {
  if (jpeg.length >= min || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const blocks: Uint8Array[] = [];
  for (let left = min - jpeg.length; left > 0; ) {
    const body = Math.min(65_000, Math.max(1, left - 4));
    const b = new Uint8Array(body + 4).fill(32);
    b.set([0xff, 0xfe, (body + 2) >> 8, (body + 2) & 255]);
    blocks.push(b);
    left -= b.length;
  }
  const out = new Uint8Array(jpeg.length + blocks.reduce((n, b) => n + b.length, 0));
  // After the first block, which has to stay first.
  const first = jpeg[2] === 0xff && jpeg[3] >= 0xe0 && jpeg[3] <= 0xef ? 4 + (jpeg[4] << 8) + jpeg[5] : 2;
  out.set(jpeg.subarray(0, first));
  let at = first;
  for (const b of blocks) {
    out.set(b, at);
    at += b.length;
  }
  out.set(jpeg.subarray(first), at);
  return out;
}
