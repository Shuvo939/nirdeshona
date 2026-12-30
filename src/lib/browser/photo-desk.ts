import { bestUnder, KB, padTo, setDpi } from "@/lib/tools/photo/kb";
import type { PhotoAsk, PhotoDone, PhotoReply } from "@/lib/tools/photo/protocol";
import { inkBox, inkOnly, type Ink } from "@/lib/tools/photo/ink";
import { place, type Size, type View } from "@/lib/tools/photo/view";

/*
 * What every photo tool does with pictures in the browser: opening (HEIC too), drawing a view sharply,
 * making a file of an exact size, and keeping the photo at hand. No picture leaves the device.
 */

/* ---- the worker, started when it is first needed */
let worker: Worker | null = null;
let last = 0;
let idle = 0;
const waiting = new Map<number, { ok: (r: never) => void; no: (e: Error) => void }>();

function start(): Worker {
  if (worker) return worker;
  worker = new Worker("/vendor/photo/worker.js", { type: "module" });
  worker.onmessage = ({ data }: MessageEvent<PhotoReply>) => {
    const w = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.ok) w?.ok(data as never);
    else w?.no(new Error(data.error));
    rest();
  };
  worker.onerror = () => stop("worker");
  return worker;
}
function stop(why: string) {
  worker?.terminate();
  worker = null;
  for (const w of waiting.values()) w.no(new Error(why));
  waiting.clear();
}
/** Its memory (over 100 MB) goes back once nobody has asked for a while. */
function rest() {
  window.clearTimeout(idle);
  if (!waiting.size) idle = window.setTimeout(() => stop("idle"), 60_000);
}
type AskOf<Op> = Omit<Extract<PhotoAsk, { op: Op }>, "id">;
function ask<Op extends "cut" | "face" | "heic">(m: { op: Op } & (Op extends "heic" ? { file: ArrayBuffer } : { image: ImageBitmap }), move: Transferable[]): Promise<PhotoDone<Op>> {
  window.clearTimeout(idle);
  const id = ++last;
  return new Promise((ok, no) => {
    waiting.set(id, { ok, no });
    start().postMessage({ ...(m as unknown as AskOf<Op>), id }, move);
  });
}

/** The person without the background, at the photo's own size. Null when nobody was found. */
export async function cutPerson(src: HTMLCanvasElement): Promise<HTMLCanvasElement | null> {
  const image = await createImageBitmap(src);
  const { bitmap, part } = await ask({ op: "cut", image }, [image]);
  if (part < 0.02) return null;
  return canvasOf(bitmap, bitmap.width, bitmap.height);
}
export async function findFace(src: HTMLCanvasElement) {
  const image = await createImageBitmap(src);
  return (await ask({ op: "face", image }, [image])).face;
}

/* ---- pictures */
export function blank(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  return [c, g];
}
function canvasOf(img: ImageBitmap, w: number, h: number): HTMLCanvasElement {
  const [c, g] = blank(w, h);
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c;
}

/** The longest side a photo is worked on at: more only fills a phone's memory. */
const LONGEST = 3600;
export type Photo = { name: string; bytes: number; /** The size it came in. */ from: Size; canvas: HTMLCanvasElement; file: Blob };

export const isHeic = (f: File) => /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
export const isPhoto = (f: File) => f.type.startsWith("image/") || isHeic(f);
/** What a file field lets people choose. */
export const PHOTO_TYPES = "image/*,.heic,.heif";

