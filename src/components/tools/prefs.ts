"use client";

import { currentId, type TaskId } from "@/lib/tools/studios";

/* Favourite and recently used tools, kept only on this device. */
const FAV = "nd.tools.fav.v1";
const RECENT = "nd.tools.recent.v1";
const EVENT = "nd:tools-prefs";

/** Lists written before the studios hold the old tools' names: each is read as its task of today. */
function read(key: string): TaskId[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? [...new Set(v.map((x) => (typeof x === "string" ? currentId(x) : null)).filter((x) => x !== null))].slice(0, 30) : [];
  } catch {
    return [];
  }
}
function write(key: string, v: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

export const favourites = () => read(FAV);
export const recents = () => read(RECENT);
export function toggleFavourite(id: TaskId): boolean {
  const f = read(FAV);
  const on = !f.includes(id);
  write(FAV, on ? [id, ...f] : f.filter((x) => x !== id));
  return on;
}
export function markUsed(id: TaskId) {
  write(RECENT, [id, ...read(RECENT).filter((x) => x !== id)].slice(0, 6));
}
/** Re-run `fn` when the lists change here or in another tab. */
export function onPrefs(fn: () => void): () => void {
  const h = (e: Event) => (e.type === EVENT || (e as StorageEvent).key?.startsWith("nd.tools.")) && fn();
  window.addEventListener(EVENT, h);
  window.addEventListener("storage", h);
  return () => {
    window.removeEventListener(EVENT, h);
    window.removeEventListener("storage", h);
  };
}
