import type { PDFDocument, PDFImage, PDFPage, PDFRawStream } from "@cantoo/pdf-lib";
import type { PDFDocumentProxy } from "pdfjs-dist";

import { loadPdfJs, loadPdfLib } from "@/lib/browser/libs";
import { blank, isPhoto, openPhoto } from "@/lib/browser/photo-desk";
import { leaning, numberText, onPaper, pageId, paperFor, uprightMatrix, type Desk, type Item, type Page, type Source } from "@/lib/tools/pdf/model";
import { firstStep, STEPS, toRgba, unfilter, type Step } from "@/lib/tools/pdf/shrink";

/*
 * What the PDF Studio does with files in the browser: opening them (with their password), small pictures of the
 * pages, and making the new file. No file leaves the device.
 */

/** A locked file. `wrong`: a password was tried. `owner`: it opens, but its owner allows no changes without theirs. */
export class NeedPassword extends Error {
  constructor(public why: "locked" | "wrong" | "owner") {
    super("password");
  }
}
type Open = Source & { file: Blob; /** An unlocked PDF, or a JPEG / PNG. */ bytes: Uint8Array; png?: boolean; locked: boolean; doc?: PDFDocumentProxy; small?: HTMLCanvasElement; w: number; h: number };
const opened = new Map<string, Open>();
export const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
export const PDF_TYPES = "application/pdf,.pdf,image/*,.heic,.heif";
export const fileOf = (id: string) => opened.get(id);

const readable = async (bytes: Uint8Array, password?: string): Promise<PDFDocumentProxy> => {
  const pdfjs = await loadPdfJs();
  const at = `${window.location.origin}/vendor/pdfjs`;
  // pdf.js takes the memory it is given: it gets a copy.
  return pdfjs.getDocument({ data: bytes.slice(), password, wasmUrl: `${at}/wasm/`, standardFontDataUrl: `${at}/standard_fonts/` }).promise;
};

export async function openFile(file: File, password?: string, id = pageId()): Promise<{ source: Source; pages: Page[] }> {
  if (!isPdf(file)) {
    if (!isPhoto(file)) throw new Error("type");
    const p = await openPhoto(file);
    const { width: w, height: h } = p.canvas;
    const blob = await new Promise<Blob>((ok, no) => {
      // JPEG has no see-through: white paper shows behind.
      const [c, g] = blank(w, h);
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      g.drawImage(p.canvas, 0, 0);
      c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", 0.92);
    });
    const k = Math.min(1, 480 / Math.max(w, h));
    const [small, g] = blank(w * k, h * k);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, small.width, small.height);
    g.drawImage(p.canvas, 0, 0, small.width, small.height);
    const source: Source = { id, name: file.name, kind: "image", pages: 1 };
    opened.set(id, { ...source, file, bytes: new Uint8Array(await blob.arrayBuffer()), locked: false, small, w, h });
    return { source, pages: [{ id: pageId(), src: id, n: 0, turn: 0, w, h }] };
  }
  let bytes: Uint8Array = new Uint8Array(await file.arrayBuffer());
  let doc: PDFDocumentProxy;
  try {
    doc = await readable(bytes, password);
  } catch (e) {
    const code = (e as { name?: string; code?: number }).name === "PasswordException" ? (e as { code: number }).code : 0;
    if (code) throw new NeedPassword(code === 2 ? "wrong" : "locked");
    throw e;
  }
  const { PDFDocument, EncryptedPDFError } = await loadPdfLib();
  let locked = false;
  try {
    await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    if (!(e instanceof EncryptedPDFError)) throw e;
    locked = true;
    // What the owner has forbidden stays forbidden, unless a password was given: with an empty one to open it, only the owner's fits.
    const given = await doc.getPermissions();
    const may = given && new Set<number>(given);
    if (password === undefined && may && !may.has(0x08) && !may.has(0x400)) {
      void doc.loadingTask.destroy();
      throw new NeedPassword("owner");
    }
    const from = await PDFDocument.load(bytes, { password: password ?? "", updateMetadata: false });
    const to = await PDFDocument.create({ updateMetadata: false });
    for (const p of await to.copyPages(from, from.getPageIndices())) to.addPage(p);
    bytes = await to.save();
    void doc.loadingTask.destroy();
    doc = await readable(bytes);
  }
  const pages: Page[] = [];
  for (let n = 0; n < doc.numPages; n++) {
    const v = (await doc.getPage(n + 1)).getViewport({ scale: 1 });
    pages.push({ id: pageId(), src: id, n, turn: 0, w: v.width, h: v.height });
  }
  const source: Source = { id, name: file.name, kind: "pdf", pages: pages.length };
  opened.set(id, { ...source, file, bytes, locked, doc, w: 0, h: 0 });
  return { source, pages };
}
export function closeFiles(keep: ReadonlySet<string> = new Set()) {
  for (const [id, o] of opened)
    if (!keep.has(id)) {
      void o.doc?.loadingTask.destroy();
      opened.delete(id);
      for (const k of [...thumbs.keys()]) if (k.startsWith(`${id}:`)) thumbs.delete(k);
    }
}

