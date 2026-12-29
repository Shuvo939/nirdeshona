import type { SetItem } from "@/lib/course-kit/sets";

import { frame, type Shape } from "./complete";
import { judgeKind } from "./modify";
import { markHunt, markSet, openSet, type SetSource } from "./set-text";
import { formName } from "./verbs";
import { judgeWord } from "./vocab";

/** Marks a set by its item's rules, with the name of the form the learner wrote and of the form that was needed. */
export function markOf(item: SetItem, set: SetSource, given: string[]) {
  const verbs = item.id === "verbs";
  const { cues } = openSet(set, item.each, item.hunt);
  const hunt = item.hunt ? markHunt(set, given) : null;
  const gaps = (hunt?.gaps ?? markSet(set, given, item.words ? judgeWord : item.id === "modifiers" ? judgeKind : (x, a) => frame(x.split(",") as Shape[], a))).map((g, i) => ({ ...g, wrote: !verbs || g.right || !g.given.trim() ? null : formName(g.given, cues[i]), needed: verbs ? formName(g.answers[0], cues[i]) : null }));
  const right = gaps.filter((g) => g.right).length;
  return { gaps, right, total: gaps.length, score: right * item.each, marks: gaps.length * item.each, strays: hunt?.strays ?? [] };
}
export type SetResult = ReturnType<typeof markOf>;
