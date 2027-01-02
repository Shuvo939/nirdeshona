/*
 * Finding by meaning (pure): what of a thing is turned into numbers, and which of the near ones are near enough.
 * The limits were measured on 2 Jan 2027 with 2,346 things of the live site, 40 questions in other words than the
 * texts use and 14 about things we don't have: 30 of 40 got the right thing and none of the 14 got anything.
 */
export const MEANING_MODEL = "@cf/baai/bge-m3";
export const MEANING_SIZE = 1024;
const TEXT_MAX = 1500;

/** Kinds worth finding this way. Prices, kept answers and days have their own ways; an author is found by name. */
export const MEANING_KINDS = ["article", "category", "exam", "course", "lesson", "chapter", "document", "quote", "group", "post", "circular", "notice", "survey", "opening", "help", "tool", "guide", "ict-lab", "ict-challenge", "rule", "answer", "page"];

export const meaningText = (r: { title: string; sub: string | null; body: string }) => [r.title, r.sub, r.body].filter(Boolean).join("\n").slice(0, TEXT_MAX);

const NEAR = 0.57;
/** A title of one or two words ("চাকরি") is near to everything. */
const SHORT = 60;
const SHORT_LOSS = 0.05;
/** Further than this behind the nearest one it is about something else. */
const GAP = 0.06;

export const isShort = (text: string) => text.length < SHORT;

export function nearEnough<T extends { near: number; short: boolean }>(rows: readonly T[], limit: number, least = NEAR): T[] {
  const list = rows.map((r) => ({ r, s: r.near - (r.short ? SHORT_LOSS : 0) })).sort((a, b) => b.s - a.s);
  return list.filter((x) => x.s >= least && x.s >= list[0]!.s - GAP).slice(0, limit).map((x) => x.r);
}

/** pgvector's own way of writing one. */
export const vectorText = (v: readonly number[]) => `[${v.map((x) => Math.round(x * 1e6) / 1e6).join(",")}]`;

/** One spelling of a question, so the same one is turned into numbers once. */
export const queryKey = (q: string) => q.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 200);
