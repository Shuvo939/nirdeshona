import type { OpenSet } from "./sets";

/** One thing that went wrong in a set: what was written, what belongs there and why. `before`, `after`: a little of the text around it. */
export type Slip = { cue: string; before: string; after: string; given: string; right: string; why: string; rule: string; lesson: string | null };
type Gap = { right: boolean; given?: string; answers?: string[]; rule?: string; cue?: string };

/** The end of a text, or its beginning, in whole words. */
const tail = (s: string, n: number) => (s.length <= n ? s : `… ${s.slice(-n).replace(/^\S*\s/, "")}`);
const head = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s\S*$/, "")} …`);

/** The wrong gaps of a marked set with their rules; nothing for the kinds of question that aren't marked gap by gap (writing, reading). */
export function slipsOf(result: object, open: OpenSet, rules?: Record<string, { name: string; why: string; lesson: string }>): Slip[] {
  const gaps = (result as { gaps?: Gap[] }).gaps;
  if (!Array.isArray(gaps)) return [];
  // The text stands around its gaps only where there is a piece before and after each.
  const around = open.pieces.length === gaps.length + 1;
  return gaps.flatMap((g, i) => {
    if (g.right) return [];
    const r = g.rule ? rules?.[g.rule] : undefined;
    return [{ cue: g.cue || open.cues[i] || "", before: around ? tail(open.pieces[i].trimStart(), 60) : "", after: around ? head(open.pieces[i + 1].trimEnd(), 40) : "", given: g.given?.trim() ?? "", right: g.answers?.[0] ?? "", why: r?.why ?? "", rule: r?.name ?? "", lesson: r?.lesson || null }];
  });
}
