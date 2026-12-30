import { loadBijoy } from "@/lib/browser/libs";

/* Reads a .txt or .docx on the reader's own device. Nothing is uploaded. */

export const TEXT_TYPES = ".txt,.md,.csv,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
/** Bigger files make a phone's page crawl. */
const MOST = 25_000_000;

/** One file out of a zip, or null when it isn't there. */
async function unzip(bytes: Uint8Array<ArrayBuffer>, name: string): Promise<string | null> {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("type");
  let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    if (v.getUint32(at, true) !== 0x02014b50) throw new Error("type");
    const len = v.getUint16(at + 28, true);
    const own = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + len));
    if (own === name) {
      const how = v.getUint16(at + 10, true);
      const size = v.getUint32(at + 20, true);
      const local = v.getUint32(at + 42, true);
      const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const data = bytes.subarray(from, from + size);
      if (how === 0) return new TextDecoder().decode(data);
      if (how !== 8) throw new Error("type");
      const out = new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")));
      return out.text();
    }
    at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return null;
}

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
/** Its paragraphs, each a row of runs with the letter they are set in. */
/** `cells`: a table's row comes as one paragraph with tabs, when each of its cells holds a line. */
async function readDocx(bytes: Uint8Array<ArrayBuffer>, cells = false): Promise<{ text: string; font: string }[][]> {
  const xml = await unzip(bytes, "word/document.xml");
  if (xml === null) throw new Error("type");
  const fontIn = (el: Element | null | undefined) => {
    const f = el?.getElementsByTagNameNS(W, "rFonts")[0];
    return f?.getAttributeNS(W, "ascii") ?? f?.getAttributeNS(W, "hAnsi") ?? "";
  };
  // The letter each style is set in, and the one everything is set in when nothing is said.
  const styles = new Map<string, string>();
  let usual = "";
  const css = await unzip(bytes, "word/styles.xml").catch(() => null);
  if (css) {
    const d = new DOMParser().parseFromString(css, "application/xml");
    usual = fontIn(d.getElementsByTagNameNS(W, "docDefaults")[0]);
    for (const s of d.getElementsByTagNameNS(W, "style")) {
      const f = fontIn(s);
      if (f) styles.set(s.getAttributeNS(W, "styleId") ?? "", f);
      if (f && s.getAttributeNS(W, "type") === "paragraph" && /^(1|true)$/.test(s.getAttributeNS(W, "default") ?? "")) usual = f;
    }
  }
  const val = (el: Element, tag: string) => el.getElementsByTagNameNS(W, tag)[0]?.getAttributeNS(W, "val") ?? "";
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const up = (el: Element, name: string) => {
    let at = el.parentElement;
    while (at && at.localName !== name) at = at.parentElement;
    return at;
  };
  // A text box is written twice: once more for old programs.
  const all = [...doc.getElementsByTagNameNS(W, "p")].filter((p) => !up(p, "Fallback"));
  const runs = all.map((p) => {
    const props = [...p.children].find((c) => c.localName === "pPr");
    const own = (props && styles.get(val(props, "pStyle"))) || usual;
    return [...p.getElementsByTagNameNS(W, "r")]
      .filter((r) => r.closest("p") === p || !r.closest("p"))
      .map((r) => {
        const rp = [...r.children].find((c) => c.localName === "rPr");
        const font = fontIn(rp) || (rp && styles.get(val(rp, "rStyle"))) || own;
        const text = [...r.children].map((c) => (c.localName === "t" ? c.textContent : c.localName === "tab" ? "\t" : c.localName === "br" || c.localName === "cr" ? "\n" : "")).join("");
        return { text, font };
      })
      .filter((x) => x.text);
  });
  if (!cells) return runs;
  const rows = new Map<Element, number[]>();
  all.forEach((p, i) => {
    const row = up(p, "tr");
    if (row) rows.set(row, [...(rows.get(row) ?? []), i]);
  });
  const joined = new Set<number>();
  for (const at of rows.values()) {
    const full = at.filter((i) => runs[i].some((r) => r.text.trim()));
    if (full.length < 2 || new Set(full.map((i) => up(all[i], "tc"))).size !== full.length) continue;
    runs[at[0]] = full.flatMap((i, n) => (n ? [{ text: "\t", font: runs[i][0].font }, ...runs[i]] : runs[i]));
    at.slice(1).forEach((i) => joined.add(i));
  }
  return runs.filter((_, i) => !joined.has(i));
}

/** `bijoy`: parts of a Word file set in a Bijoy letter were turned into Unicode on the way. */
export type OpenedText = { name: string; text: string; bijoy: boolean };

export async function openText(file: File, how: { convert?: boolean; cells?: boolean } = {}): Promise<OpenedText> {
  if (file.size > MOST) throw new Error("big");
  const name = file.name.replace(/\.[^.]+$/, "");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const rows = await readDocx(bytes, how.cells);
    const { isBijoyFont, toUnicode } = await loadBijoy();
    let bijoy = false;
    const text = rows
      .map((r) => {
        // Runs in one letter side by side are one: a sign may stand in the next run.
        const joined: typeof r = [];
        for (const x of r) {
          const last = joined.at(-1);
          if (last && isBijoyFont(last.font) === isBijoyFont(x.font)) last.text += x.text;
          else joined.push({ ...x });
        }
        return joined.map((x) => (how.convert !== false && isBijoyFont(x.font) ? ((bijoy = true), toUnicode(x.text)) : x.text)).join("");
      })
      .join("\n");
    return { name, text, bijoy };
  }
  // The old .doc, a PDF, a picture: not text.
  if (bytes.subarray(0, 4000).some((b) => b === 0) && !(bytes[0] === 0xff && bytes[1] === 0xfe) && !(bytes[0] === 0xfe && bytes[1] === 0xff)) throw new Error("type");
  if (/^%PDF/.test(new TextDecoder().decode(bytes.subarray(0, 4)))) throw new Error("type");
  let text: string;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder("utf-16le").decode(bytes);
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) text = new TextDecoder("utf-16be").decode(bytes);
  else
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      // Old Bijoy text files are in Windows' Latin letters.
      text = new TextDecoder("windows-1252").decode(bytes);
    }
  return { name, text: text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), bijoy: false };
}