/** Throws when the file is not a picture this browser, or our HEIC reader, can open. */
export async function openPhoto(file: File): Promise<Photo> {
  if (!isPhoto(file)) throw new Error("type");
  let img: ImageBitmap;
  try {
    img = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (e) {
    if (!isHeic(file)) throw e;
    const buf = await file.arrayBuffer();
    img = (await ask({ op: "heic", file: buf }, [buf])).bitmap;
  }
  const from = { w: img.width, h: img.height };
  const k = Math.min(1, LONGEST / Math.max(from.w, from.h));
  return { name: file.name.replace(/\.[^.]+$/, "") || "photo", bytes: file.size, from, canvas: canvasOf(img, from.w * k, from.h * k), file };
}

/** The picture at its own size, half, a quarter …: drawing small from the nearest one keeps edges sharp and even. */
export type Levels = HTMLCanvasElement[];
export function levelsOf(c: HTMLCanvasElement): Levels {
  const out = [c];
  while (Math.min(out.at(-1)!.width, out.at(-1)!.height) > 300) {
    const from = out.at(-1)!;
    const [half, g] = blank(from.width / 2, from.height / 2);
    g.drawImage(from, 0, 0, half.width, half.height);
    out.push(half);
  }
  return out;
}

export type Look = { /** Behind the photo; null: nothing. */ fill: string | null; /** -50 to 50. */ light: number; contrast: number; /** How strong the colours are, -50 (grey) to 50. */ colour?: number };
const plain = (l: Look) => !l.light && !l.contrast && !l.colour;
/** One table for all three colours: light and contrast change, never the hue of a skin. */
export function lightTable(light: number, contrast: number): Uint8ClampedArray {
  const gamma = Math.pow(2, -light / 50);
  const k = Math.pow(2, contrast / 50);
  return Uint8ClampedArray.from({ length: 256 }, (_, i) => ((Math.pow(i / 255, gamma) - 0.5) * k + 0.5) * 255);
}

/** Draws the view into a canvas of `size` pixels. */
export function drawView(levels: Levels, view: View, size: Size, look: Look, to?: HTMLCanvasElement): HTMLCanvasElement {
  const full = { w: levels[0].width, h: levels[0].height };
  const [layer, g] = blank(size.w, size.h);
  const wide = view.turn % 2 ? full.h : full.w;
  const shrink = (view.span * wide) / size.w;
  const level = levels[Math.min(levels.length - 1, Math.max(0, Math.floor(Math.log2(Math.max(1, shrink)))))];
  place(g, view, full, size);
  g.drawImage(level, 0, 0, full.w, full.h);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (!plain(look)) {
    const t = lightTable(look.light, look.contrast);
    const img = g.getImageData(0, 0, layer.width, layer.height);
    const k = 1 + (look.colour ?? 0) / 50;
    const px = img.data;
    for (let i = 0; i < px.length; i += 4) {
      for (let c = 0; c < 3; c++) px[i + c] = t[px[i + c]];
      if (k === 1) continue;
      const grey = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      for (let c = 0; c < 3; c++) px[i + c] = grey + (px[i + c] - grey) * k;
    }
    g.putImageData(img, 0, 0);
  }
  if (!look.fill && !to) return layer;
  const out = to ?? document.createElement("canvas");
  out.width = layer.width;
  out.height = layer.height;
  const o = out.getContext("2d")!;
  if (look.fill) {
    o.fillStyle = look.fill;
    o.fillRect(0, 0, out.width, out.height);
  }
  o.drawImage(layer, 0, 0);
  return out;
}

/** A phone photo of a signature is plenty at this size. */
const INK_SIDE = 1800;
/** Only the ink of a signature on paper, cut close. Null when there is none. */
export function inkCanvas(src: HTMLCanvasElement, ink: Ink, strength: number): HTMLCanvasElement | null {
  const k = Math.min(1, INK_SIDE / Math.max(src.width, src.height));
  const [c, g] = blank(src.width * k, src.height * k);
  g.drawImage(src, 0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height);
  inkOnly(img.data, c.width, c.height, ink, strength);
  g.putImageData(img, 0, 0);
  return cutToInk(c);
}
export function cutToInk(c: HTMLCanvasElement): HTMLCanvasElement | null {
  const b = inkBox(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  if (!b) return null;
  const [out, o] = blank(b.w, b.h);
  o.drawImage(c, -b.x, -b.y);
  return out;
}

/* ---- a person cut out, put right by hand */
export type Stroke = { keep: boolean; /** Half its width, in pixels of the photo. */ r: number; at: [number, number][] };
/** The brush on top of the cut: rubbed out, or brought back from the photo itself. */
export function mend(cut: HTMLCanvasElement, photo: HTMLCanvasElement, strokes: Stroke[]): HTMLCanvasElement {
  if (!strokes.length) return cut;
  const [c, g] = blank(cut.width, cut.height);
  g.drawImage(cut, 0, 0);
  g.lineCap = g.lineJoin = "round";
  const own = g.createPattern(photo, "no-repeat")!;
  for (const s of strokes) {
    g.globalCompositeOperation = s.keep ? "source-over" : "destination-out";
    g.strokeStyle = s.keep ? own : "#000";
    g.lineWidth = s.r * 2;
    g.beginPath();
    g.moveTo(...s.at[0]);
    for (const p of s.at.slice(1)) g.lineTo(...p);
    if (s.at.length === 1) g.lineTo(s.at[0][0] + 0.01, s.at[0][1]);
    g.stroke();
  }
  return c;
}

/* ---- files */
export type FileType = "jpg" | "png" | "webp";
export const MIME: Record<FileType, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const toBlob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), type, q));

