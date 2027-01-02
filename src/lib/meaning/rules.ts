/*
 * Finding by meaning (pure): what of a thing is turned into numbers, and which of the near ones are near enough.
 * The limits were measured on 2 Jan 2027 with 2,346 things of the live site, 40 questions in other words than the
 * texts use and 14 about things we don't have: 30 of 40 got the right thing and none of the 14 got anything.
 */
import { normalizeText } from "@/lib/exam/dedupe";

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

/** A question as it is compared: its words and its options, without pictures, signs and tables' lines. */
const plain = (s: string) => s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#*_`|>]/g, " ").replace(/\s+/g, " ").trim();
export const questionText = (stem: string, options: readonly string[]) => [plain(stem), options.map(plain).filter(Boolean).join(" / ")].filter(Boolean).join("\n").slice(0, TEXT_MAX);
/**
 * Two questions of one subject this near, with the same right answer, probably ask the same thing. Nearness alone
 * doesn't tell (2 Jan 2027, 1,264 questions): "the standard of Wi-Fi" and "… of WiMAX" are 0.93 alike, while two
 * ways of asking who made HTML are 0.84.
 */
export const SAME_QUESTION = 0.84;
/** "i ও ii" is the right answer of a hundred different questions. */
export const onlyStatements = (answer: string) => /^[\siv,.;ওএবংand|]*$/i.test(answer);
const said = (answers: readonly string[]) => answers.map((a) => (a.includes("$") ? a.replace(/\s+/g, "") : normalizeText(a) || a.trim())).filter(Boolean).sort().join("|");
/** Do the right answers of two questions say the same? */
export function sameAnswer(a: readonly string[], b: readonly string[]): boolean {
  const [x, y] = [said(a), said(b)];
  return !!x && x === y && !onlyStatements(a.join(" "));
}

/** How alike two posts are, 0 to 1, from how near they are: most posts of the site are 0.4 to 0.55 from each other. */
export const likeness = (near: number) => Math.round(Math.min(1, Math.max(0, (near - 0.55) / 0.2)) * 100) / 100;
/** A post takes the topic of the nearest blog post from TOPIC_SURE, or from TOPIC_NEAR when the next ones agree. */
export const TOPIC_NEAR = 0.58;
export const TOPIC_SURE = 0.66;

/** pgvector's own way of writing one. */
export const vectorText = (v: readonly number[]) => `[${v.map((x) => Math.round(x * 1e6) / 1e6).join(",")}]`;

/** One spelling of a question, so the same one is turned into numbers once. */
export const queryKey = (q: string) => q.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 200);
