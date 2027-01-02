/*
 * The reader's own PDFs, kept on this device only (IndexedDB): the file, the text of its pages, the
 * conversation and the page they were on. Per account, and removed with the rest of the account's
 * data at sign-out (lib/account-storage). Nothing here goes to the server.
 */

import type { PdfItem, PdfJob } from "@/lib/pdfchat/jobs";

export type ShelfMsg = { role: "user" | "assistant"; text: string; pages?: number[]; items?: PdfItem[]; job?: PdfJob; /** Its row in the history. */ runId?: string | null; error?: boolean; /** Their own AI wrote it. */ own?: boolean };
export type ShelfPdf = {
  id: string;
  owner: string;
  name: string;
  size: number;
  pages: number;
  /** Text per page, "" where none was found. */
  text: string[];
  /** Pages whose text was read from their picture. */
  read: number[];
  /** Pages with formulas that text can't carry whole. */
  hard?: number[];
  /** Typed in an old non-Unicode font: its own text is useless. */
  legacy: boolean;
  msgs: ShelfMsg[];
  page: number;
  updatedAt: number;
};
export type ShelfRow = Pick<ShelfPdf, "id" | "name" | "pages" | "page" | "updatedAt">;

const DB = "nd-pdf";
/** What is known about each PDF; the files are apart, so a new message doesn't write 30 MB again. */
const STORE = "pdfs";
const FILES = "files";
/** The oldest go first past this many files or bytes. */
const KEEP = 12;
const BYTES = 200 * 1024 * 1024;

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore(STORE, { keyPath: "id" }).createIndex("owner", "owner");
      r.result.createObjectStore(FILES);
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.onblocked = () => no(new Error("blocked"));
  });
}

async function run<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>, store = STORE): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const tx = db.transaction(store, mode);
      const r = job(tx.objectStore(store));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}

const allOf = (owner: string) => run<ShelfPdf[]>("readonly", (s) => s.index("owner").getAll(owner));
const newest = (a: ShelfPdf, b: ShelfPdf) => b.updatedAt - a.updatedAt;

/** Newest first. Empty when the browser keeps nothing (private mode). */
export async function shelfList(owner: string): Promise<ShelfRow[]> {
  return allOf(owner)
    .then((x) => x.sort(newest).map(({ id, name, pages, page, updatedAt }) => ({ id, name, pages, page, updatedAt })))
    .catch(() => []);
}

export async function shelfGet(owner: string, id: string): Promise<ShelfPdf | null> {
  const r = await run<ShelfPdf | undefined>("readonly", (s) => s.get(id)).catch(() => undefined);
  return r?.owner === owner ? r : null;
}

/** The file itself; null for a PDF from before files were kept. */
export const shelfFile = (id: string): Promise<Blob | null> => run<Blob | undefined>("readonly", (s) => s.get(id), FILES).then((b) => b ?? null).catch(() => null);

/** The same file opened before (same name and size). */
export async function shelfFind(owner: string, name: string, size: number): Promise<ShelfPdf | null> {
  return allOf(owner)
    .then((x) => x.sort(newest).find((p) => p.name === name && (p.size === size || !p.size)) ?? null)
    .catch(() => null);
}

/** Keeps a newly opened PDF with its file, making room by dropping the oldest. False when the browser can't. */
export async function shelfAdd(pdf: ShelfPdf, file: Blob): Promise<boolean> {
  try {
    const rest = (await allOf(pdf.owner)).filter((p) => p.id !== pdf.id).sort(newest);
    let bytes = pdf.size;
    for (const [i, p] of rest.entries()) {
      bytes += p.size;
      if (i + 2 > KEEP || bytes > BYTES) await shelfRemove(p.id);
    }
    await run("readwrite", (s) => s.put(file, pdf.id), FILES);
    return await shelfPut(pdf);
  } catch {
    return false;
  }
}

/** Keeps what changed (the conversation, the page they are on, text that was read). */
export const shelfPut = (pdf: ShelfPdf): Promise<boolean> => run("readwrite", (s) => s.put(pdf)).then(() => true).catch(() => false);

export async function shelfRemove(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id)).catch(() => {});
  await run("readwrite", (s) => s.delete(id), FILES).catch(() => {});
}

/** What a guest opened goes with them into the account they sign in to. */
export async function shelfClaim(from: string, to: string): Promise<void> {
  for (const p of await allOf(from).catch(() => [])) await shelfPut({ ...p, owner: to });
}
