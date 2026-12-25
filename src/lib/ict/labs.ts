import type { LabId } from "./types";

/** Lab pages, in the order the lab list shows them, with the chapter each belongs to. */
export const LAB_LIST: { id: LabId; chapter: number }[] = [
  { id: "number", chapter: 3 },
  { id: "arith", chapter: 3 },
  { id: "encoding", chapter: 3 },
  { id: "boolean", chapter: 3 },
  { id: "gates", chapter: 3 },
  { id: "circuit", chapter: 3 },
  { id: "network", chapter: 2 },
  { id: "transfer", chapter: 2 },
  { id: "subnet", chapter: 2 },
  { id: "web", chapter: 4 },
  { id: "c", chapter: 5 },
  { id: "trace", chapter: 5 },
  { id: "flowchart", chapter: 5 },
  { id: "python", chapter: 5 },
  { id: "sql", chapter: 6 },
  { id: "dbdesign", chapter: 6 },
  { id: "cipher", chapter: 6 },
];
export const isLab = (s: string): s is LabId => LAB_LIST.some((l) => l.id === s);