export type Made = { blob: Blob; type: FileType; w: number; h: number; fits: boolean };
/**
 * The file as asked: under `maxKb`, over `minKb`. With `shrink` the sides may get smaller to fit.
 * A browser that can't write WebP gives a JPG instead, and says so in `type`.
 */
export async function makeFile(draw: (size: Size) => HTMLCanvasElement, size: Size, o: { type: FileType; maxKb?: number | null; minKb?: number | null; shrink?: boolean; dpi?: number }): Promise<Made> {
  const max = o.maxKb ? o.maxKb * KB : Infinity;
  const made = new Map<number, HTMLCanvasElement>();
  const at = (scale: number) => {
    let c = made.get(scale);
    if (!c) made.set(scale, (c = draw({ w: Math.max(1, Math.round(size.w * scale)), h: Math.max(1, Math.round(size.h * scale)) })));
    return c;
  };
  if (o.type === "png") {
    let scale = 1;
    let blob = await toBlob(at(1), MIME.png);
    for (let i = 0; o.shrink && blob.size > max && i < 8 && scale > 0.1; i++) {
      scale *= Math.min(0.9, Math.sqrt(max / blob.size) * 0.97);
      blob = await toBlob(at(scale), MIME.png);
    }
    return { blob, type: "png", w: at(scale).width, h: at(scale).height, fits: blob.size <= max };
  }
  let type: FileType = o.type;
  if (type === "webp" && (await toBlob(at(1), MIME.webp, 0.5)).type !== MIME.webp) type = "jpg";
  let kept: { key: string; blob: Blob } | null = null;
  const encode = async (q: number, s: number) => {
    const blob = await toBlob(at(s), MIME[type], q);
    kept = { key: `${q}|${s}`, blob };
    return blob.size;
  };
  const best = o.maxKb ? await bestUnder(encode, max, o.shrink) : { quality: 0.92, scale: 1, fits: true };
  const last = kept as { key: string; blob: Blob } | null;
  let blob = last?.key === `${best.quality}|${best.scale}` ? last.blob : await toBlob(at(best.scale), MIME[type], best.quality);
  if (type === "jpg") {
    let bytes = setDpi(new Uint8Array(await blob.arrayBuffer()), o.dpi ?? 300);
    if (o.minKb) bytes = padTo(bytes, o.minKb * 1024);
    blob = new Blob([bytes], { type: MIME.jpg });
  }
  return { blob, type, w: at(best.scale).width, h: at(best.scale).height, fits: best.fits };
}

/* ---- the photo last worked on, on this device only: a day, or as long as the work it belongs to needs it */
const DAY = 24 * 3600 * 1000;
export type Kept<S> = { file: Blob; name: string; state: S; at: number };
async function store<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("nd-photo", 1);
    r.onupgradeneeded = () => void r.result.createObjectStore("last");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.onblocked = () => no(new Error("blocked"));
  });
  try {
    return await new Promise<T>((ok, no) => {
      const tx = db.transaction("last", mode);
      const r = job(tx.objectStore("last"));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}
export const keepPhoto = (key: string, k: Kept<unknown>) => store("readwrite", (s) => s.put(k, key)).then(() => {}, () => {});
export const forgetPhoto = (key: string) => store("readwrite", (s) => s.delete(key)).then(() => {}, () => {});
export async function keptPhoto<S>(key: string, days = 1): Promise<Kept<S> | null> {
  const k = await store<Kept<S> | undefined>("readonly", (s) => s.get(key)).catch(() => undefined);
  if (!k) return null;
  if (Date.now() - k.at < days * DAY) return k;
  void forgetPhoto(key);
  return null;
}
