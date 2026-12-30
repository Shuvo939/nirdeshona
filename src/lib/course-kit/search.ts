import { searchWords, stemOf } from "@/lib/search/variants";
import type { Block, Challenge, Chapter, LabId } from "@/lib/ict/types";

import type { Kit } from "./kit";

/*
 * A course's lessons as searchable text: titles, the terms and headings inside, and the running text.
 * Made with the course's files (scripts/courses/build.ts).
 */
export type CourseEntry = {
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
export const flat = (s: string) => ` ${s.normalize("NFC").toLowerCase().replace(/[‌‍]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()} `;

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

export function lessonEntries({ id: kit, path, unit }: Kit, units: Chapter[]): CourseEntry[] {
  const out: CourseEntry[] = [];
  for (const c of units)
    for (const l of c.lessons) {
      const heads = [...new Set(l.blocks.flatMap(headings).map((h) => h.replace(/[*`$]/g, "").trim()).filter(Boolean))];
      out.push({
        id: `${kit}-${unit}${c.n}-${l.slug}`,
        kind: "lesson",
        chapter: c.n,
        title: l.title,
        path: `${path}/${c.slug}/${l.slug}`,
        heads,
        text: { title: flat(`${l.title} ${l.en} ${l.slug}`), heads: flat([...heads, ...l.objectives].join(" · ")), body: flat(strings(l.blocks).join(" ")) },
      });
    }
  return out;
}

/** Challenges by their names and tasks. */
export const challengeEntries = ({ id, path }: Kit, all: Challenge[]): CourseEntry[] =>
  all.map((x) => ({ id: `${id}-ch-${x.key}`, kind: "challenge", chapter: x.chapter, title: x.title, path: `${path}/challenges/${x.key}`, heads: [], text: { title: flat(`${x.title} ${x.lang}`), heads: " ", body: flat(x.md) } }));

/** Short Latin words must be whole words ("or" is not "for"); longer ones match from a word's start; Bangla anywhere, with its ending off. */
function has(text: string, w: string): boolean {
  if (/^[a-z0-9]+$/.test(w)) return text.includes(w.length <= 3 ? ` ${w} ` : ` ${w}`);
  return text.includes(w) || text.includes(` ${stemOf(w)}`);
}

export type CourseMatch = { entry: CourseEntry; score: number; head: string | null };

/** Entries holding every word of the query, best first: title, then terms and headings, then text. */
export function matchEntries(query: string, entries: CourseEntry[], courseWords: ReadonlySet<string>): CourseMatch[] {
  const all = searchWords(flat(query).trim());
  const words = all.some((w) => !courseWords.has(w)) ? all.filter((w) => !courseWords.has(w)) : [];
  if (!words.length) return [];
  const phrase = flat(query).trim();
  const out: CourseMatch[] = [];
  for (const entry of entries) {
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
