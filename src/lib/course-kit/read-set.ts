import type { SetPaper } from "./sets";

/*
 * Questions on a passage (English 1st Paper, questions 1 and 2): answers to pick, short answers, the boxes of a flow chart or the
 * cells of a table. Picked answers are marked as they are. For written ones the key ideas are looked for, and the marks are a
 * proposal: the learner sees the model answer and may change them (lib/course-kit/papers.ts, `self`). Safe for the browser: a paper has no answers.
 */
export type ReadForm = "questions" | "flow" | "table";
/** A question with four answers, one of them right (from 0). */
export type ReadPick = { q: string; options: string[]; a: number; why: string };
/** `has`: the ideas a full answer holds, each with the words it may be told by; a word stands for every word that begins with it. */
export type ReadWrite = { q: string; model: string; has: string[][]; why?: string };
export type ReadSource = {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  passage: string[];
  form: ReadForm;
  /** The question as it is printed for this set ("Make a flow chart showing …"). */
  ask?: string;
  /** Flow chart: the box that is done. */
  given?: string;
  /** Table: its heading row, and its rows with {1}, {2} … where an answer goes. */
  head?: string[];
  rows?: string[][];
  pick: ReadPick[];
  write: ReadWrite[];
  /** Marks of one written answer. */
  each: number;
};
export type ReadTask = { q: string; marks: number; options?: string[] };
export type ReadPaper = Pick<ReadSource, "passage" | "form" | "ask" | "given" | "head" | "rows"> & { tasks: ReadTask[] };

export const readPaper = (s: ReadSource): SetPaper => {
  const tasks: ReadTask[] = [...s.pick.map((p) => ({ q: p.q, marks: 1, options: p.options })), ...s.write.map((w) => ({ q: w.q, marks: s.each }))];
  const { passage, form, ask, given, head, rows } = s;
  return { open: { id: s.id, title: s.title, level: s.level, marks: tasks.reduce((n, t) => n + t.marks, 0), pieces: passage, cues: tasks.map(() => "") }, box: null, read: { passage, form, ask, given, head, rows, tasks } };
};

const plain = (s: string) => ` ${s.toLowerCase().replace(/[’‘]/g, "'").replace(/(\d),(?=\d)/g, "$1").replace(/[^a-z0-9%'.]+/g, " ").replace(/\.(?!\d)/g, " ").replace(/\s+/g, " ").trim()} `;
/** Is one of these words (or the beginning of one) in the text? */
export const tells = (text: string, words: string[]) => words.some((w) => plain(text).includes(` ${plain(w).trim()}`));

/** The longest run of words taken over as they stand. */
export function copied(text: string, passage: string): string {
  const from = plain(passage);
  const w = plain(text).trim().split(" ").filter(Boolean);
  let best: string[] = [];
  for (let i = 0; i < w.length; i++) {
    let j = Math.max(i, i + best.length);
    while (j < w.length && from.includes(` ${w.slice(i, j + 1).join(" ")} `)) j++;
    if (j - i > best.length) best = w.slice(i, j);
  }
  return best.join(" ");
}

export type ReadMark = { given: string; got: number; marks: number; right: boolean; model: string; why: string; /** Of the key ideas, how many are there. */ ideas?: [found: number, of: number]; /** A line taken over from the passage. */ copy?: string };
/** More than this many words in a row are not the learner's own. */
export const COPY_MOST = 9;

export function markRead(s: ReadSource, given: string[]) {
  const passage = s.passage.join(" ");
  const tasks: ReadMark[] = [
    ...s.pick.map((p, i): ReadMark => {
      const at = (given[i] ?? "").trim().toLowerCase().charCodeAt(0) - 97;
      return { given: p.options[at] ? String.fromCharCode(97 + at) : "", got: at === p.a ? 1 : 0, marks: 1, right: at === p.a, model: p.options[p.a], why: p.why };
    }),
    ...s.write.map((w, k): ReadMark => {
      const text = (given[s.pick.length + k] ?? "").slice(0, 600).trim();
      const found = text ? w.has.filter((g) => tells(text, g)).length : 0;
      const copy = s.form === "questions" && text ? copied(text, passage) : "";
      const long = copy.split(" ").length > COPY_MOST;
      const share = found === w.has.length ? 1 : found / w.has.length >= 0.5 ? 0.5 : 0;
      // A line of the passage answers the question, but not in one's own words.
      const got = Math.round(s.each * (long ? Math.min(share, 0.5) : share) * 2) / 2;
      return { given: text, got, marks: s.each, right: got === s.each, model: w.model, why: w.why ?? "", ideas: [found, w.has.length], ...(long ? { copy } : {}) };
    }),
  ];
  const self = tasks.reduce((n, t) => n + t.got, 0);
  return { tasks, self, marks: tasks.reduce((n, t) => n + t.marks, 0), right: tasks.filter((t) => t.right).length, total: tasks.length };
}
export type ReadResult = ReturnType<typeof markRead>;
