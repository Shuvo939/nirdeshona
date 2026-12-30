/*
 * A small per-isolate memory for reads that rarely change (groups, topics, subjects, the blog's
 * section) and for the feed's candidate lists, which every page of a scroll would otherwise read
 * again. Each Worker isolate keeps its own copy for `ttl` ms; concurrent callers share one query;
 * a failed read is not kept. Never use it for anything personal or permission-related.
 */
type Entry = { at: number; ttl: number; value?: unknown; pending?: Promise<unknown> };

// One memory for the whole isolate: a page, an API and a server action are separate bundles, each with its own copy of this file,
// and what an action forgets has to be forgotten by the pages too.
const store = ((globalThis as { __ndMemo?: Map<string, Entry> }).__ndMemo ??= new Map<string, Entry>());
const MAX = 200;

export async function memo<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && "value" in hit && now - hit.at < hit.ttl) return hit.value as T;
  if (hit?.pending) return hit.pending as Promise<T>;
  const pending = load().then(
    (value) => {
      store.set(key, { at: Date.now(), ttl, value });
      if (store.size > MAX) store.delete(store.keys().next().value!);
      return value;
    },
    (e) => {
      store.delete(key);
      throw e;
    },
  );
  store.set(key, { at: now, ttl, pending, ...(hit && "value" in hit ? { value: hit.value } : {}) });
  return pending;
}

/** Forget one key (or every key with this prefix), e.g. after an admin changes groups. */
export function forget(prefix: string) {
  for (const k of store.keys()) if (k.startsWith(prefix)) store.delete(k);
}