/* ---- small pictures of the pages, one after the other */
const thumbs = new Map<string, Promise<string>>();
let line: Promise<unknown> = Promise.resolve();
/** `still`: whether it is wanted when its turn comes (a page scrolled past isn't). */
export function thumb(src: string, n: number, still: () => boolean): Promise<string> {
  const key = `${src}:${n}`;
  const known = thumbs.get(key);
  if (known) return known;
  const job = line.then(async () => {
    const o = opened.get(src);
    if (!o || !still()) throw new Error("gone");
    if (o.small) return o.small.toDataURL("image/jpeg", 0.8);
    const c = await draw(o.doc!, n + 1, 360);
    return c.toDataURL("image/jpeg", 0.8);
  });
  thumbs.set(key, job);
  job.catch(() => thumbs.delete(key));
  line = job.catch(() => {});
  return job;
}
async function draw(doc: PDFDocumentProxy, n: number, side: number): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(n);
  const one = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: side / Math.max(one.width, one.height) });
  const [canvas] = blank(viewport.width, viewport.height);
  await page.render({ canvas, viewport }).promise;
  page.cleanup();
  return canvas;
}

/** One page large, for writing on. */
export async function pagePicture(src: string, n: number, side = 1500): Promise<string> {
  const o = opened.get(src);
  if (!o) throw new Error("gone");
  if (o.kind === "image") return URL.createObjectURL(new Blob([o.bytes.slice()], { type: "image/jpeg" }));
  const c = await draw(o.doc!, n + 1, side);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", 0.88));
  return URL.createObjectURL(blob);
}

/* ---- the new file */
export type Go = { /** How far, 0 to 1. */ step?: (part: number) => void; /** False once the person has stopped it. */ on?: () => boolean };
const check = (go: Go) => {
  if (go.on && !go.on()) throw new Error("stopped");
};
/** A breath, so the page can draw how far it is. */
const breath = () => new Promise((ok) => setTimeout(ok, 0));

/** Words as a picture: a browser joins Bangla letters rightly, a PDF writer doesn't. `w` and `h` for letters of `size`. */
export function words(text: string, size: number, colour: string): { data: string; w: number; h: number } {
  const scale = Math.max(3, Math.min(8, 900 / size));
  const font = `600 ${size * scale}px ${getComputedStyle(document.body).fontFamily}`;
  const lines = text.split("\n");
  const line = size * scale * 1.45;
  const [, m] = blank(1, 1);
  m.font = font;
  const wide = Math.max(...lines.map((l) => m.measureText(l).width)) + size * scale * 0.2;
  const [c, g] = blank(Math.min(6000, wide), line * (lines.length - 1) + size * scale * 1.7);
  g.font = font;
  g.fillStyle = colour;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * line, c.width));
  return { data: c.toDataURL("image/png"), w: c.width / scale, h: c.height / scale };
}

