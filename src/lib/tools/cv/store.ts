import { fromOldCv, newDoc, parseDoc, type Doc, type DocKind, type Lang } from "./model";

/** Everything the studio keeps on this device. */
export type Shelf = { /** The document last open, of each kind. */ open: Partial<Record<DocKind, string>>; docs: Doc[]; /** Ids of those the signed-in person keeps in the account. */ kept: string[] };

export const SHELF_KEY = "nd.cv.v2";
/** The ones kept in the account lie under the account's own key: they leave a shared phone when that person signs out. */
export const accountShelfKey = (userId: string) => `nd.mine.cv:${userId}`;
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

const docsIn = (raw: unknown): Doc[] => (Array.isArray(raw) ? raw.map(parseDoc).filter((d) => d !== null) : []);

export function readShelf(get: Get, userId?: string | null): Shelf {
  const here = readDevice(get);
  const mine = userId ? docsIn((json(get, accountShelfKey(userId)) as { docs?: unknown } | null)?.docs) : [];
  if (!mine.length) return here;
  const kept = mine.map((d) => d.id);
  return opened({ open: here.open, docs: [...mine, ...here.docs.filter((d) => !kept.includes(d.id))], kept }, here.wanted);
}

/** What goes under which key. */
export function writeShelf(shelf: Shelf, userId: string | null): Record<string, string> {
  const kept = userId ? shelf.docs.filter((d) => shelf.kept.includes(d.id)) : [];
  const rest = shelf.docs.filter((d) => !kept.includes(d));
  return { [SHELF_KEY]: JSON.stringify({ open: shelf.open, docs: rest }), ...(userId ? { [accountShelfKey(userId)]: JSON.stringify({ docs: kept }) } : {}) };
}

/** The document last open of each kind, or the first there is. */
function opened(shelf: Shelf, wanted: Record<string, unknown>): Shelf {
  const id = (k: DocKind) => shelf.docs.find((d) => d.kind === k && d.id === wanted[k])?.id ?? shelf.docs.find((d) => d.kind === k)?.id;
  return { ...shelf, open: { cv: id("cv"), biodata: id("biodata"), letter: id("letter") } };
}

function readDevice(get: Get): Shelf & { wanted: Record<string, unknown> } {
  const raw = json(get, SHELF_KEY) as { open?: unknown; docs?: unknown } | null;
  if (raw && Array.isArray(raw.docs)) {
    const wanted = raw.open && typeof raw.open === "object" ? (raw.open as Record<string, unknown>) : {};
    return { ...opened({ open: {}, docs: docsIn(raw.docs), kept: [] }, wanted), wanted };
  }
  const old = json(get, OLD_KEY);
  const cv = old && typeof old === "object" ? fromOldCv(old) : null;
  return cv ? { open: { cv: cv.id }, docs: [cv], kept: [], wanted: {} } : { open: {}, docs: [], kept: [], wanted: {} };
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
  return { ...shelf, open: { ...shelf.open, [doc.kind]: doc.id }, docs: there ? shelf.docs.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...shelf.docs] };
}
/** A name for one more file of a kind: "CV 2" when there is one already; the first goes by the person's name. */
export function nextTitle(shelf: Shelf, kind: DocKind, name: string, num: (n: number) => string): string {
  const same = shelf.docs.filter((d) => d.kind === kind);
  if (!same.length) return "";
  let n = same.length + 1;
  while (same.some((d) => d.title === `${name} ${num(n)}`)) n++;
  return `${name} ${num(n)}`;
}
export function dropDoc(shelf: Shelf, id: string): Shelf {
  const docs = shelf.docs.filter((d) => d.id !== id);
  const open = Object.fromEntries(Object.entries(shelf.open).map(([k, v]) => [k, v === id ? docs.find((d) => d.kind === k)?.id : v])) as Shelf["open"];
  return { open, docs, kept: shelf.kept.filter((x) => x !== id) };
}
export const keepDoc = (shelf: Shelf, id: string, on: boolean): Shelf => ({ ...shelf, kept: on ? [...new Set([...shelf.kept, id])] : shelf.kept.filter((x) => x !== id) });

/**
 * What the account has, laid over what this device has: the later copy of each wins, a photo stays where it
 * is, and one removed on another device goes from here too, unless it was written on here since; then it stays
 * as this device's own. `send`: what the account does not have yet.
 */
export function mergeCloud(shelf: Shelf, cloud: { id: string; at: number; doc: Doc | null }[]): { shelf: Shelf; send: Doc[] } {
  let out = shelf;
  for (const c of cloud) {
    const here = out.docs.find((d) => d.id === c.id);
    if (!c.doc) {
      if (!here || !out.kept.includes(c.id)) continue;
      out = here.at > c.at ? keepDoc(out, c.id, false) : dropDoc(out, c.id);
    } else if (!here) out = { ...out, docs: [...out.docs, c.doc], kept: [...out.kept, c.id] };
    else if (c.at > here.at) out = keepDoc({ ...out, docs: out.docs.map((d) => (d === here ? { ...c.doc!, person: { ...c.doc!.person, photo: here.person.photo, sign: here.person.sign } } : d)) }, c.id, true);
    else out = keepDoc(out, c.id, true);
  }
  // A device with nothing of a kind yet opens the one written on last.
  const newest = (k: DocKind) => out.docs.filter((d) => d.kind === k).sort((x, y) => y.at - x.at)[0]?.id;
  if (out !== shelf) out = { ...out, open: { cv: out.open.cv ?? newest("cv"), biodata: out.open.biodata ?? newest("biodata"), letter: out.open.letter ?? newest("letter") } };
  const there = new Map(cloud.map((c) => [c.id, c.at]));
  return { shelf: out, send: out.docs.filter((d) => out.kept.includes(d.id) && d.at > (there.get(d.id) ?? -1)) };
}
