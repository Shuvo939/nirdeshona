import { cleanColour, cleanGrey, toGrey } from "@/lib/browser/clean-photo";
import { blank, openPhoto } from "@/lib/browser/photo-desk";
import { findPage, flatSize, flatten, INSIDE, sharpen, type Quad } from "@/lib/tools/pdf/scan";

/* Photos of pages made into flat, evenly lit pages, on the device. The sums are in lib/tools/pdf/scan.ts. */
export type Look = "colour" | "bw" | "own";
export type Shot = { name: string; big: HTMLCanvasElement; /** For looking at while the corners move. */ small: HTMLCanvasElement; url: string; quad: Quad; /** The page was told from the desk. */ found: boolean };

const fitted = (from: HTMLCanvasElement, side: number): HTMLCanvasElement => {
  const k = Math.min(1, side / Math.max(from.width, from.height));
  if (k === 1) return from;
  const [c, g] = blank(from.width * k, from.height * k);
  g.drawImage(from, 0, 0, c.width, c.height);
  return c;
};
const pixels = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);

export async function openShot(file: File): Promise<Shot> {
  const p = await openPhoto(file);
  const big = fitted(p.canvas, 2500);
  const small = fitted(big, 1100);
  const eye = fitted(small, 300);
  const quad = findPage(toGrey(pixels(eye).data), eye.width, eye.height);
  return { name: p.name, big, small, url: small.toDataURL("image/jpeg", 0.85), quad: quad ? sharpen(quad, toGrey(pixels(small).data), small.width, small.height) : INSIDE, found: !!quad };
}

/** The flat page. `turn` is clockwise. */
export function pageOf(from: HTMLCanvasElement, quad: Quad, look: Look, turn: number, side?: number): HTMLCanvasElement {
  const s = flatSize(quad, from.width, from.height, side);
  const px = flatten(pixels(from).data, from.width, from.height, quad, s.w, s.h);
  if (look === "colour") cleanColour(px, s.w, s.h);
  if (look === "bw") {
    const g = cleanGrey(toGrey(px), s.w, s.h);
    for (let i = 0; i < g.length; i++) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = g[i];
  }
  const [c, g] = blank(s.w, s.h);
  g.putImageData(new ImageData(px, s.w, s.h), 0, 0);
  if (!turn) return c;
  const lying = turn % 180 !== 0;
  const [out, o] = blank(lying ? s.h : s.w, lying ? s.w : s.h);
  o.translate(out.width / 2, out.height / 2);
  o.rotate((turn * Math.PI) / 180);
  o.drawImage(c, -s.w / 2, -s.h / 2);
  return out;
}
export async function pageFile(shot: Shot, look: Look, turn: number): Promise<File> {
  const c = pageOf(shot.big, shot.quad, look, turn);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", 0.88));
  return new File([blob], `${shot.name}.jpg`, { type: "image/jpeg" });
}
