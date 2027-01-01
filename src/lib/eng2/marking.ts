import { cleanMarks, markErrors } from "@/lib/course-kit/marks-text";
import { setScore, type SetItem } from "@/lib/course-kit/sets";

import { frame, type Shape } from "./complete";
import { judgeKind } from "./modify";
import { markHunt, markSet, openSet, type Marked, type SetSource } from "./set-text";
import { formName } from "./verbs";
import { judgeWord } from "./vocab";

/** Marks a set by its item's rules, with the name of the form the learner wrote and of the form that was needed. */
export function markOf(item: SetItem, set: SetSource, given: string[]) {
  if (item.marks) {
    const r = markErrors(set.text, given.join(""));
    const right = r.points.filter((p) => p.ok).length;
    const gaps = r.points.map((p): Marked & { wrote: null; needed: null } => ({ given: p.given, right: p.ok, answers: [p.right], rule: p.kind, signal: "", at: p.at, wrote: null, needed: null }));
    return { gaps, right, total: gaps.length, ...setScore(item, right, gaps.length), strays: r.strays, lost: r.lost, clean: cleanMarks(set.text) };
  }
  const verbs = item.id === "verbs";
  const { cues } = openSet(set, item.each, item.hunt, item.need);
  const hunt = item.hunt ? markHunt(set, given) : null;
  const gaps = (hunt?.gaps ?? markSet(set, given, item.words ? judgeWord : item.id === "modifiers" ? judgeKind : (x, a) => frame(x.split(",") as Shape[], a))).map((g, i) => ({ ...g, wrote: !verbs || g.right || !g.given.trim() ? null : formName(g.given, cues[i]), needed: verbs ? formName(g.answers[0], cues[i]) : null }));
  // Where more are given than count, every right one counts until there are enough.
  const total = Math.min(item.need ?? Infinity, gaps.length);
  const right = Math.min(total, gaps.filter((g) => g.right).length);
  return { gaps, right, total, score: right * item.each, marks: total * item.each, strays: hunt?.strays ?? [], lost: 0, clean: "" };
}
export type SetResult = ReturnType<typeof markOf>;
