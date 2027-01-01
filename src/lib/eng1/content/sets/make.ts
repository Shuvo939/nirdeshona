import type { ReadSource, ReadWrite } from "@/lib/course-kit/read-set";
import type { SetSource } from "@/lib/eng2/set-text";

/* Short ways of writing the sets of English 1st Paper. All passages are ours. */
type PickRow = [q: string, options: [string, string, string, string], a: 0 | 1 | 2 | 3, why: string];
type WriteRow = [q: string, model: string, has: string[], why?: string];
const level = (i: number, from: number): 1 | 2 | 3 => (i + from <= 5 ? 1 : i + from <= 12 ? 2 : 3);
const no = (i: number, from: number) => String(i + from).padStart(2, "0");
/** "fear|afraid": one idea, each word it may be told by. */
const ideas = (has: string[]) => has.map((h) => h.split("|"));
const writes = (rows: WriteRow[]): ReadWrite[] => rows.map(([q, model, has, why]) => ({ q, model, has: ideas(has), ...(why ? { why } : {}) }));

/** Question 1: five to pick (1 each) and five short answers (2 each). */
export const questions = (from: number, rows: [title: string, passage: string[], pick: PickRow[], write: WriteRow[]][]): ReadSource[] =>
  rows.map(([title, passage, pick, write], i) => ({ id: no(i, from), title, level: level(i, from), form: "questions", passage, each: 2, pick: pick.map(([q, options, a, why]) => ({ q, options, a, why })), write: writes(write) }));

/** Question 2 as a flow chart: the first box done, five to fill (2 each). */
export const flow = (from: number, rows: [title: string, passage: string[], about: string, given: string, boxes: [model: string, has: string[], why?: string][]][]): ReadSource[] =>
  rows.map(([title, passage, about, given, boxes], i) => ({ id: no(i, from), title, level: level(i, from), form: "flow", passage, ask: `Read the passage and make a flow chart showing ${about}. (No. 1 has been done for you.)`, given, each: 2, pick: [], write: writes(boxes.map(([model, has, why], k) => [`Box ${k + 2}`, model, has, why])) }));

/** Question 2 as a table: {1} … {10} are its gaps, one mark each. */
export const table = (from: number, rows: [title: string, passage: string[], head: string[], rows: string[][], cells: [model: string, has: string[]][]][]): ReadSource[] =>
  rows.map(([title, passage, head, r, cells], i) => ({ id: no(i, from), title, level: level(i, from), form: "table", passage, ask: "Read the passage and complete the table below with the information given in the passage.", head, rows: r, each: 1, pick: [], write: writes(cells.map(([model, has], k) => [cellName(head, r, k + 1), model, has])) }));
const cellName = (head: string[], rows: string[][], n: number) => {
  const row = rows.find((r) => r.includes(`{${n}}`));
  if (!row) throw new Error(`no cell {${n}}`);
  return `${/^\{/.test(row[0]) ? row.find((c) => !/^\{/.test(c)) ?? "" : row[0]}: ${head[row.indexOf(`{${n}}`)]}`;
};

/** Questions 4 and 5: {answer|also right#rule@signal}; `box`: the twelve words printed above question 4, in their plain form. */
export const gaps = (from: number, rows: [title: string, text: string, box?: string][]): (SetSource & { box?: string[] })[] =>
  rows.map(([title, text, box], i) => ({ id: no(i, from), title, level: level(i, from), text: text.replaceAll("{", "{|"), ...(box ? { box: box.split(" ") } : {}) }));
