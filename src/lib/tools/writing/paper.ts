import { zip } from "@/lib/browser/zip";

import { pack, wordKit } from "../cv/docx";
import type { Run } from "./refs";

/*
 * What is written in the editor, as a page: a few light marks (# heading, - list, **bold**, *italic*)
 * and the rest as it stands. The preview, the PDF and the Word file all read these blocks.
 */
export type Span = { t: string; b?: boolean; i?: boolean };
export type Block = { kind: "h1" | "h2" | "p" | "li" | "ol" | "gap"; spans: Span[]; n?: string };

const spans = (line: string): Span[] =>
  line
    .split(/(\*\*[^*\n]+\*\*|(?<![*\p{L}\p{N}])\*[^*\s](?:[^*\n]*[^*\s])?\*(?![*\p{L}\p{N}]))/u)
    .filter(Boolean)
    .map((s) => (/^\*\*[^*]+\*\*$/.test(s) ? { t: s.slice(2, -2), b: true } : /^\*[^*]+\*$/.test(s) ? { t: s.slice(1, -1), i: true } : { t: s }));

export function blocksOf(text: string): Block[] {
  return text.split("\n").map((line): Block => {
    if (!line.trim()) return { kind: "gap", spans: [] };
    const h = line.match(/^(#{1,2})\s+(.+)$/);
    if (h) return { kind: h[1].length === 1 ? "h1" : "h2", spans: spans(h[2]) };
    const li = line.match(/^\s*[-•]\s+(.+)$/);
    if (li) return { kind: "li", spans: spans(li[1]) };
    const ol = line.match(/^\s*([0-9০-৯]{1,3}[.)।])\s+(.+)$/);
    if (ol) return { kind: "ol", n: ol[1], spans: spans(ol[2]) };
    return { kind: "p", spans: spans(line) };
  });
}
/** The words alone: what is counted, copied and saved as .txt. */
export const bare = (text: string) =>
  /[*#]/.test(text) ? blocksOf(text).map((b) => (b.kind === "li" ? "- " : b.n ? `${b.n} ` : "") + b.spans.map((s) => s.t).join("")).join("\n") : text;

const PAGE = { w: 11906, h: 16838, side: 1300, top: 1300 };
export function paperDocx(text: string, fonts: { latin?: string } = {}) {
  const { run, para } = wordKit(24);
  const body = blocksOf(text)
    .map((b) => {
      const size = b.kind === "h1" ? 34 : b.kind === "h2" ? 28 : 24;
      const head = b.kind === "h1" || b.kind === "h2";
      const runs = (b.n ? run(`${b.n} `) : "") + b.spans.map((s) => run(s.t, { b: s.b || head, i: s.i, size })).join("");
      return para(runs, { after: b.kind === "gap" ? 0 : head ? 120 : 100, before: head ? 160 : 0, bullet: b.kind === "li", keep: head });
    })
    .join("");
  return zip(pack(body, { base: 24, latin: fonts.latin ?? "Calibri", bangla: "Nirmala UI", page: PAGE, photo: null }));
}
/** The same letters, not a mark read: for text written in Bijoy, where * and # may be letters. */
export function rawDocx(text: string, latin: string) {
  const { run, para } = wordKit(28);
  return zip(pack(text.split("\n").map((l) => para(run(l), { after: 80 })).join(""), { base: 28, latin, bangla: "Nirmala UI", page: PAGE, photo: null }));
}
export function refsDocx(title: string, rows: Run[][]) {
  const { run, para } = wordKit(24);
  const body = para(run(title, { b: true, size: 28 }), { align: "center", after: 240 }) + rows.map((r) => para(r.map((x) => run(x.t, { i: x.i })).join(""), { hang: 720, after: 200 })).join("");
  return zip(pack(body, { base: 24, latin: "Times New Roman", bangla: "Nirmala UI", page: PAGE, photo: null }));
}
