import { loadPdfJs } from "@/lib/browser/libs";
import type { PdfPage } from "@/lib/pdfchat/rules";

/** The text of a PDF's pages `from`–`to`, read on this device. Stops early once `max` characters are in. */
export async function pdfText(file: File, from: number, to: number, onPage?: (p: number, t: number) => void, max = Infinity): Promise<PdfPage[]> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    const end = Math.min(pdf.numPages, to);
    const pages: PdfPage[] = [];
    let size = 0;
    for (let i = Math.max(1, from); i <= end && size < max; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items) if ("str" in item) text += item.str + (item.hasEOL ? "\n" : "");
      pages.push({ page: i, text: text.normalize("NFC") });
      size += text.length;
      page.cleanup();
      onPage?.(i, end);
    }
    return pages;
  } finally {
    await task.destroy();
  }
}

export async function pdfPageCount(file: File): Promise<number> {
  const task = (await loadPdfJs()).getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    return (await task.promise).numPages;
  } finally {
    await task.destroy();
  }
}
