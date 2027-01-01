"use client";

/*
 * Photos of a learner's own written pages for a question in an exam. They stay in this browser: a name ("paper.set.part") and the
 * pictures. Nothing here talks to the server.
 */
const DB = "nd-page-photos";
const STORE = "photos";
/** Photos older than this are let go when a new one is added. */
const KEEP_DAYS = 120;
type Kept = { at: number; list: Blob[] };

async function open(): Promise<IDBDatabase | null> {
  try {
    return await new Promise<IDBDatabase>((ok, no) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  } catch {
    return null;
  }
}
async function inStore<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await open();
  if (!db) return null;
  try {
    return await new Promise<T>((ok, no) => {
      const r = job(db.transaction(STORE, mode).objectStore(STORE));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export const readPhotos = async (name: string): Promise<Blob[]> => (await inStore<Kept | undefined>("readonly", (s) => s.get(name) as IDBRequest<Kept | undefined>))?.list ?? [];

/** False: this browser keeps nothing (private window, full disk). */
export async function keepPhotos(name: string, list: Blob[]): Promise<boolean> {
  const at = Date.now();
  const done = list.length ? await inStore("readwrite", (s) => s.put({ at, list } satisfies Kept, name)) : await inStore("readwrite", (s) => s.delete(name) as IDBRequest<unknown>);
  const old = at - KEEP_DAYS * 86400_000;
  await inStore("readwrite", (s) => {
    const r = s.openCursor();
    r.addEventListener("success", () => {
      const c = r.result;
      if (!c) return;
      if ((c.value as Kept).at < old) c.delete();
      c.continue();
    });
    return s.count();
  });
  return done !== null;
}
