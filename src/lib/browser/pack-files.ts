import { useSyncExternalStore } from "react";

import { canHold, PACK_KEY, parsePacks, type FileInfo, type Item, type Pack } from "@/lib/tools/pack/model";

/*
 * The application packs of this browser: the lists in localStorage, the files in IndexedDB ("nd-pack").
 * Both go with the rest of the account's data at sign-out (lib/account-storage). Nothing is sent anywhere.
 */
const EMPTY: Pack[] = [];
let text: string | null = null;
let parsed: Pack[] = EMPTY;
/** For browsers that keep nothing: at least this visit holds it. */
let visit: string | null = null;
export function readPacks(): Pack[] {
  let raw = visit;
  try {
    raw = localStorage.getItem(PACK_KEY) ?? visit;
  } catch {
    /* private mode */
  }
  if (raw !== text) {
    text = raw;
    try {
      parsed = raw ? parsePacks(JSON.parse(raw)) : EMPTY;
    } catch {
      parsed = EMPTY;
    }
  }
  return parsed;
}
const CHANGED = "nd:pack";
export function writePacks(packs: Pack[]) {
  const raw = JSON.stringify(packs);
  try {
    localStorage.setItem(PACK_KEY, raw);
    visit = null;
  } catch {
    visit = raw;
  }
  window.dispatchEvent(new Event(CHANGED));
}
export const changePack = (id: string, to: (p: Pack) => Pack) => writePacks(readPacks().map((p) => (p.id === id ? { ...to(p), at: Date.now() } : p)));
export const changeItem = (pack: string, id: string, to: Partial<Item>) => changePack(pack, (p) => ({ ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...to } : i)) }));

function listen(on: () => void) {
  window.addEventListener(CHANGED, on);
  window.addEventListener("storage", on);
  return () => {
    window.removeEventListener(CHANGED, on);
    window.removeEventListener("storage", on);
  };
}
/** null until the browser has been asked. */
export const usePacks = (): Pack[] | null => useSyncExternalStore<Pack[] | null>(listen, readPacks, () => null);

/* ---- the files */
const held = new Map<string, Blob>();
const keyOf = (pack: string, item: string) => `${pack}/${item}`;
async function store<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("nd-pack", 1);
    r.onupgradeneeded = () => void r.result.createObjectStore("files");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.onblocked = () => no(new Error("blocked"));
  });
  try {
    return await new Promise<T>((ok, no) => {
      const tx = db.transaction("files", mode);
      const r = job(tx.objectStore("files"));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}
export const packFile = async (pack: string, item: string): Promise<Blob | null> =>
  held.get(keyOf(pack, item)) ?? (await store<Blob | undefined>("readonly", (s) => s.get(keyOf(pack, item))).catch(() => undefined)) ?? null;
async function putFile(pack: string, item: string, file: Blob) {
  const key = keyOf(pack, item);
  held.delete(key);
  await store("readwrite", (s) => s.put(file, key)).catch(() => void held.set(key, file));
}
export async function dropFile(pack: string, item: string) {
  held.delete(keyOf(pack, item));
  await store("readwrite", (s) => s.delete(keyOf(pack, item))).catch(() => {});
}

const TYPE_BY_NAME: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
const typeOf = (f: File) => f.type || TYPE_BY_NAME[f.name.split(".").pop()!.toLowerCase()] || "";
async function infoOf(f: File, type: string): Promise<FileInfo> {
  const side = type.startsWith("image/") ? await createImageBitmap(f).then((b) => { const s = { w: b.width, h: b.height }; b.close(); return s; }, () => ({})) : {};
  return { name: f.name.slice(0, 200), type, bytes: f.size, at: Date.now(), ...side };
}
/** Puts a file in its place in the pack. False when this place can't hold such a file. */
export async function putInPack(pack: string, item: Item, f: File): Promise<boolean> {
  const type = typeOf(f);
  if (!canHold(item.kind, type) || !f.size) return false;
  const info = await infoOf(f, type);
  await putFile(pack, item.id, f);
  changeItem(pack, item.id, { file: info });
  return true;
}
export async function copyInPack(from: { pack: string; item: string }, to: { pack: string; item: string }): Promise<boolean> {
  const f = await packFile(from.pack, from.item);
  if (f) await putFile(to.pack, to.item, f);
  return !!f;
}

/* ---- the one thing being made in another studio */
const DOING = "nd.mine.pack.doing";
export type Doing = { pack: Pack; item: Item };
let doingRaw: string | null = null;
let doingPacks: Pack[] | null = null;
let doing: Doing | null = null;
export function readDoing(): Doing | null {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(DOING);
  } catch {
    /* private mode */
  }
  const packs = readPacks();
  if (raw === doingRaw && packs === doingPacks) return doing;
  [doingRaw, doingPacks] = [raw, packs];
  const [p, i] = (raw ?? "").split("/");
  const pack = packs.find((x) => x.id === p);
  const item = pack?.items.find((x) => x.id === i);
  return (doing = pack && item ? { pack, item } : null);
}
export function setDoing(pack: string, item: string) {
  try {
    sessionStorage.setItem(DOING, `${pack}/${item}`);
  } catch {
    /* they come back by themselves */
  }
  window.dispatchEvent(new Event(CHANGED));
}
export function clearDoing() {
  try {
    sessionStorage.removeItem(DOING);
  } catch {
    /* nothing kept */
  }
  window.dispatchEvent(new Event(CHANGED));
}
export const useDoing = (): Doing | null => useSyncExternalStore<Doing | null>(listen, readDoing, () => null);
