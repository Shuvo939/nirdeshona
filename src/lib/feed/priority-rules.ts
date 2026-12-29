/*
 * Priority: how good a thing is for people here, 1–100. One rule for every section (quotes now; posts, exams,
 * courses, groups, tools and Disha's suggestions later). Pure; lib/feed/priority.ts stores it.
 *
 *   order for one reader = priority × their interest × what the day asks for
 *
 * The start is a judgement with its reasons kept. After that readers move it: what they did, as a share of the
 * people it was shown to. Each person is one voice, small numbers move little, and old use fades.
 */

export const USE_KINDS = ["shown", "stay", "like", "copy", "save", "share", "picture", "less"] as const;
export type UseKind = (typeof USE_KINDS)[number];

/** What one person's best act is worth. Taking it along (a picture, a share, a copy) says most. */
export const WORTH: Record<Exclude<UseKind, "shown">, number> = { picture: 6, share: 6, copy: 5, save: 5, like: 2.5, stay: 0.8, less: -6 };
/** Shown this often without any act: passed over. */
export const PASSED_AFTER = 3;
const PASSED = -0.6;

/** Use counts half after this many days, and is forgotten after a few of them. */
export const USE_HALF_LIFE = 45;
export const USE_KEPT_DAYS = 180;

export type Use = { kind: UseKind; n: number; /** Days ago. */ days: number };

/** One person's voice on one item: their strongest act, once, however often they tapped. */
export function voice(uses: Use[]): { worth: number; weight: number; act: UseKind | "passed" | null } {
  const fade = (d: number) => Math.pow(0.5, Math.max(0, d) / USE_HALF_LIFE);
  const weight = Math.max(0, ...uses.map((u) => fade(u.days)));
  const less = uses.find((u) => u.kind === "less");
  if (less) return { worth: WORTH.less * fade(less.days), weight, act: "less" };
  let [worth, act]: [number, UseKind | null] = [0, null];
  for (const u of uses) {
    if (u.kind === "shown" || u.kind === "less") continue;
    const w = WORTH[u.kind] * fade(u.days);
    if (w > worth) [worth, act] = [w, u.kind];
  }
  if (act) return { worth, weight, act };
  const seen = uses.find((u) => u.kind === "shown");
  return seen && seen.n >= PASSED_AFTER ? { worth: PASSED * fade(seen.days), weight, act: "passed" } : { worth: 0, weight, act: null };
}

export type Tally = { /** People it was shown to, faded. */ people: number; /** What they did, in WORTH. */ worth: number; /** People per act. */ acts: Record<string, number> };

export function tally(byPerson: Use[][]): Tally {
  const t: Tally = { people: 0, worth: 0, acts: {} };
  for (const uses of byPerson) {
    const v = voice(uses);
    t.people += v.weight;
    t.worth += v.worth;
    if (v.act) t.acts[v.act] = (t.acts[v.act] ?? 0) + 1;
  }
  return t;
}

/** How much proof it takes to move a score by a clear step, in WORTH. */
const DOUBT = 12;
const STEP = 20;

/**
 * The score after use. `usual` is what one viewer is worth on average in this section, so an item is measured
 * against its neighbours: twice the usual goes up a step, half of it goes down one.
 */
export function moved(start: number, t: Pick<Tally, "people" | "worth">, usual: number): number {
  const expected = t.people * Math.max(0.05, usual);
  const lift = Math.max(0.05, (t.worth + DOUBT) / (expected + DOUBT));
  return clamp(start + STEP * Math.log2(lift));
}

export const clamp = (n: number) => Math.round(Math.min(100, Math.max(1, n)) * 10) / 10;

/** Until it met this many people, a new item is lifted a little so that it can show what it is worth. */
export const NEW_UNTIL = 20;

/** The factor a list multiplies with: 1 for a middling item, about 2.3 at the top, next to nothing at the bottom. */
export function priorityFactor(p: { score: number; pin?: "top" | "bottom" | null; people?: number } | undefined): number {
  if (!p) return 1;
  if (p.pin === "top") return 8;
  if (p.pin === "bottom") return 0.01;
  const chance = 1 + 0.3 * Math.max(0, 1 - (p.people ?? 0) / NEW_UNTIL);
  return Math.pow(p.score / 50, 1.2) * chance;
}

/**
 * About two in every ten from outside what the reader knows: at the 5th and 10th place of each ten, unless
 * something new already stood in the last four. Everything else keeps its order.
 */
export function withNewTastes<T>(list: T[], isNew: (x: T) => boolean): T[] {
  const left = [...list];
  const out: T[] = [];
  while (left.length) {
    let i = 0;
    if (out.length % 5 === 4 && !out.slice(-4).some(isNew)) i = Math.max(0, left.findIndex(isNew));
    out.push(...left.splice(i, 1));
  }
  return out;
}

export type Worth = { start: number; score: number; people: number; used: Record<string, number>; pin?: string | null };

/** Shown to many and used by next to nobody: worth taking out. */
export const unused = (w: Worth) => !w.pin && w.people >= 40 && w.score <= 20 && w.score < w.start - 15;

const SAY: Record<string, string> = { picture: "made a picture", share: "shared it", copy: "copied it", save: "saved it", like: "liked it", stay: "stopped to read", less: "asked for fewer like it", passed: "passed over it again and again" };
/** "Shown to about 120 people: 14 shared it, 9 saved it" for staff. */
export function whyMoved(w: Pick<Worth, "people" | "used">): string {
  const acts = Object.entries(w.used).filter(([k, n]) => n > 0 && SAY[k]).sort((a, b) => b[1] - a[1]);
  const n = Math.max(1, Math.round(w.people));
  return `Shown to about ${n} ${n === 1 ? "person" : "people"}: ${acts.length ? acts.map(([k, n]) => `${Math.round(n)} ${SAY[k]}`).join(", ") : "nobody did anything with it"}`;
}
