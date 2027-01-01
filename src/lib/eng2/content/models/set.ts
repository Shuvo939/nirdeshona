import type { SetSource } from "../../set-text";

/** The ten sets of an item for the model tests, in their order: 1 to 8 for the whole models, 9 and 10 for the papers of one half. */
export const asSets = (rows: [title: string, text: string][]): SetSource[] => rows.map(([title, text], i) => ({ id: `m${String(i + 1).padStart(2, "0")}`, level: 3, title, text }));