type Lib = Awaited<ReturnType<typeof loadPdfLib>>;
/** Lets `drawing` work on the page as the reader sees it. */
function upright(lib: Lib, page: PDFPage, drawing: (w: number, h: number) => void) {
  const c = page.getCropBox();
  const turn = page.getRotation().angle;
  const lying = turn % 180 !== 0;
  page.pushOperators(lib.pushGraphicsState(), lib.concatTransformationMatrix(...uprightMatrix({ x: c.x, y: c.y, w: c.width, h: c.height }, turn)));
  drawing(lying ? c.height : c.width, lying ? c.width : c.height);
  page.pushOperators(lib.popGraphicsState());
}

/** The pages asked for as one PDF. `count` and `first` keep the numbers right when it is a part of the whole. */
export async function buildPdf(desk: Desk, pages: Page[], go: Go = {}): Promise<Uint8Array> {
  const lib = await loadPdfLib();
  await document.fonts.ready;
  const { PDFDocument, degrees } = lib;
  const only = pages[0]?.src;
  const whole = opened.get(only);
  // One file with all its pages in place is changed where it stands: its bookmarks and form fields stay.
  const inPlace = whole?.kind === "pdf" && pages.length === whole.pages && pages.every((p, i) => p.src === only && p.n === i);
  let out: PDFDocument;
  const made: PDFPage[] = [];
  if (inPlace) {
    out = await PDFDocument.load(whole.bytes, { updateMetadata: false });
    made.push(...out.getPages());
  } else {
    out = await PDFDocument.create();
    // Pages of one file are taken together, so what they share (letters, a logo) goes in once. A page that
    // comes twice is taken in another round: writing on one copy must not show on the other.
    const rounds = new Map<string, { src: string; at: number[] }>();
    const seen = new Map<string, number>();
    pages.forEach((p, i) => {
      if (opened.get(p.src)?.kind !== "pdf") return;
      const k = `${p.src}:${p.n}`;
      const time = seen.get(k) ?? 0;
      seen.set(k, time + 1);
      const r = `${p.src}#${time}`;
      if (!rounds.has(r)) rounds.set(r, { src: p.src, at: [] });
      rounds.get(r)!.at.push(i);
    });
    const taken = new Map<number, PDFPage>();
    const read = new Map<string, PDFDocument>();
    for (const r of rounds.values()) {
      check(go);
      if (!read.has(r.src)) read.set(r.src, await PDFDocument.load(opened.get(r.src)!.bytes, { updateMetadata: false }));
      const got = await out.copyPages(read.get(r.src)!, r.at.map((i) => pages[i].n));
      r.at.forEach((i, j) => taken.set(i, got[j]));
      await breath();
    }
    const photos = new Map<string, PDFImage>();
    for (const [i, p] of pages.entries()) {
      check(go);
      const got = taken.get(i);
      if (got) {
        made.push(out.addPage(got));
        continue;
      }
      const o = opened.get(p.src);
      if (!o) {
        made.push(out.addPage([p.w, p.h]));
        continue;
      }
      const side = p.turn % 180 !== 0;
      // The sheet is chosen for the picture as it is seen after turning.
      const sheet = paperFor(desk.paper, side ? p.h : p.w, side ? p.w : p.h);
      const [W, H] = side ? [sheet.h, sheet.w] : [sheet.w, sheet.h];
      if (!photos.has(p.src)) photos.set(p.src, await out.embedJpg(o.bytes));
      const at = onPaper(p.w, p.h, W, H, desk.paper === "fit" ? 0 : (desk.margin * 72) / 25.4);
      const page = out.addPage([W, H]);
      page.drawImage(photos.get(p.src)!, { x: at.x, y: at.y, width: at.w, height: at.h });
      made.push(page);
      go.step?.((i / pages.length) * 0.8);
      if (i % 5 === 4) await breath();
    }
  }
  pages.forEach((p, i) => p.turn && made[i].setRotation(degrees((made[i].getRotation().angle + p.turn) % 360)));

  const { stamp } = desk;
  const mark = stamp.on && stamp.text.trim() ? words(stamp.text.trim(), 60, stamp.colour) : null;
  const markPic = mark && (await out.embedPng(mark.data));
  const digits = new Map<string, { pic: PDFImage; w: number; h: number }>();
  const put = new Map<string, PDFImage>();
  for (const [i, page] of made.entries()) {
    check(go);
    const items = pages[i].items ?? [];
    for (const { data } of items) if (!put.has(data)) put.set(data, data.startsWith("data:image/png") ? await out.embedPng(data) : await out.embedJpg(data));
    if (items.length)
      upright(lib, page, (W, H) => {
        for (const v of items) {
          const width = v.size * Math.min(W, H);
          const height = width * v.ratio;
          page.drawImage(put.get(v.data)!, { ...leaning(v.x * W, (1 - v.y) * H, width, height, -v.rot), width, height, rotate: degrees(-v.rot) });
        }
      });
    if (mark && markPic)
      upright(lib, page, (W, H) => {
        const width = (W * stamp.size) / 100 / (stamp.many ? 2.4 : 1);
        const height = (width / mark.w) * mark.h;
        const angle = stamp.slant ? (stamp.many ? 30 : (Math.atan2(H, W) * 180) / Math.PI) : 0;
        const put = (x: number, y: number) => page.drawImage(markPic, { ...leaning(x, y, width, height, angle), width, height, rotate: degrees(angle), opacity: stamp.ink / 100 });
        if (!stamp.many) return put(W / 2, H / 2);
        const step = Math.max(width * 1.15, 90);
        for (let y = step / 2, row = 0; y < H + step / 2; y += step * 0.8, row++) for (let x = row % 2 ? 0 : step / 2; x < W + step / 2; x += step) put(x, y);
      });
    const text = numberText(desk.numbers, desk.pages.indexOf(pages[i]), desk.pages.length);
    if (text) {
      if (!digits.has(text)) {
        const t = words(text, desk.numbers.size, "#111111");
        digits.set(text, { pic: await out.embedPng(t.data), w: t.w, h: t.h });
      }
      const t = digits.get(text)!;
      upright(lib, page, (W, H) => {
        const [v, side] = desk.numbers.at;
        page.drawImage(t.pic, { x: side === "l" ? 28 : side === "r" ? W - 28 - t.w : (W - t.w) / 2, y: v === "t" ? H - 18 - t.h : 18, width: t.w, height: t.h });
      });
    }
    if (i % 20 === 19) await breath();
  }
  if (desk.name && !inPlace) out.setTitle(desk.name);
  go.step?.(0.9);
  const bytes = await out.save();
  check(go);
  go.step?.(1);
  return bytes;
}

