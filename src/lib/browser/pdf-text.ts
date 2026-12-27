import type { PDFDocumentProxy } from "pdfjs-dist";

import { loadPdfJs } from "@/lib/browser/libs";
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
    let text = "";
    for (const item of content.items) if ("str" in item) text += item.str + (item.hasEOL ? "\n" : "");
    pages.push({ page: i, text: text.normalize("NFC") });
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

/** The same for a file nobody keeps open. */
export async function pdfText(file: File, from: number, to: number, onPage?: (p: number, t: number) => void, max = Infinity): Promise<PdfPage[]> {
  const doc = await openPdf(file);
  try {
    return await textOf(doc, from, to, onPage, max);
  } finally {
    await doc.loadingTask.destroy();
  }
}

export async function pdfPageCount(file: File): Promise<number> {
  const doc = await openPdf(file);
  try {
    return doc.numPages;
  } finally {
    await doc.loadingTask.destroy();
  }
}
