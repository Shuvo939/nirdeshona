import { askedWorth, PARTS_ASKED, type PartsAsked } from "./parts-set";
import type { SetRow } from "./sets";

/*
 * An exam of the learner's own choosing (docs/EXAMS.md, 2.3): which questions of the paper, how many of each, from which sets. Pure and
 * browser-safe: the page counts with it, the server chooses with it (./papers.ts), so both always say the same.
 */
export const SOURCES = ["all", "new", "wrong"] as const;
export type Source = (typeof SOURCES)[number];
export type Level = 0 | 1 | 2 | 3;
export type Own = {
  /** How many whole questions of each item. */
  pick: Record<string, number>;
  /** All sets, those never tried, or those with mistakes last time. */
  source: Source;
  /** 0: every level. */
  level: Level;
  minutes: number | null;
  show: "end" | "each";
  /** Of questions in parts: all of them, or only ক and খ, or গ and ঘ. Missing: all. */
  asked?: PartsAsked;
};
/** Most whole questions of one item, and in the whole paper. */
export const MAX_EACH = 10;
export const MAX_SETS = 40;
export const MAX_MINUTES = 600;

/** A board paper: 100 marks in 180 minutes. */
export const MINUTES_A_MARK = 1.8;
export const minutesFor = (marks: number, pace = 1) => Math.ceil(marks * MINUTES_A_MARK * pace);

/** What the learner did with a set so far. */
export type Tried = Record<string, { last: number; total: number } | undefined>;
type Item = { id: string; rows: SetRow[] };

/** The sets of an item an own exam may take. `most`: how many of each item are open to this learner. */
export const poolOf = (item: Item, own: Pick<Own, "source" | "level">, tried: Tried, most = Infinity) =>
  item.rows.filter((r) => {
    if (r.use || r.n > most || (own.level && r.level !== own.level)) return false;
    const t = tried[r.key];
    return own.source === "all" ? true : own.source === "new" ? !t : !!t && t.last < t.total;
  });

/** The paper's sets, in the order of the course's own paper: never tried ones first, chance decides the rest. */
export function chooseSets(items: Item[], own: Own, tried: Tried, most = Infinity, rand: () => number = Math.random): string[] {
  const out: string[] = [];
  for (const item of items) {
    const n = Math.min(MAX_EACH, Math.floor(own.pick[item.id] ?? 0));
    if (n <= 0) continue;
    const pool = poolOf(item, own, tried, most).map((r) => ({ r, at: (tried[r.key] ? 1 : 0) + rand() }));
    out.push(...pool.sort((a, b) => a.at - b.at).slice(0, n).map((x) => x.r.slug));
  }
  return out.slice(0, MAX_SETS);
}

/** What a whole question is worth in this exam, and the board's minutes for it. */
export const worthIn = (item: { worth: number; parts?: true }, own: Pick<Own, "asked">) => (item.parts ? askedWorth(item.worth, own.asked) : item.worth);

/** How many questions the paper will really have, its marks and the board's minutes for them. */
export function sizeOf(items: (Item & { worth: number; pace?: number; parts?: true })[], own: Own, tried: Tried, most = Infinity) {
  let sets = 0;
  let marks = 0;
  let short = 0;
  let minutes = 0;
  for (const item of items) {
    const want = own.pick[item.id] ?? 0;
    const has = Math.min(want, poolOf(item, own, tried, most).length);
    sets += has;
    marks += has * worthIn(item, own);
    minutes += has * worthIn(item, own) * (item.pace ?? MINUTES_A_MARK);
    short += want - has;
  }
  return { sets, marks, short, minutes };
}

/** The choice as an address, for a link and for one kept by name: "verbs.2-articles.1~all~0~45~end". */
export const packOwn = (o: Own) =>
  [Object.entries(o.pick).filter(([, n]) => n > 0).map(([id, n]) => `${id}.${n}`).join("-"), o.source, o.level, o.minutes ?? 0, o.show, ...(o.asked && o.asked !== "all" ? [o.asked] : [])].join("~");
export function unpackOwn(text: string | null | undefined): Own | null {
  const [picks, source, level, minutes, show, asked] = (text ?? "").slice(0, 600).split("~");
  if (!show || !(SOURCES as readonly string[]).includes(source) || !/^[0-3]$/.test(level) || !/^\d{1,3}$/.test(minutes) || (show !== "end" && show !== "each")) return null;
  const pick: Record<string, number> = {};
  for (const p of picks.split("-")) {
    const m = /^([a-z0-9]{2,20})\.(\d{1,2})$/.exec(p);
    if (m) pick[m[1]] = Math.min(MAX_EACH, Number(m[2]));
  }
  if (!Object.keys(pick).length) return null;
  return { pick, source: source as Source, level: Number(level) as Level, minutes: Number(minutes) ? Math.min(MAX_MINUTES, Number(minutes)) : null, show, ...((PARTS_ASKED as readonly string[]).includes(asked ?? "") && asked !== "all" ? { asked: asked as PartsAsked } : {}) };
}

/** How the learner stands in an item: whole questions tried, and the share of right answers in the last tries. Null: none tried. */
export function standing(item: Item, tried: Tried): { done: number; part: number } | null {
  const had = item.rows.filter((r) => !r.use).flatMap((r) => tried[r.key] ?? []).filter((t) => t.total > 0);
  return had.length ? { done: had.length, part: had.reduce((s, t) => s + t.last / t.total, 0) / had.length } : null;
}
/** The items to work on first: the lowest standings under 80%, two at most. */
export const weakest = <T extends Item>(items: T[], tried: Tried, most = 2) =>
  items
    .flatMap((item) => {
      const s = standing(item, tried);
      return s && s.part < 0.8 ? [{ item, ...s }] : [];
    })
    .sort((a, b) => a.part - b.part)
    .slice(0, most);

/** As many whole questions as fit in the time, one of each item from the weakest up. */
export function quickPick(items: (Item & { worth: number; pace?: number })[], tried: Tried, minutes: number): Record<string, number> {
  const pick: Record<string, number> = {};
  let left = minutes;
  const order = [...items].map((item, i) => ({ item, at: standing(item, tried)?.part ?? 0.5, i })).sort((a, b) => a.at - b.at || a.i - b.i);
  for (const { item } of order) {
    const need = Math.ceil(item.worth * (item.pace ?? MINUTES_A_MARK));
    if (need > left) continue;
    pick[item.id] = 1;
    left -= need;
  }
  return pick;
}

/** The sets with mistakes last time, as an exam without a clock: two of an item, ten items at most. `sets`: how many there are in all. */
export function wrongAgain(items: Item[], tried: Tried): { sets: number; own: Own } {
  const has = items.map((i) => ({ id: i.id, n: poolOf(i, { source: "wrong", level: 0 }, tried).length })).filter((x) => x.n);
  return { sets: has.reduce((s, x) => s + x.n, 0), own: { pick: Object.fromEntries(has.slice(0, 10).map((x) => [x.id, Math.min(2, x.n)])), source: "wrong", level: 0, minutes: null, show: "each" } };
}
