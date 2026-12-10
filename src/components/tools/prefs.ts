"use client";

/* Favourite and recently used tools, kept only on this device. */
const FAV = "nd.tools.fav.v1";
const RECENT = "nd.tools.recent.v1";
const EVENT = "nd:tools-prefs";

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 30) : [];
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
export function toggleFavourite(slug: string): boolean {
  const f = read(FAV);
  const on = !f.includes(slug);
  write(FAV, on ? [slug, ...f] : f.filter((x) => x !== slug));
  return on;
}
export function markUsed(slug: string) {
  write(RECENT, [slug, ...read(RECENT).filter((x) => x !== slug)].slice(0, 6));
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
