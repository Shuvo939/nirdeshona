import { levelCategory } from "@/lib/feed/learn-rules";
import { takesSubject, type Studies } from "@/lib/syllabus/choices";

import type { OpenRules } from "./behaviour-apply";
import type { SumRule } from "./same";

/*
 * What Disha may tell everybody, in small files a phone can load (pure, tested in shard-rules.test.ts): which
 * file a thing goes into, how a group of things becomes files, and which files are worth loading for this reader.
 * Nothing personal and nothing paid ever goes into them (docs/DISHA_DATA.md).
 */

/** An answer kept for everybody. Short names: thousands of them travel. */
export type ShardAnswer = {
  i: string; q: string;
  /** What it is found by (lib/help/same). */ k: string[];
  /** Its versions; and told another way. */ v: string[]; f?: Record<string, string>;
  r?: SumRule; s?: { title: string; path: string }[];
  /** Checked twice. */ c?: 1;
  /** Before everything else; passed to a person. */ w?: 1; h?: 1;
  /** An editor's words that should find it. */ a?: string[]; y?: string[];
  /** Not after this (ms). */ x?: number;
  /** Its chapter, when known. */ p?: string;
};
/** Something to open: kind, title, line under it, address. */
export type ShardCard = { k: string; t: string; s?: string; p: string; /** Begins, ends (ms). */ b?: number; x?: number };
export type ShardDoc = { id: string; title: string; summary: string | null; body: string; keywords: string[]; slug: string };
export type Shard = { g: string; a?: ShardAnswer[]; c?: ShardCard[]; d?: ShardDoc[] };

/** The list of files of one language: [name, compressed bytes, chapter?]. `core` is for everybody. */
export type ShardFile = [hash: string, bytes: number, chapter?: string];
export type Manifest = {
  v: 1;
  groups: Record<string, ShardFile[]>;
  rules: OpenRules;
  /** Said from here, as they are asked every day: the prices, Free beside Pro, the live exams to come. */
  say: { prices: string; compare: string; live: { slug: string; title: string; at: number | null; end: number }[] };
};

/** Kinds that are never cards there: live prices, members' posts, quotes (thousands, with a search of their own), what the code holds already. */
const NOT_CARDS = new Set(["quote", "quote-author", "day", "post", "plan", "package", "credit-pack", "answer"]);
/** Small, and useful to everybody. */
const CORE = new Set(["page", "tool", "help", "category", "group", "course"]);
const base = (subject: string) => subject.replace(/\d+$/, "");
/** A level's own name when no exam family fits ("class-8"). */
export const familyOf = (level: string | null | undefined): string | null => levelCategory(level) ?? (level || null);

export type Placed = { kind: string; locale: string; access: string; level: string | null; subject: string | null; topics: string[]; /** An editor's answer: always at hand. */ core?: boolean };
/** Which group of files this belongs to; empty: none. */
export function shardOf(d: Placed): string {
  if (d.access !== "all" || NOT_CARDS.has(d.kind)) return "";
  if (d.core || CORE.has(d.kind)) return `${d.locale}/core`;
  const topic = (key: string) => {
    const all = d.topics.filter((t) => t.startsWith(key));
    return all.length === 1 ? all[0]!.slice(key.length) : null;
  };
  const level = familyOf(d.level) ?? topic("lvl:");
  const subject = d.subject ? base(d.subject) : topic("sub:");
  return `${d.locale}/${level ?? "any"}/${subject ?? "any"}`;
}

