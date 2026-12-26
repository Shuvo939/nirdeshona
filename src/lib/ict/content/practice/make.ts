import type { Question } from "../../questions";

/* Short writers for the practice files: one question a line. The reason (`why`) always comes last. */
export type Practice = Record<string, Question[]>;
export const mc = (q: string, options: [string, string, string, string], a: 0 | 1 | 2 | 3, why: string): Question => ({ q, options, a, why });
export const many = (q: string, options: string[], a: number[], why: string): Question => ({ kind: "multi", q, options, a, why });
export const tf = (q: string, a: boolean, why: string): Question => ({ kind: "tf", q, a, why });
export const fill = (q: string, accept: string[], why: string): Question => ({ kind: "fill", q, accept, why });
export const num = (q: string, a: string, why: string, base: 2 | 8 | 10 | 16 = 10): Question => ({ kind: "number", q, a, base, why });
export const order = (q: string, items: string[], why: string): Question => ({ kind: "order", q, items, why });
export const match = (q: string, pairs: [string, string][], why: string): Question => ({ kind: "match", q, pairs, why });
