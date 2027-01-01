import type { Cq } from "./types";

/*
 * The text format creative questions are written in (content/ict/board-cq/*.txt, content/ict/cq/*.txt),
 * turned into the course's banks and the site's packs by scripts/content/ict-cq.ts. Pure, so a test can
 * check that the generated files still match their source.
 *
 *   = dhaka 2019                board and year (only for real board questions, worded as in the paper)
 *   # 4 3 লজিক গেইট             number, course chapter, topic; "@1" to "@3" at the end: how hard it is
 *   …stem (Markdown)…
 *   ? question of part ক        four times: ক, খ, গ, ঘ
 *   …model answer (Markdown)…
 */
export type SourceCq = Cq & { n: number; chapter: number; topic: string; /** 1 easy, 2 medium, 3 as hard as the board's. */ level?: 1 | 2 | 3 };
export type CqFile = { board: string | null; year: number | null; items: SourceCq[] };

export function parseCqFile(text: string): CqFile {
  const out: CqFile = { board: null, year: null, items: [] };
  let fence = false;
  let buf: string[] = [];
  const parts: { q: string; a: string[] }[] = [];
  let head: Pick<SourceCq, "n" | "chapter" | "topic" | "level"> | null = null;
  const flush = () => {
    if (!head) return;
    if (parts.length !== 4) throw new Error(`Question ${head.n}: ${parts.length} parts, expected 4`);
    const answers = parts.map((p) => p.a.join("\n").trim());
    const stem = buf.join("\n").trim();
    if (!stem || answers.some((a) => !a)) throw new Error(`Question ${head.n}: empty stem or answer`);
    out.items.push({
      ...head,
      stem,
      parts: parts.map((p) => p.q) as Cq["parts"],
      answers: answers as unknown as NonNullable<Cq["answers"]>,
      ...(out.board && out.year ? { board: { name: out.board, year: out.year } } : {}),
    });
    parts.length = 0;
    buf = [];
  };
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith("```")) fence = !fence;
    const h = !fence && line.match(/^# (\d+) ([1-6]) (.+)$/);
    const b = !fence && line.match(/^= ([a-z]+) (\d{4})$/);
    if (b) [out.board, out.year] = [b[1], Number(b[2])];
    else if (h) {
      flush();
      const [, topic, level] = h[3].trim().match(/^(.+?)(?:\s+@([1-3]))?$/)!;
      head = { n: Number(h[1]), chapter: Number(h[2]), topic, ...(level ? { level: Number(level) as 1 | 2 | 3 } : {}) };
    } else if (!fence && line.startsWith("? ")) parts.push({ q: line.slice(2).trim(), a: [] });
    else (parts.length ? parts[parts.length - 1].a : buf).push(line);
  }
  if (fence) throw new Error("A code fence is left open");
  flush();
  return out;
}

/** What each part is marked on: the board's own scheme (knowledge 1, understanding 2, application 3, higher skill 4). */
const DRAW = /অঙ্কন|চিত্র|প্রবাহ|ফ্লোচার্ট|বর্তনী|সার্কিট|মডেল/;
export function partPoints(k: number, q: string): string[] {
  const noPicture = DRAW.test(q) ? " (আঁকা চিত্রের বদলে লেখায় সঠিক বর্ণনাও গ্রহণযোগ্য)" : "";
  if (k === 0) return ["সঠিক সংজ্ঞা বা উত্তর"];
  if (k === 1) return ["মূল কথাটি সঠিকভাবে বলা", "কারণ বা উদাহরণসহ ব্যাখ্যা"];
  if (k === 2) return ["উদ্দীপকের বিষয় বা পদ্ধতি সঠিকভাবে শনাক্ত করা", `সঠিক ধাপ, হিসাব, কোড বা বর্ণনা${noPicture}`, "উদ্দীপকের সাথে মিলিয়ে সঠিক ফল"];
  return ["উদ্দীপকের বিষয় সঠিকভাবে শনাক্ত করা ও অবস্থান বলা", `প্রয়োজনীয় ধাপ, হিসাব, কোড বা যুক্তি${noPicture}`, "তুলনা, যাচাই বা উদাহরণসহ বিশ্লেষণ", "উদ্দীপকভিত্তিক সঠিক সিদ্ধান্ত"];
}
