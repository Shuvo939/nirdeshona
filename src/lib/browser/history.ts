import { useReducer } from "react";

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

/** Something being made, with its way back and forward. Used by every studio. */
export function useHistory<T>(first: () => T) {
  const [s, act] = useReducer(step<T>, null, () => ({ past: [], now: first(), next: [], tag: null, at: 0 }) as State<T>);
  return {
    now: s.now,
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
