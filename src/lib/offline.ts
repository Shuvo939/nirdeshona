"use client";

/*
 * Offline reading: a reader saves a page (article or lesson) on this device. The page's HTML and the
 * same-origin files it uses (scripts, styles, fonts, /api/media images) go into one Cache Storage
 * cache; public/sw.js serves them only when the network fails. Nothing is downloaded until the reader
 * asks, so the site's normal loading and running cost don't change.
 * Keep OFFLINE_CACHE and OFFLINE_INDEX in step with public/sw.js.
 */
export const OFFLINE_CACHE = "nd-offline-v1";
export const OFFLINE_INDEX = "/__offline/index.json";

export type OfflinePage = { path: string; title: string; savedAt: number; assets: string[] };

const ASSET = /^\/(_next\/static|fonts|brand|pwa|api\/media|vendor\/(?:ict|pyodide|sqljs)|code-samples)\//;

export const offlineSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "caches" in window;

async function readIndex(cache: Cache): Promise<OfflinePage[]> {
  const res = await cache.match(OFFLINE_INDEX);
  if (!res) return [];
  try {
    const list = (await res.json()) as OfflinePage[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const writeIndex = (cache: Cache, list: OfflinePage[]) =>
  cache.put(OFFLINE_INDEX, new Response(JSON.stringify(list), { headers: { "content-type": "application/json" } }));

/** Same-origin files the current page loaded or links to, that the saved copy needs to render. */
function pageAssets(): string[] {
  const urls = new Set<string>();
  const add = (u: string | null | undefined) => {
    if (!u) return;
    try {
      const x = new URL(u, location.href);
      if (x.origin === location.origin && ASSET.test(x.pathname)) urls.add(x.pathname + x.search);
    } catch {}
  };
  for (const e of performance.getEntriesByType("resource")) add(e.name);
  document.querySelectorAll<HTMLLinkElement>("link[href]").forEach((l) => add(l.href));
  document.querySelectorAll<HTMLScriptElement>("script[src]").forEach((s) => add(s.src));
  document.querySelectorAll<HTMLImageElement>("img").forEach((i) => add(i.currentSrc || i.src));
  return [...urls];
}

async function worker() {
  const reg = (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
  return reg;
}

export async function listOffline(): Promise<OfflinePage[]> {
  if (!offlineSupported() || !(await caches.has(OFFLINE_CACHE))) return [];
  return (await readIndex(await caches.open(OFFLINE_CACHE))).sort((a, b) => b.savedAt - a.savedAt);
}

export async function isOffline(path: string): Promise<boolean> {
  return (await listOffline()).some((p) => p.path === path);
}

/** Save the page the reader is on (call from that page). `more`: files it would only ask for later (a language's runtime). */
export async function saveOffline(title: string, more: string[] = []): Promise<void> {
  if (!offlineSupported()) throw new Error("unsupported");
  await worker();
  const path = location.pathname;
  const cache = await caches.open(OFFLINE_CACHE);
  const html = await fetch(path, { credentials: "same-origin", cache: "no-store", headers: { accept: "text/html" } });
  if (!html.ok) throw new Error(`page ${html.status}`);
  await cache.put(path, html);
  const assets = [...new Set([...pageAssets(), ...more])];
  // One by one: a single failed file shouldn't lose the rest. Already-cached immutable files are skipped.
  await Promise.all(
    assets.map(async (a) => {
      if (a.startsWith("/_next/static/") && (await cache.match(a))) return;
      const r = await fetch(a, { credentials: "same-origin" }).catch(() => null);
      if (r?.ok) await cache.put(a, r);
      else if (more.includes(a)) throw new Error(`file ${a}`);
    }),
  );
  const list = (await readIndex(cache)).filter((p) => p.path !== path);
  list.push({ path, title: title.slice(0, 200), savedAt: Date.now(), assets });
  await writeIndex(cache, list);
}

/** Remove one saved page and the files no other saved page uses. */
export async function removeOffline(path: string): Promise<void> {
  if (!offlineSupported()) return;
  const cache = await caches.open(OFFLINE_CACHE);
  const list = await readIndex(cache);
  const gone = list.find((p) => p.path === path);
  const rest = list.filter((p) => p.path !== path);
  const kept = new Set(rest.flatMap((p) => p.assets));
  await cache.delete(path);
  await Promise.all((gone?.assets ?? []).filter((a) => !kept.has(a)).map((a) => cache.delete(a)));
  await writeIndex(cache, rest);
}

/** Forget everything saved on this device (sign-out: the copies can show the reader's name). */
export async function clearOffline(): Promise<void> {
  if (typeof window !== "undefined" && "caches" in window) await caches.delete(OFFLINE_CACHE).catch(() => false);
}
