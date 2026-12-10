/** Pure helpers for the media library (no database), shared by pages, actions and tests. */

export const MB = 1024 ** 2;
/** Storage R2 includes for free each month; the media page shows usage against it. */
export const R2_FREE_BYTES = 10 * 1024 ** 3;

export type StorageLevel = { bytes: number; limitBytes: number; pct: number; over: boolean };

/** Where stored bytes stand against the admin's alert (MB; 0 = never warn). */
export function storageLevel(bytes: number, alertMb: number): StorageLevel {
  const limitBytes = Math.max(0, alertMb) * MB;
  if (!limitBytes) return { bytes, limitBytes: 0, pct: 0, over: false };
  return { bytes, limitBytes, pct: Math.min(999, Math.round((bytes / limitBytes) * 100)), over: bytes >= limitBytes };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < MB) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / MB).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

/** The top folder of a key ("articles/2026/12/x.webp" → "articles"). */
export const folderOf = (key: string) => key.split("/")[0] ?? "misc";

/** Images the browser can crop and re-encode (animated GIF and SVG are left alone). */
export const CROPPABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export type CropBox = { x: number; y: number; w: number; h: number };

/**
 * Clamp a crop box (in image pixels) inside the image and to a minimum size; with `ratio`
 * (width / height) the height follows the width, shrinking both when it would overflow.
 */
export function clampCrop(b: CropBox, imgW: number, imgH: number, ratio: number | null, min = 16): CropBox {
  let w = Math.max(min, Math.min(b.w, imgW));
  let h = Math.max(min, Math.min(b.h, imgH));
  if (ratio) {
    h = w / ratio;
    if (h > imgH) {
      h = imgH;
      w = h * ratio;
    }
    if (w < min) {
      w = min;
      h = w / ratio;
    }
  }
  const x = Math.min(Math.max(0, b.x), imgW - w);
  const y = Math.min(Math.max(0, b.y), imgH - h);
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

/** The largest centred box of `ratio` that fits the image (null ratio = the whole image). */
export function initialCrop(imgW: number, imgH: number, ratio: number | null): CropBox {
  if (!ratio) return { x: 0, y: 0, w: imgW, h: imgH };
  let w = imgW;
  let h = w / ratio;
  if (h > imgH) {
    h = imgH;
    w = h * ratio;
  }
  return { x: Math.round((imgW - w) / 2), y: Math.round((imgH - h) / 2), w: Math.round(w), h: Math.round(h) };
}
