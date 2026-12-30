import { useReducer, useRef, useState } from "react";

type State<T> = { past: T[]; now: T; next: T[]; tag: string | null; at: number };
type Act<T> = { do: "set"; to: (now: T) => T; tag?: string; at: number } | { do: "undo" } | { do: "redo" } | { do: "open"; to: T };

function step<T>(s: State<T>, a: Act<T>): State<T> {
  if (a.do === "open") return { past: [], now: a.to, next: [], tag: null, at: 0 };
  if (a.do === "undo") return s.past.length ? { past: s.past.slice(0, -1), now: s.past.at(-1)!, next: [s.now, ...s.next], tag: null, at: 0 } : s;
  if (a.do === "redo") return s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1), tag: null, at: 0 } : s;
  const now = a.to(s.now);
  if (now === s.now) return s;
  // One pull of a slider, one drag or one burst of typing is one step back, not fifty.
  const same = !!a.tag && a.tag === s.tag && a.at - s.at < 1200;
  return { past: same ? s.past : [...s.past, s.now].slice(-60), now, next: [], tag: a.tag ?? null, at: a.at };
}

/**
 * The same step from the same place gives the very same piece of work. React may count a step again (it does when
 * a render is put off); a new copy each time would look like another change, and a page that draws after every
 * change would never come to rest.
 */
const done = new WeakMap<object, { from: unknown; to: unknown }>();
export function stepOnce<T>(s: State<T>, a: Act<T>): State<T> {
  const before = done.get(a);
  if (before?.from === s) return before.to as State<T>;
  const to = step(s, a);
  done.set(a, { from: s, to });
  return to;
}

/** Something being made, with its way back and forward. Used by every studio. */
export function useHistory<T>(first: () => T) {
  const [start] = useState<State<T>>(() => ({ past: [], now: first(), next: [], tag: null, at: 0 }));
  const [s, tell] = useReducer(stepOnce<T>, start);
  // The same steps, counted at once: what was typed a moment ago is here before the screen has been drawn again.
  const newest = useRef(start);
  const act = (a: Act<T>) => {
    newest.current = stepOnce(newest.current, a);
    tell(a);
  };
  return {
    now: s.now,
    /** As it is this moment, drawn or not. For saving, not for drawing. */
    latest: () => newest.current.now,
    canUndo: s.past.length > 0,
    canRedo: s.next.length > 0,
    undo: () => act({ do: "undo" }),
    redo: () => act({ do: "redo" }),
    /** `tag`: quick changes with the same tag are one step. */
    set: (to: (now: T) => T, tag?: string) => act({ do: "set", to, tag, at: Date.now() }),
    /** Another piece of work: its past starts here. */
    open: (to: T) => act({ do: "open", to }),
  };
}
