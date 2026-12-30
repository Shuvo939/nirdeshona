import type { Worker } from "tesseract.js";

import { codeInside, indentCode } from "@/lib/pdfchat/code";
import { tidyOcr } from "@/lib/photo/rules";

import { cleanGrey, sharpness, toGrey } from "./clean-photo";
import { loadOcr } from "@/lib/browser/libs";

/*
 * Reads printed Bangla and English from a picture on the reader's own device (Tesseract in a Web
 * Worker, files under /vendor/ocr from scripts/ict/build.mjs). Free: nothing is uploaded. The first
 * use downloads about 6 MB, which the browser then keeps.
 */

export type OcrStep = { step: "load" | "read"; pct: number };
export type OcrPage = { text: string; /** 0–100 */ sure: number; doubtful: string[] };

let ready: Promise<Worker> | null = null;
let onStep: ((s: OcrStep) => void) | null = null;
let idle = 0;

function worker(): Promise<Worker> {
  ready ??= loadOcr()
    .then((t) =>
      t.createWorker(["ben", "eng"], 1, {
        workerPath: "/vendor/ocr/worker.min.js",
        corePath: "/vendor/ocr",
        langPath: "/vendor/ocr",
        workerBlobURL: false,
        gzip: true,
        logger: (m) => onStep?.({ step: m.status.startsWith("recognizing") ? "read" : "load", pct: Math.round(m.progress * 100) }),
      }),
    )
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

/** The longest side a page is read at: small print needs it, more only costs time. */
const SIDE = 2200;

/** A canvas ready to read (even white paper, dark ink), and how sharp the photo was. */
export function preparePage(src: HTMLCanvasElement): { page: HTMLCanvasElement; sharp: number } {
  const k = Math.min(2, SIDE / Math.max(src.width, src.height));
  const page = document.createElement("canvas");
  page.width = Math.max(1, Math.round(src.width * k));
  page.height = Math.max(1, Math.round(src.height * k));
  const g = page.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.fillStyle = "#fff";
  g.fillRect(0, 0, page.width, page.height);
  g.drawImage(src, 0, 0, page.width, page.height);
  const img = g.getImageData(0, 0, page.width, page.height);
  const grey = toGrey(img.data);
  const sharp = sharpness(grey, page.width, page.height);
  const clean = cleanGrey(grey, page.width, page.height);
  for (let i = 0, j = 0; i < clean.length; i++, j += 4) {
    img.data[j] = img.data[j + 1] = img.data[j + 2] = clean[i];
    img.data[j + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { page, sharp };
}

/** The text of one page. Rejects when the reader can't start (very old browser, offline first use). */
export async function readOnDevice(src: HTMLCanvasElement, step?: (s: OcrStep) => void, how: { /** Lines stay as they stand on the paper (a CV, a form), not joined into paragraphs. */ lines?: boolean } = {}): Promise<OcrPage> {
  window.clearTimeout(idle);
  onStep = step ?? null;
  try {
    const w = await worker();
    const { page } = preparePage(src);
    const { data } = await w.recognize(page, { rotateAuto: true }, { text: true, blocks: true });
    const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    const words = lines.flatMap((l) => l.words);
    const doubtful = [...new Set(words.filter((x) => x.confidence < 60 && x.text.trim().length > 1).map((x) => x.text.trim()))].slice(0, 12);
    // Code keeps the spaces its lines start with.
    const text = how.lines ? lines.map((l) => l.text.trim()).join("\n") : tidyOcr(codeInside(data.text) ? indentCode(lines.map((l) => ({ text: l.text.trimEnd(), x: l.bbox.x0, end: l.bbox.x1 }))).join("\n") : data.text);
    return { text, sure: text ? Math.round(data.confidence) : 0, doubtful: doubtful.filter((d) => text.includes(d)) };
  } finally {
    onStep = null;
    // Frees its memory (about 100 MB) once nobody has read a page for a while.
    idle = window.setTimeout(() => {
      const w = ready;
      ready = null;
      void w?.then((x) => x.terminate()).catch(() => {});
    }, 90_000);
  }
}

/** The same page as a JPEG for the AI reading, base64 without the data: prefix. */
export function pageJpeg(src: HTMLCanvasElement): string {
  const k = Math.min(1, 1800 / Math.max(src.width, src.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(src.width * k));
  c.height = Math.max(1, Math.round(src.height * k));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.82);
  return url.slice(url.indexOf(",") + 1);
}
