/*
 * A hint inside a practice set: the rule of the next place still to do, and the word in the passage that gives it away.
 * Never the answer, nor whether what was written is right (that is what "check" is for). Pure, for the server.
 */
type Gap = { given: string; right: boolean; answers: string[]; rule: string; signal: string };
export type Hint = { /** Which place, from 0; null = one not found yet (words to find, marks to put). */ at: number | null; name: string; why: string; signal: string | null } | { done: true };

export function hintOf(result: object, given: string[], rules?: Record<string, { name: string; why: string }>): Hint {
  const gaps = "gaps" in result ? (result.gaps as Gap[]) : [];
  // Places numbered like the learner's own fields: the first empty one. Otherwise the first thing not found.
  const numbered = given.length === gaps.length && gaps.length > 0;
  const i = numbered ? gaps.findIndex((_, k) => !given[k]!.trim()) : gaps.findIndex((g) => !g.right);
  const g = gaps[i];
  const r = g && rules?.[g.rule];
  if (!g || !r) return { done: true };
  const told = g.signal.toLowerCase();
  // A signal that holds the answer itself would give it away.
  const gives = g.answers.some((a) => a.trim() && (told.includes(a.trim().toLowerCase()) || a.trim().toLowerCase().includes(told)));
  return { at: numbered ? i : null, name: r.name, why: r.why, signal: !told || gives ? null : g.signal };
}
