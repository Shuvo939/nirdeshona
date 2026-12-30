/* The writings of the text editor, kept on this device. */
export type Writing = { id: string; title: string; text: string; at: number };
export type WritingShelf = { open: string; docs: Writing[] };

export const TEXT_KEY = "nd.mine.text.v1";
/** The one text of the old word counter; read once. */
const OLD_KEY = "nd.tools.words.v1";
export const MOST_WRITINGS = 40;

export const newWriting = (text = "", title = ""): Writing => ({ id: crypto.randomUUID(), title, text, at: Date.now() });
/** Its own name, else its first line. */
export const nameOf = (w: Pick<Writing, "title" | "text">) => w.title.trim() || (w.text.match(/[^\s#*-].*/)?.[0] ?? "").replace(/[*#]/g, "").trim().slice(0, 60);

export function readWritings(get: (key: string) => string | null): WritingShelf | null {
  const json = (k: string): unknown => {
    try {
      return JSON.parse(get(k) ?? "null");
    } catch {
      return null;
    }
  };
  const v = json(TEXT_KEY) as Partial<WritingShelf> | null;
  if (v && Array.isArray(v.docs)) {
    const docs = v.docs.filter((d): d is Writing => !!d && typeof d.id === "string" && typeof d.text === "string").map((d) => ({ id: d.id, text: d.text, title: typeof d.title === "string" ? d.title : "", at: Number(d.at) || 0 }));
    if (docs.length) return { open: docs.some((d) => d.id === v.open) ? v.open! : docs[0].id, docs: docs.slice(0, MOST_WRITINGS) };
  }
  const old = json(OLD_KEY);
  if (typeof old === "string" && old.trim()) {
    const w = { id: "first", title: "", text: old, at: 0 };
    return { open: w.id, docs: [w] };
  }
  return null;
}
