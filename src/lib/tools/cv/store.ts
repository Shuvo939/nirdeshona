import { fromOldCv, MAX, newDoc, parseDoc, type Doc, type DocKind, type Lang } from "./model";

/** Everything the studio keeps on this device. */
export type Shelf = { /** The document last open, of each kind. */ open: Partial<Record<DocKind, string>>; docs: Doc[] };

export const SHELF_KEY = "nd.cv.v2";
/** The one CV of the tool before the studio. It is read once and never changed or removed. */
const OLD_KEY = "nd.cv.v1";

type Get = (key: string) => string | null;
const json = (get: Get, key: string): unknown => {
  try {
    return JSON.parse(get(key) ?? "null");
  } catch {
    return null;
  }
};

export function readShelf(get: Get): Shelf {
  const raw = json(get, SHELF_KEY) as { open?: unknown; docs?: unknown } | null;
  if (raw && Array.isArray(raw.docs)) {
    const docs = raw.docs.slice(0, MAX.docs).map(parseDoc).filter((d) => d !== null);
    const open = raw.open && typeof raw.open === "object" ? (raw.open as Record<string, unknown>) : {};
    const id = (k: DocKind) => docs.find((d) => d.kind === k && d.id === open[k])?.id ?? docs.find((d) => d.kind === k)?.id;
    return { open: { cv: id("cv"), biodata: id("biodata"), letter: id("letter") }, docs };
  }
  const old = json(get, OLD_KEY);
  const cv = old && typeof old === "object" ? fromOldCv(old) : null;
  return cv ? { open: { cv: cv.id }, docs: [cv] } : { open: {}, docs: [] };
}

/** The document to work on now: the one last open, or a new one with what is already known about the person. */
export function openDoc(shelf: Shelf, kind: DocKind, lang: Lang): Doc {
  const last = shelf.docs.find((d) => d.kind === kind && d.id === shelf.open[kind]);
  if (last) return last;
  const known = [...shelf.docs].filter((d) => d.person.name.trim()).sort((a, b) => b.at - a.at)[0];
  return newDoc(kind, known && kind === "letter" ? known.lang : lang, known && kind === "letter" ? { ...known.person, photo: "" } : undefined);
}

/** Puts a document on the shelf (the newest first) as the open one of its kind. */
export function putDoc(shelf: Shelf, doc: Doc): Shelf {
  const there = shelf.docs.some((d) => d.id === doc.id);
  return { open: { ...shelf.open, [doc.kind]: doc.id }, docs: there ? shelf.docs.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...shelf.docs] };
}
export function dropDoc(shelf: Shelf, id: string): Shelf {
  const docs = shelf.docs.filter((d) => d.id !== id);
  const open = Object.fromEntries(Object.entries(shelf.open).map(([k, v]) => [k, v === id ? docs.find((d) => d.kind === k)?.id : v])) as Shelf["open"];
  return { open, docs };
}