/** Closed with a password (AES-256): without it nobody can open or read the file. */
export async function lockPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const all = { printing: "highResolution", modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true } as const;
  doc.encrypt({ userPassword: password, ownerPassword: password, permissions: all });
  return doc.save();
}

/* ---- lighter */
type Found = { stream: PDFRawStream; size: number };
/** The photos of a PDF that can be made smaller: plain colour or grey ones. Drawings, masks and print colours are left alone. */
function photosOf(lib: Lib, doc: PDFDocument): Found[] {
  const { PDFName, PDFRawStream, PDFDict } = lib;
  const name = (s: string) => PDFName.of(s);
  const found: Found[] = [];
  for (const [, o] of doc.context.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream) || o.dict.lookup(name("Subtype")) !== name("Image")) continue;
    const size = o.contents.length;
    const mask = o.dict.lookup(name("Mask"));
    if (size < 12_000 || o.dict.has(name("ImageMask")) || o.dict.has(name("Decode")) || (mask && !(mask instanceof PDFRawStream) && !(mask instanceof PDFDict))) continue;
    if (coloursOf(lib, o)) found.push({ stream: o, size });
  }
  return found.sort((a, b) => b.size - a.size);
}
function coloursOf(lib: Lib, o: PDFRawStream): 1 | 3 | null {
  const { PDFName, PDFArray, PDFRawStream, PDFNumber } = lib;
  const cs = o.dict.lookup(PDFName.of("ColorSpace"));
  if (cs === PDFName.of("DeviceRGB")) return 3;
  if (cs === PDFName.of("DeviceGray")) return 1;
  if (!(cs instanceof PDFArray)) return null;
  const kind = cs.lookup(0);
  if (kind === PDFName.of("CalRGB")) return 3;
  if (kind === PDFName.of("CalGray")) return 1;
  if (kind !== PDFName.of("ICCBased")) return null;
  const icc = cs.lookup(1);
  const n = icc instanceof PDFRawStream ? icc.dict.lookup(PDFName.of("N")) : null;
  const v = n instanceof PDFNumber ? n.asNumber() : 0;
  return v === 1 || v === 3 ? v : null;
}
const numberIn = (lib: Lib, o: PDFRawStream, key: string) => {
  const v = o.dict.lookup(lib.PDFName.of(key));
  return v instanceof lib.PDFNumber ? v.asNumber() : 0;
};
async function decodePhoto(lib: Lib, o: PDFRawStream): Promise<ImageBitmap | null> {
  const { PDFName, PDFArray, PDFDict, PDFNumber } = lib;
  let filter = o.dict.lookup(PDFName.of("Filter"));
  if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.lookup(0) : undefined;
  try {
    if (filter === PDFName.of("DCTDecode")) return await createImageBitmap(new Blob([o.contents.slice()], { type: "image/jpeg" }), { imageOrientation: "none" as ImageOrientation });
    if (filter !== PDFName.of("FlateDecode") || numberIn(lib, o, "BitsPerComponent") !== 8) return null;
    const [w, h, colours] = [numberIn(lib, o, "Width"), numberIn(lib, o, "Height"), coloursOf(lib, o)!];
    let parms = o.dict.lookup(PDFName.of("DecodeParms"));
    if (parms instanceof PDFArray) parms = parms.lookup(0);
    const of = (k: string) => (parms instanceof PDFDict ? parms.lookup(PDFName.of(k)) : null);
    const predictor = of("Predictor");
    const kind = predictor instanceof PDFNumber ? predictor.asNumber() : 1;
    if (kind === 2) return null;
    const plain = new Uint8Array(await new Response(new Blob([o.contents.slice()]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    const px = kind >= 10 ? unfilter(plain, w, h, colours) : plain;
    const rgba = px && toRgba(px, w, h, colours);
    return rgba && (await createImageBitmap(new ImageData(rgba, w, h)));
  } catch {
    return null;
  }
}
async function coarser(img: ImageBitmap, s: Step): Promise<{ data: Uint8Array; w: number; h: number }> {
  const k = Math.min(1, s.side / Math.max(img.width, img.height));
  const [c, g] = blank(img.width * k, img.height * k);
  g.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", s.q));
  return { data: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
}
async function withStep(bytes: Uint8Array, s: Step, go: Go): Promise<Uint8Array> {
  const lib = await loadPdfLib();
  const { PDFName, PDFNumber, PDFRawStream } = lib;
  const doc = await lib.PDFDocument.load(bytes, { updateMetadata: false });
  const photos = photosOf(lib, doc);
  const refs = new Map([...doc.context.enumerateIndirectObjects()].map(([ref, o]) => [o, ref]));
  for (const [i, { stream, size }] of photos.entries()) {
    check(go);
    const img = await decodePhoto(lib, stream);
    if (!img) continue;
    const small = await coarser(img, s);
    img.close();
    go.step?.((i + 1) / photos.length);
    if (small.data.length >= size * 0.97) continue;
    const dict = stream.dict.clone();
    dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
    dict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
    dict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
    dict.set(PDFName.of("Width"), PDFNumber.of(small.w));
    dict.set(PDFName.of("Height"), PDFNumber.of(small.h));
    dict.delete(PDFName.of("DecodeParms"));
    doc.context.assign(refs.get(stream)!, PDFRawStream.of(dict, small.data));
  }
  return doc.save();
}
/** Every page as one photo: the last way to a small file. Its words can't be copied or searched any more. */
async function asPhotos(bytes: Uint8Array, dpi: number, q: number, go: Go): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const from = await readable(bytes);
  const out = await PDFDocument.create();
  try {
    for (let n = 1; n <= from.numPages; n++) {
      check(go);
      const v = (await from.getPage(n)).getViewport({ scale: 1 });
      const c = await draw(from, n, Math.min(3000, (Math.max(v.width, v.height) * dpi) / 72));
      const pic = await out.embedJpg(c.toDataURL("image/jpeg", q));
      out.addPage([v.width, v.height]).drawImage(pic, { x: 0, y: 0, width: v.width, height: v.height });
      go.step?.(n / from.numPages);
    }
  } finally {
    void from.loadingTask.destroy();
  }
  return out.save();
}

export type Lighter = { bytes: Uint8Array; fits: boolean; /** The pages became photos. */ photos: boolean };
/** Under `limit` bytes if it can be done; without a limit, one good step lighter. `flat` allows pages to become photos. */
export async function lighter(bytes: Uint8Array, limit: number | null, flat: boolean, go: Go = {}): Promise<Lighter> {
  if (limit !== null && bytes.length <= limit) return { bytes, fits: true, photos: false };
  const lib = await loadPdfLib();
  const photos = photosOf(lib, await lib.PDFDocument.load(bytes, { updateMetadata: false }));
  let best = bytes;
  if (photos.length) {
    let at = 1;
    if (limit !== null) {
      // Four photos from all over tell how much each step gives.
      const some = [0, 1, 2, 3].map((i) => photos[Math.floor((i * photos.length) / 4)]).filter((p, i, a) => a.indexOf(p) === i);
      const sum = STEPS.map(() => 0);
      let was = 0;
      for (const p of some) {
        check(go);
        const img = await decodePhoto(lib, p.stream);
        was += p.size;
        for (const [i, s] of STEPS.entries()) sum[i] += img ? Math.min(p.size, (await coarser(img, s)).data.length) : p.size;
        img?.close();
      }
      at = firstStep(bytes.length, photos.reduce((n, p) => n + p.size, 0), sum.map((v) => v / was), limit);
    }
    for (let i = at; i < STEPS.length; i++) {
      const next = await withStep(bytes, STEPS[i], go);
      if (next.length < best.length) best = next;
      if (limit === null || best.length <= limit) return { bytes: best, fits: true, photos: false };
    }
  }
  if (limit === null) {
    // Nothing to shrink but the way it is packed.
    const again = await (await lib.PDFDocument.load(bytes, { updateMetadata: false })).save();
    return { bytes: again.length < best.length ? again : best, fits: true, photos: false };
  }
  if (flat)
    for (const [dpi, q] of [[150, 0.7], [120, 0.6], [100, 0.5], [84, 0.42], [70, 0.35]] as const) {
      const next = await asPhotos(bytes, dpi, q, go);
      if (next.length < best.length) best = next;
      if (next.length <= limit) return { bytes: next, fits: true, photos: true };
    }
  return { bytes: best, fits: best.length <= limit, photos: false };
}

/** The pages of a made PDF as pictures. */
export async function pagesAsImages(bytes: Uint8Array, type: "jpg" | "png", dpi: number, go: Go = {}): Promise<Blob[]> {
  const doc = await readable(bytes);
  const out: Blob[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      check(go);
      const v = (await doc.getPage(n)).getViewport({ scale: 1 });
      const c = await draw(doc, n, Math.min(5000, (Math.max(v.width, v.height) * dpi) / 72));
      out.push(await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), type === "jpg" ? "image/jpeg" : "image/png", 0.9)));
      go.step?.(n / doc.numPages);
    }
  } finally {
    void doc.loadingTask.destroy();
  }
  return out;
}

/* ---- what is put on a page */
/** Words as an item; what it was before keeps its place. */
export function wordsItem(say: string, colour: string, em: number, was?: Item): Item {
  const w = words(say || " ", 24, colour);
  return { id: pageId(), x: 0.5, y: 0.4, rot: 0, ...was, data: w.data, ratio: w.h / w.w, size: (em * w.w) / 24, text: { say, colour, em } };
}
export const pictureItem = (c: HTMLCanvasElement, size: number, png = true): Item => ({ id: pageId(), x: 0.5, y: 0.5, rot: 0, data: c.toDataURL(png ? "image/png" : "image/jpeg", 0.88), ratio: c.height / c.width, size });
