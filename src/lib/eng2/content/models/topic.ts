import type { Level3, WritePaper, WriteTopic } from "@/lib/course-kit/write";

type Row = { title: string; paper: WritePaper } & Record<Level3, [text: string, ...why: string[]]>;
/** The ten topics of a writing question for the model tests, in their order: 1 to 8 for the whole models, 9 and 10 for the writing papers. */
export const asTopics = (rows: Row[]): WriteTopic[] =>
  rows.map(({ title, paper, pass, good, top }, i) => {
    const m = ([text, ...why]: [string, ...string[]]) => ({ text: text.trim(), why });
    return { id: `m${String(i + 1).padStart(2, "0")}`, title, level: 3, paper, models: { pass: m(pass), good: m(good), top: m(top) } };
  });
