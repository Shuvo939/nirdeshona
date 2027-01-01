"use client";

/*
 * Earlier versions of a project in the code studio. They stay in this browser: a project's id and its last versions.
 * Nothing here talks to the server.
 */
import type { PFile } from "@/lib/ict/studio";

const DB = "nd-code-versions";
const STORE = "versions";
const MOST = 30;
const EVERY = 5 * 60_000;
export type Version = { at: number; why: "run" | "hand" | "sample" | "back"; files: PFile[] };

function open(): Promise<IDBDatabase | null> {
  return new Promise((ok) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch {
      ok(null);
    }
  });
}
async function ask<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<{ v: T } | null> {
  const db = await open();
  if (!db) return null;
  try {
    return await new Promise((ok) => {
      const r = job(db.transaction(STORE, mode).objectStore(STORE));
      r.onsuccess = () => ok({ v: r.result });
      r.onerror = () => ok(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/** Newest first. */
export const readVersions = async (id: string): Promise<Version[]> => (await ask("readonly", (s) => s.get(id) as IDBRequest<Version[] | undefined>))?.v ?? [];

const same = (a: PFile[], b: PFile[]) => JSON.stringify(a) === JSON.stringify(b);

/** False: this browser can't keep it. What is already the newest version isn't kept twice; a run's only when the last is five minutes old. */
export async function keepVersion(id: string, why: Version["why"], files: PFile[]): Promise<boolean> {
  const got = await ask("readonly", (s) => s.get(id) as IDBRequest<Version[] | undefined>);
  if (!got) return false;
  const list = got.v ?? [];
  const at = Date.now();
  if (list[0] && (same(list[0].files, files) || (why === "run" && at - list[0].at < EVERY))) return true;
  return !!(await ask("readwrite", (s) => s.put([{ at, why, files }, ...list].slice(0, MOST), id)));
}
export const dropVersions = (id: string) => ask("readwrite", (s) => s.delete(id) as IDBRequest<unknown>);
