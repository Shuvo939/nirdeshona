"use client";

/** The reader's collections as the browser keeps them: read once for a page, again after a change. */
export type SetRow = { id: string; name: string; isPublic: boolean; n: number; has: boolean };

const CHANGED = "nd:quote-sets";
let list: Promise<SetRow[] | null> | null = null;

const read = (quoteId?: string) =>
  fetch(`/api/quotes/collections${quoteId ? `?quote=${quoteId}` : ""}`, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ sets: SetRow[] }>) : null))
    .then((d) => d?.sets ?? null)
    .catch(() => null);

/** With a quote: always fresh, and says which hold it. */
export function loadSets(quoteId?: string): Promise<SetRow[] | null> {
  if (quoteId) return read(quoteId);
  return (list ??= read());
}

export function setsChanged() {
  list = null;
  window.dispatchEvent(new Event(CHANGED));
}

export function onSetsChanged(fn: () => void) {
  window.addEventListener(CHANGED, fn);
  return () => window.removeEventListener(CHANGED, fn);
}
