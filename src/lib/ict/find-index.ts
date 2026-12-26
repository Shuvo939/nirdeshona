import { searchWords, stemOf } from "@/lib/search/variants";

import { CHALLENGES } from "./challenges";
import { CHAPTERS } from "./content";
import { LAB_LIST } from "./labs";
import type { Block, LabId } from "./types";

/*
 * Every lesson, lab and challenge of the HSC ICT course as searchable text: titles, the terms and headings
 * inside, and the running text. Built once per isolate, on the first search (never at start-up).
 */
export type IctEntry = {
  id: string;
  kind: "lesson" | "lab" | "challenge";
  chapter: number;
  title: string;
  path: string;
  lab?: LabId;
  /** The terms and headings inside, as written (one of them explains a match). */
  heads: string[];
  text: { title: string; heads: string; body: string };
};

/** Lower case, letters and digits only, one space between words and around the whole. */
const flat = (s: string) => ` ${s.normalize("NFC").toLowerCase().replace(/[‌‍]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()} `;

// Not reading text: ids, code and settings.
const SKIP = new Set(["t", "lab", "fig", "pic", "lang", "code", "props", "input", "q"]);
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) strings(x, out);
  return out;
}
function headings(b: Block): string[] {
  const own = "title" in b && typeof b.title === "string" ? [b.title] : [];
  if (b.t === "def") return [b.term, b.en ?? ""];
  if (b.t === "cards" || b.t === "steps") return [...own, ...b.items.map((x) => x.title)];
  if (b.t === "tabs") return b.tabs.map((x) => x.title);
  if (b.t === "compare") return [b.left.title, b.right.title];
  if (b.t === "md") return [...b.md.matchAll(/^#{2,4}\s+(.+)$/gm)].map((m) => m[1]);
  return own;
}

function build(): IctEntry[] {
  const out: IctEntry[] = [];
  for (const c of CHAPTERS)
    for (const l of c.lessons) {
      const heads = [...new Set(l.blocks.flatMap(headings).map((h) => h.replace(/[*`$]/g, "").trim()).filter(Boolean))];
      out.push({
        id: `ict-ch${c.n}-${l.slug}`,
        kind: "lesson",
        chapter: c.n,
        title: l.title,
        path: `/ict/${c.slug}/${l.slug}`,
        heads,
        text: { title: flat(`${l.title} ${l.en} ${l.slug}`), heads: flat([...heads, ...l.objectives].join(" · ")), body: flat(strings(l.blocks).join(" ")) },
      });
    }
  for (const x of CHALLENGES) out.push({ id: `ict-ch-${x.key}`, kind: "challenge", chapter: x.chapter, title: x.title, path: `/ict/challenges/${x.key}`, heads: [], text: { title: flat(`${x.title} ${x.lang}`), heads: " ", body: flat(x.md) } });
  return out;
}
let cache: IctEntry[] | null = null;

/** Labs have their names in the dictionary, so the caller passes them. */
export const labEntries = (names: Record<LabId, string>): IctEntry[] =>
  LAB_LIST.map(({ id, chapter }) => ({ id: `ict-lab-${id}`, kind: "lab", chapter, title: names[id], path: `/ict/lab/${id}`, lab: id, heads: [], text: { title: flat(`${names[id]} ${id} lab ল্যাব`), heads: " ", body: " " } }));

/** Short Latin words must be whole words ("or" is not "for"); longer ones match from a word's start; Bangla anywhere, with its ending off. */
function has(text: string, w: string): boolean {
  if (/^[a-z0-9]+$/.test(w)) return text.includes(w.length <= 3 ? ` ${w} ` : ` ${w}`);
  return text.includes(w) || text.includes(` ${stemOf(w)}`);
}

// Words that only name the course: "ict nand gate" looks for the gate.
const COURSE_WORDS = new Set(["ict", "hsc", "আইসিটি", "আইসিটির", "এইচএসসি"]);

export type IctMatch = { entry: IctEntry; score: number; head: string | null };

/** Entries holding every word of the query, best first: title, then terms and headings, then text. */
export function matchIct(query: string, extra: IctEntry[] = []): IctMatch[] {
  const all = searchWords(flat(query).trim());
  const words = all.some((w) => !COURSE_WORDS.has(w)) ? all.filter((w) => !COURSE_WORDS.has(w)) : [];
  if (!words.length) return [];
  const phrase = flat(query).trim();
  cache ??= build();
  const out: IctMatch[] = [];
  for (const entry of [...cache, ...extra]) {
    let score = 0;
    for (const w of words) {
      const s = has(entry.text.title, w) ? 10 : has(entry.text.heads, w) ? 5 : has(entry.text.body, w) ? 1 : 0;
      if (!s) {
        score = 0;
        break;
      }
      score += s;
    }
    if (!score) continue;
    score /= words.length;
    if (entry.text.title.includes(phrase)) score += entry.text.title.startsWith(` ${phrase} `) ? 12 : 8;
    else if (entry.text.heads.includes(phrase)) score += 4;
    else if (entry.text.body.includes(phrase)) score += 1;
    const head = words.every((w) => has(entry.text.title, w)) ? null : (entry.heads.find((h) => words.every((w) => has(flat(h), w))) ?? null);
    out.push({ entry, score, head });
  }
  return out.sort((a, b) => b.score - a.score);
}
