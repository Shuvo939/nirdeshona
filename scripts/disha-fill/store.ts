import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { LocalStore, localReply } from "@/lib/help/local";
import { DEFAULT_BEHAVIOUR } from "@/lib/help/behaviour-rules";
import type { ShardAnswer } from "@/lib/help/shard-rules";
import type { Lang } from "@/lib/help/agent-core";

import { keysFor, ruleOf, type Checked, type Item } from "./item";

/* Files of a batch (data/<batch>/, never in the repo) and a reader's browser filled with them. */
const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA = join(HERE, "data");
export const dirOf = (batch: string) => join(DATA, batch);
export const json = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
export const batches = () => (existsSync(DATA) ? readdirSync(DATA).filter((d) => /^b\d{3}$/.test(d)).sort() : []);
/** Every answer of a batch, as its writers left it. */
export function written(batch: string): (Item & { id: string; file: string })[] {
  const dir = join(dirOf(batch), "write");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().flatMap((f) => json<Item[]>(join(dir, f)).map((i, n) => ({ ...i, id: `${f.slice(0, -5)}-${String(n + 1).padStart(2, "0")}`, file: f })));
}
/** What the second and third readers said, by id; the last word counts. */
export function verdicts(batch: string): Record<string, Checked> {
  const f = join(dirOf(batch), "verdicts.json");
  return existsSync(f) ? json<Record<string, Checked>>(f) : {};
}
export const pathsKnown = () => new Set<string>(["/", ...json<string[]>(join(DATA, "paths.json"))]);

export const asShard = (i: Item & { id: string }): ShardAnswer => {
  const rule = ruleOf(i);
  return { i: i.id, q: i.q, k: keysFor(i), v: [i.answer], f: { short: i.short, simple: i.simple, ...(i.detail && { detail: i.detail }) }, c: 1, ...(rule && { r: rule }), ...(i.links?.length && { s: i.links }) };
};
const LIST = {
  rules: { on: true, offMessage: { bn: "", en: "" }, guests: true, hidden: [], notice: { bn: "", en: "", href: "", until: "" }, banned: [], bannedReply: DEFAULT_BEHAVIOUR.bannedReply, handoff: [], greeting: DEFAULT_BEHAVIOUR.greeting, starters: {} },
  say: { prices: "prices", compare: "compare", live: [] },
};
/** Disha in a browser that has loaded these answers; asked as a guest on the home page. */
export function browserWith(items: (Item & { id: string })[]) {
  const stores = Object.fromEntries((["bn", "en"] as const).map((l) => {
    const s = new LocalStore(l);
    s.add("fill", { g: `${l}/any/any`, a: items.filter((i) => i.lang === l).map(asShard) });
    return [l, s];
  })) as Record<Lang, LocalStore>;
  return async (message: string, locale: Lang) => {
    for (const l of locale === "bn" ? (["bn", "en"] as const) : (["en", "bn"] as const)) {
      const r = await localReply({ message, locale, history: [], path: `/${locale}`, member: false }, stores[l], LIST as never);
      if (r) return { source: r.source, id: r.sourceId?.startsWith("learned:") ? r.sourceId.slice(8) : (r.sourceId ?? null), text: r.text };
    }
    return null;
  };
}
