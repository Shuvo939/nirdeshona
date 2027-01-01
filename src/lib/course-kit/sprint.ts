import { kindOf, type Question } from "@/lib/ict/questions";

/* The challenge of a course without challenges of its own: short questions of its lessons, against the clock. */

export const SPRINTS = [
  { n: 20, minutes: 5 },
  { n: 10, minutes: 3 },
] as const;
/** The level check: so many questions, the same number from each unit as far as it goes, in this time. */
export const LEVEL = { n: 36, minutes: 20 } as const;
export type SprintAsk = { q: Question; lesson: string };

/** Answered in a few seconds: no whole sentences, no matching or ordering, nothing beyond the syllabus. */
export function quick(q: Question): boolean {
  if (q.beyond || q.q.length > 190) return false;
  const kind = kindOf(q);
  if (kind === "fill") return !("sentence" in q && q.sentence) && !("marks" in q && q.marks);
  if (kind === "mcq") return (q as { options: string[] }).options.every((o) => o.length <= 70);
  return kind === "tf" || kind === "number";
}

export function shuffled<T>(list: readonly T[], chance: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(chance() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Questions from as many lessons as there are, a typed one before a picked one (the board asks no MCQ of these), no question twice. */
export function pickSprint(lessons: { key: string; checks: Question[] }[], n: number, chance: () => number): SprintAsk[] {
  const typed = (q: Question) => (kindOf(q) === "fill" || kindOf(q) === "number" ? 0 : 1);
  const piles = shuffled(lessons, chance).map((l) => ({ key: l.key, left: shuffled(l.checks.filter(quick), chance).sort((a, b) => typed(a) - typed(b)) }));
  const out: SprintAsk[] = [];
  const seen = new Set<string>();
  while (out.length < n && piles.some((p) => p.left.length)) {
    for (const p of piles) {
      const q = p.left.shift();
      if (!q || out.length >= n || seen.has(q.q)) continue;
      seen.add(q.q);
      out.push({ q, lesson: p.key });
    }
  }
  return shuffled(out, chance);
}
