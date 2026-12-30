import { loadBijoy } from "@/lib/browser/libs";
import { readOnDevice } from "@/lib/browser/ocr";
import { openPdf, pagePicture } from "@/lib/browser/pdf-text";
import { openText, TEXT_TYPES } from "@/lib/browser/text-files";
import { layLines, type Bit } from "@/lib/tools/cv/lay";

/*
 * The words of any paper a person has (Word, PDF, text, or a photo of it), on their own device.
 * `seen`: read from a picture, so it needs a second look.
 */
export const PAPER_TYPES = `${TEXT_TYPES},.pdf,application/pdf,image/jpeg,image/png,image/webp`;
export type PaperText = { name: string; text: string; bijoy: boolean; seen: boolean };
export type PaperFail = "type" | "big" | "locked" | "empty";
const PAGES = 8;

export async function readPaper(file: File, onStep?: (percent: number) => void): Promise<PaperText> {
  const fail = (why: PaperFail): never => {
    throw new Error(why);
  };
  if (file.size > 25_000_000) fail("big");
  const name = file.name.replace(/\.[^.]+$/, "");
  const start = new TextDecoder("latin1").decode(await file.slice(0, 5).arrayBuffer());
  if (/^image\//.test(file.type)) {
    const pic = await createImageBitmap(file).catch(() => fail("type"));
    const canvas = document.createElement("canvas");
    canvas.width = pic.width;
    canvas.height = pic.height;
    canvas.getContext("2d")!.drawImage(pic, 0, 0);
    pic.close();
    const { text } = await readOnDevice(canvas, (s) => onStep?.(s.pct), { lines: true });
    return text.trim() ? { name, text, bijoy: false, seen: true } : fail("empty");
  }
  if (start !== "%PDF-") {
    const o = await openText(file, { cells: true });
    return o.text.trim() ? { ...o, seen: false } : fail("empty");
  }
  const doc = await openPdf(file).catch((e: Error) => fail(e.name === "PasswordException" ? "locked" : "type"));
  try {
    const last = Math.min(doc.numPages, PAGES);
    const { isBijoyFont, toUnicode } = await loadBijoy();
    let bijoy = false;
    const pages: string[] = [];
    for (let i = 1; i <= last; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      // The names of the letters are known once the page's drawing has been read.
      await page.getOperatorList();
      const old = (font: string) => {
        try {
          return isBijoyFont(String((page.commonObjs.get(font) as { name?: string } | null)?.name ?? "").replace(/^[A-Z]{6}\+/, ""));
        } catch {
          return false;
        }
      };
      const bits: Bit[] = [];
      for (const t of content.items) {
        if (!("str" in t)) continue;
        const [, , c, d, x, y] = t.transform as number[];
        const isOld = !!t.str.trim() && old(t.fontName);
        if (isOld) bijoy = true;
        bits.push({ str: isOld ? toUnicode(t.str) : t.str, x, y, w: t.width, h: Math.hypot(c, d) || 10 });
      }
      pages.push(layLines(bits, page.view[2] - page.view[0]));
    }
    const text = pages.join("\n\n");
    if (text.replace(/\s/g, "").length >= 40) return { name, text, bijoy, seen: false };
    // A scan: read from its pictures.
    const read: string[] = [];
    for (let i = 1; i <= last; i++) read.push((await readOnDevice(await pagePicture(doc, i), (s) => onStep?.(Math.round(((i - 1) * 100 + s.pct) / last)), { lines: true })).text);
    return read.join("").trim() ? { name, text: read.join("\n\n"), bijoy: false, seen: true } : fail("empty");
  } finally {
    void doc.loadingTask.destroy();
  }
}
