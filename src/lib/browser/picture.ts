/* A photo as a canvas: read, turned and cut in the browser, before it is read or sent. */

export type Box = { l: number; t: number; r: number; b: number };
export const WHOLE: Box = { l: 0, t: 0, r: 1, b: 1 };

/** Null when the file is not a picture this browser can read. */
export async function toCanvas(file: Blob): Promise<HTMLCanvasElement | null> {
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 2600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    const g = c.getContext("2d")!;
    // Transparent pictures (screenshots, drawings) get a white page behind them.
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return c;
  } catch {
    return null;
  }
}

/** A quarter turn clockwise. */
export function turned(c: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = c.height;
  out.height = c.width;
  const g = out.getContext("2d")!;
  g.translate(out.width, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(c, 0, 0);
  return out;
}

export function cut(canvas: HTMLCanvasElement, box: Box): HTMLCanvasElement {
  if (box === WHOLE) return canvas;
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(canvas.width * (box.r - box.l)));
  out.height = Math.max(1, Math.round(canvas.height * (box.b - box.t)));
  out.getContext("2d")!.drawImage(canvas, -Math.round(canvas.width * box.l), -Math.round(canvas.height * box.t));
  return out;
}

/** As a JPEG no longer than `max` on its long side. */
export function jpegOf(c: HTMLCanvasElement, max: number, quality: number): string {
  const k = Math.min(1, max / Math.max(c.width, c.height));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(c.width * k));
  out.height = Math.max(1, Math.round(c.height * k));
  out.getContext("2d")!.drawImage(c, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", quality);
}
