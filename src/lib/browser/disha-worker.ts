import type { Lang } from "@/lib/help/agent-core";
import { careReply, localReply, localStart, LocalStore, type LocalAsk } from "@/lib/help/local";
import { choose, type Manifest, type Reader, type Shard } from "@/lib/help/shard-rules";

/*
 * Disha's own thread in the reader's browser: loads the public files that fit this reader, keeps them on the
 * device for later and for when there is no network, and answers from them (lib/help/local.ts). What it is told
 * about the reader stays here: the files it asks for have no name in them, only the mark of their content.
 */
export type ToWorker = { n: number } & ({ do: "open"; lang: Lang; reader: Reader; key: string } | { do: "more" } | { do: "ask"; ask: LocalAsk } | { do: "start"; path: string });

const CACHE = "nd-disha";
const FRESH = 5 * 60_000;
const at = (file: string) => `/api/disha/${file}.json`;

let store: LocalStore | null = null;
let list: { lang: Lang; at: number; m: Manifest } | null = null;
let later: string[] = [];
let opened = "";
let opening: Promise<void> | null = null;

const shelf = () => (typeof caches === "undefined" ? Promise.resolve(null) : caches.open(CACHE).catch(() => null));
async function get(file: string, fresh: boolean): Promise<string | null> {
  const box = await shelf();
  const kept = async () => (await box?.match(at(file)).catch(() => undefined))?.text() ?? null;
  if (!fresh) {
    const had = await kept();
    if (had) return had;
  }
  const res = await fetch(at(file), { signal: AbortSignal.timeout(fresh ? 5000 : 15_000), credentials: "omit" }).catch(() => null);
  // No network: yesterday's list is better than none.
  if (!res?.ok) return res?.status === 404 ? null : kept();
  await box?.put(at(file), res.clone()).catch(() => {});
  return res.text();
}
async function load(hash: string) {
  if (!store || store.has(hash)) return;
  const into = store;
  const text = await get(hash, false);
  if (text) into.add(hash, JSON.parse(text) as Shard);
}

async function open(lang: Lang, reader: Reader) {
  if (!list || list.lang !== lang || Date.now() - list.at > FRESH) {
    const text = await get(`list-${lang}`, true);
    if (!text) return;
    list = { lang, at: Date.now(), m: JSON.parse(text) as Manifest };
  }
  if (store?.lang !== lang) store = new LocalStore(lang);
  const want = choose(list.m, reader);
  const all = [...want.first, ...want.later];
  store.keepOnly(all);
  await Promise.all(want.first.map(load));
  later = want.later;
  // Files of another class, or of yesterday, leave the device.
  const box = await shelf();
  const keep = new Set([...all, "list-bn", "list-en"].map(at));
  for (const r of (await box?.keys()) ?? []) if (!keep.has(new URL(r.url).pathname)) await box!.delete(r);
}

async function answer(d: ToWorker): Promise<unknown> {
  switch (d.do) {
    case "open": {
      const key = `${d.lang}:${d.key}`;
      if (key === opened && list && Date.now() - list.at < FRESH) return true;
      opened = key;
      opening = open(d.lang, d.reader).finally(() => (opening = null));
      await opening;
      return !!list;
    }
    case "more":
      for (const h of later.splice(0)) await load(h).catch(() => {});
      return store?.size ?? 0;
    case "start":
      await opening?.catch(() => {});
      return list ? localStart(list.m, d.path, list.lang) : null;
    case "ask": {
      const care = careReply(d.ask.message, /[\u0980-\u09ff]/.test(d.ask.message) ? "bn" : d.ask.locale);
      if (care) return care;
      if (opening) await Promise.race([opening.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
      return localReply(d.ask, store, list?.m ?? null);
    }
  }
}

self.onmessage = async (e: MessageEvent<ToWorker>) => {
  const out = await answer(e.data).catch((err: unknown) => (console.warn("[disha]", err), null));
  self.postMessage({ n: e.data.n, out });
};
