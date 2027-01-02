import type { CheckVerdict } from "@/lib/grading/checks";

/*
 * The numbers of a model test (pure): how often a model's verdicts and marks match the teachers', and whether that
 * is enough. The limits come from Admin → Settings → "Model test".
 */

export type Verdicts = Record<string, CheckVerdict>;
export type EvalItem = {
  sample: string;
  repeat: number;
  subject: string;
  valid: boolean;
  firstTry: boolean;
  verdicts?: Verdicts | null;
  expected?: Verdicts | null;
  score?: number | null;
  expectedScore?: number | null;
};
export type EvalNumbers = {
  samples: number;
  /** Shares, 0..1. */
  valid: number;
  firstTry: number;
  agree: number | null;
  close: number | null;
  baseClose: number | null;
  /** Average of (model − teachers), in marks. */
  bias: number | null;
  same: number | null;
};
export type EvalLimits = { agree: number; close: number; baseClose: number; bias: number; valid: number; same: number; samples: number; perSubject: number; tool: number };

/** Times each written answer is marked in a test. */
export const REPEATS = 3;
const CLOSE = 0.5 + 1e-9;

const share = (n: number, of: number) => (of ? n / of : null);
/** A fifth of the samples is kept aside: nobody looks at them while a prompt is being improved. */
export function isHoldout(sample: string): boolean {
  let h = 2166136261;
  for (const ch of sample) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 5 === 0;
}

/** `base`: the marks our own marking model gave the same samples. */
export function numbersOf(items: EvalItem[], base?: Map<string, number>): EvalNumbers {
  const bySample = Map.groupBy(items, (i) => i.sample);
  const marked = items.filter((i) => i.valid && i.score != null && i.expectedScore != null);
  let checks = 0;
  let matching = 0;
  for (const i of items) {
    if (!i.valid || !i.verdicts || !i.expected) continue;
    for (const [id, v] of Object.entries(i.expected)) {
      checks++;
      if (i.verdicts[id] === v) matching++;
    }
  }
  const against = base ? marked.filter((i) => base.has(i.sample)) : [];
  const repeated = [...bySample.values()].filter((g) => g.length > 1 && g[0].expectedScore != null);
  return {
    samples: bySample.size,
    valid: share(items.filter((i) => i.valid).length, items.length) ?? 0,
    firstTry: share(items.filter((i) => i.firstTry).length, items.length) ?? 0,
    agree: share(matching, checks),
    close: share(marked.filter((i) => Math.abs(i.score! - i.expectedScore!) <= CLOSE).length, marked.length),
    baseClose: share(against.filter((i) => Math.abs(i.score! - base!.get(i.sample)!) <= CLOSE).length, against.length),
    bias: marked.length ? marked.reduce((s, i) => s + i.score! - i.expectedScore!, 0) / marked.length : null,
    // An unusable reading counts as a different one.
    same: share(repeated.filter((g) => g.every((i) => i.valid && i.score === g[0].score)).length, repeated.length),
  };
}

/** What keeps a marking model from passing; empty = it may mark. */
export function markingShortfalls(n: EvalNumbers, l: EvalLimits, samples = l.samples): string[] {
  const out: string[] = [];
  const least = (name: string, v: number | null, min: number) => {
    if (v === null || v < min - 1e-9) out.push(`${name} ${v === null ? "not measured" : `${Math.round(v * 1000) / 10}%`}, needs ${Math.round(min * 100)}%`);
  };
  if (n.samples < samples) out.push(`${n.samples} samples, needs ${samples}`);
  least("Verdicts like the teachers'", n.agree, l.agree);
  least("Marks within 0.5 of the teachers'", n.close, l.close);
  // Our own model has nothing to be compared with.
  if (n.baseClose !== null) least("Marks within 0.5 of our own model's", n.baseClose, l.baseClose);
  if (n.bias === null || Math.abs(n.bias) > l.bias + 1e-9) out.push(`Average difference ${n.bias === null ? "not measured" : n.bias.toFixed(2)}, at most ${l.bias}`);
  least("Usable replies with real quotes", n.valid, l.valid);
  least("The same mark every time", n.same, l.same);
  return out;
}

/** The subjects a model may mark: it must pass overall, and in the subject itself with enough samples there. */
export function subjectsPassed(all: EvalNumbers, bySubject: Record<string, EvalNumbers>, l: EvalLimits): string[] {
  // Overall only the number of samples matters: failing in one subject must not close another.
  if (all.samples < l.samples) return [];
  return Object.entries(bySubject)
    .filter(([, n]) => markingShortfalls(n, l, l.perSubject).length === 0)
    .map(([s]) => s);
}

/** The middle mark of the repeats, to compare another model with. */
export function baseline(items: EvalItem[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const [sample, g] of Map.groupBy(items.filter((i) => i.valid && i.score != null), (i) => i.sample)) {
    const s = g.map((i) => i.score!).sort((a, b) => a - b);
    out.set(sample, s[Math.floor(s.length / 2)]);
  }
  return out;
}
