import { isStimulus } from "@/lib/grading/criteria";

/** The most answers of one attempt the AI may mark: a random exam counts its heaviest possible draw. */
export function mostToMark(top: { id: string; type: string }[], children: { id: string; parentId: string }[], ai: ReadonlySet<string>, drawCount: number | null): number {
  const each = top.map((q) => {
    const parts = children.filter((c) => c.parentId === q.id);
    return parts.length ? parts.filter((p) => ai.has(p.id)).length : !isStimulus(q.type) && ai.has(q.id) ? 1 : 0;
  });
  const drawn = drawCount && drawCount < each.length ? [...each].sort((a, b) => b - a).slice(0, drawCount) : each;
  return drawn.reduce((n, x) => n + x, 0);
}
