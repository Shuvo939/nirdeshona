import { useReducer } from "react";

import type { Design } from "@/lib/quotes/studio/catalog";

type State = { past: Design[]; now: Design; next: Design[]; tag: string | null; at: number };
type Act = { do: "set"; to: Partial<Design>; tag?: string; at: number } | { do: "undo" } | { do: "redo" };

function step(s: State, a: Act): State {
  if (a.do === "undo") return s.past.length ? { past: s.past.slice(0, -1), now: s.past.at(-1)!, next: [s.now, ...s.next], tag: null, at: 0 } : s;
  if (a.do === "redo") return s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1), tag: null, at: 0 } : s;
  // One pull of a slider or one drag is one step back, not fifty.
  const same = !!a.tag && a.tag === s.tag && a.at - s.at < 1200;
  return { past: same ? s.past : [...s.past, s.now].slice(-60), now: { ...s.now, ...a.to }, next: [], tag: a.tag ?? null, at: a.at };
}

/** The design with its way back and forward. */
export function useDesign(first: () => Design) {
  const [s, act] = useReducer(step, null, () => ({ past: [], now: first(), next: [], tag: null, at: 0 }) as State);
  return {
    d: s.now,
    canUndo: s.past.length > 0,
    canRedo: s.next.length > 0,
    undo: () => act({ do: "undo" }),
    redo: () => act({ do: "redo" }),
    /** `tag`: quick changes with the same tag are one step. */
    set: (to: Partial<Design>, tag?: string) => act({ do: "set", to, tag, at: Date.now() }),
  };
}