/** As text; about a fifth of it travels. */
const FILE_MAX = 160_000;
type Item = { chapter?: string | null; key: string; add: (to: Shard) => void; size: number };
const bucket = (s: string, n: number) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % n;
/** One file for a small group; a big one by chapter, and a big chapter in parts. The same content always gives the same files. */
export function pack(g: string, items: Item[]): { chapter: string | null; shard: Shard; n: number }[] {
  const make = (list: Item[], chapter: string | null) => {
    const shard: Shard = { g };
    for (const i of [...list].sort((a, b) => (a.key < b.key ? -1 : 1))) i.add(shard);
    return { chapter, shard, n: list.length };
  };
  const size = (list: Item[]) => list.reduce((n, i) => n + i.size, 0);
  const parts = (list: Item[], chapter: string | null) => {
    const n = Math.ceil(size(list) / FILE_MAX);
    if (n <= 1) return [make(list, chapter)];
    return Array.from({ length: n }, (_, i) => list.filter((x) => bucket(x.key, n) === i)).flatMap((l) => (l.length ? [make(l, chapter)] : []));
  };
  if (!items.length) return [];
  if (size(items) <= FILE_MAX) return [make(items, null)];
  const by = new Map<string, Item[]>();
  for (const i of items) (by.get(i.chapter ?? "") ?? by.set(i.chapter ?? "", []).get(i.chapter ?? "")!).push(i);
  return [...by].sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([c, list]) => parts(list, c || null));
}
const text = (v: object) => JSON.stringify(v).length;
export const answerItem = (a: ShardAnswer): Item => ({ key: `a${a.i}`, chapter: a.p, size: text(a), add: (s) => void (s.a ??= []).push(a) });
export const cardItem = (c: ShardCard, ref: string, chapter?: string | null): Item => ({ key: `c${c.k}${ref}`, chapter, size: text(c), add: (s) => void (s.c ??= []).push(c) });
export const docItem = (d: ShardDoc): Item => ({ key: `d${d.id}`, size: text(d), add: (s) => void (s.d ??= []).push(d) });

/* ---------------------------------------------------------------- which files for this reader */

export type At = { level?: string | null; subject?: string | null; chapter?: string | null };
/** What choosing needs to know. It stays on the device. */
export type Reader = Studies & {
  /** What the open page is about. */ page?: At | null;
  /** Weakest first. */ weak?: At[];
  courses?: At[];
  /** Read or asked about lately here (guests too). */ lately?: At[];
  /** The phone asks to save data. */ saver?: boolean;
};
/** With the worker's own code (about 110 KB) the first opening stays under 200 KB. */
export const FIRST_BYTES = 80_000;
const ALL_BYTES = 1_500_000;

export type Wanted = { first: string[]; later: string[] };
/** The files to load: at once, and when the phone is idle. Another class's subjects are never among them. */
export function choose(m: Pick<Manifest, "groups">, r: Reader): Wanted {
  const mine = familyOf(r.level);
  const names = Object.keys(m.groups);
  const near: { group: string; chapter?: string | null }[] = [];
  const at = (a: At | null | undefined, any = false) => {
    if (!a?.subject && !a?.level) return;
    const level = familyOf(a.level) ?? mine;
    const subject = a.subject ? base(a.subject) : null;
    for (const g of names) {
      const [l, s] = g.split("/");
      if (l === "core" || (l !== level && l !== "any") || (l === "any" && s === "any")) continue;
      if (subject ? s === subject : any && l === level) near.push({ group: g, chapter: a.chapter });
    }
  };
  at(r.page, true);
  r.weak?.forEach((a) => at(a));
  r.courses?.forEach((a) => at(a));
  r.lately?.slice(0, 3).forEach((a) => at(a));

  const own = names.filter((g) => {
    const [l, s = "any"] = g.split("/");
    if (l === "core") return false;
    if (l === "any") return s === "any" || (!!mine && takesSubject(s, r));
    return l === mine && (s === "any" || takesSubject(s, r));
  });
  // Their own class before what fits every class.
  own.sort((a, b) => Number(a.startsWith("any/")) - Number(b.startsWith("any/")) || (a < b ? -1 : 1));

  const order: { hash: string; bytes: number }[] = [];
  const add = (g: string, chapter?: string | null) => {
    const files = m.groups[g] ?? [];
    const here = chapter ? files.filter((f) => f[2] === chapter) : [];
    for (const f of here.length ? here : files) if (!order.some((o) => o.hash === f[0])) order.push({ hash: f[0], bytes: f[1] });
  };
  const core: string[] = [];
  let spent = 0;
  for (const f of m.groups.core ?? []) {
    core.push(f[0]);
    spent += f[1];
  }
  for (const n of near) add(n.group, n.chapter);
  const urgent = new Set(order.map((o) => o.hash));
  for (const g of own) add(g);
  const first = [...core];
  const later: string[] = [];
  let all = spent;
  for (const o of order) {
    if (spent + o.bytes <= FIRST_BYTES && !later.length) {
      first.push(o.hash);
      spent += o.bytes;
      all += o.bytes;
    } else if ((!r.saver || urgent.has(o.hash)) && all + o.bytes <= ALL_BYTES) {
      later.push(o.hash);
      all += o.bytes;
    }
  }
  return { first, later };
}
