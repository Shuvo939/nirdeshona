import type { PDFDocumentProxy } from "pdfjs-dist";

import { loadPdfJs } from "@/lib/browser/libs";
import { pageJpeg } from "@/lib/browser/ocr";
import { layText, type Piece } from "@/lib/pdfchat/layout";
import type { PdfPage } from "@/lib/pdfchat/rules";

/** Opens a PDF on this device. The caller closes it (`doc.loadingTask.destroy()`). */
export async function openPdf(file: Blob): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfJs();
  const at = `${window.location.origin}/vendor/pdfjs`;
  return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: `${at}/wasm/`, standardFontDataUrl: `${at}/standard_fonts/` }).promise;
}

/** The text of the pages `from`–`to`. Stops early once `max` characters are in, or when `go` says so. */
export async function textOf(doc: PDFDocumentProxy, from: number, to: number, onPage?: (p: number, t: number) => void, max = Infinity, go: () => boolean = () => true): Promise<PdfPage[]> {
  const end = Math.min(doc.numPages, to);
  const pages: PdfPage[] = [];
  let size = 0;
  for (let i = Math.max(1, from); i <= end && size < max && go(); i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pieces: Piece[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const [a, b, c, d, x, y] = item.transform as number[];
      // A page scanned or set sideways keeps its own reading order: only its text is taken.
      pieces.push(Math.abs(b) > Math.abs(a) ? { str: item.str, x: y, y: -x, w: item.width, h: Math.hypot(a, b), eol: item.hasEOL } : { str: item.str, x, y, w: item.width, h: Math.hypot(c, d), eol: item.hasEOL });
    }
    const { text, hard } = layText(pieces);
    pages.push({ page: i, text, ...(hard ? { hard } : {}) });
    size += text.length;
    onPage?.(i, end);
  }
  return pages;
}

/** One page as a picture, `side` pixels along its longer edge, for reading print from it. */
export async function pagePicture(doc: PDFDocumentProxy, n: number, side = 2200): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(n);
  const one = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: Math.min(4, side / Math.max(one.width, one.height)) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

/** Up to two pages side by side as one JPEG (base64), to go along with their text. Null when they can't be drawn. */
export async function pagesJpeg(doc: PDFDocumentProxy, pages: number[]): Promise<{ jpeg: string; pages: number[] } | null> {
  try {
    const drawn: HTMLCanvasElement[] = [];
    for (const p of pages.slice(0, 2)) drawn.push(await pagePicture(doc, p, 1500));
    if (!drawn.length) return null;
    const all = document.createElement("canvas");
    all.width = drawn.reduce((s, c) => s + c.width, 0);
    all.height = Math.max(...drawn.map((c) => c.height));
    const g = all.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, all.width, all.height);
    let x = 0;
    for (const c of drawn) {
      g.drawImage(c, x, 0);
      x += c.width;
    }
    const jpeg = pageJpeg(all);
    return jpeg.length <= 2_000_000 ? { jpeg, pages: pages.slice(0, 2) } : null;
  } catch (err) {
    console.warn("[pdf] picture", err);
    return null;
  }
}
