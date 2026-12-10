/**
 * Lesson gating. In a course with `sequential` on, a lesson opens only when every lesson
 * before it (curriculum order) is finished. Finished lessons and free previews always stay open,
 * so undoing an earlier lesson never takes away something the student already did.
 */
export type GateLesson = { id: string; preview: boolean };

export function lockedLessons(order: GateLesson[], done: ReadonlySet<string>): Set<string> {
  const locked = new Set<string>();
  let allBeforeDone = true;
  for (const l of order) {
    if (!allBeforeDone && !done.has(l.id) && !l.preview) locked.add(l.id);
    if (!done.has(l.id)) allBeforeDone = false;
  }
  return locked;
}

/** The lesson to do next: the first one not finished yet (null when all are done). */
export function nextToDo(order: GateLesson[], done: ReadonlySet<string>): string | null {
  return order.find((l) => !done.has(l.id))?.id ?? null;
}
