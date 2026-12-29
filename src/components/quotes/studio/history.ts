import { useHistory } from "@/lib/browser/history";
import type { Design } from "@/lib/quotes/studio/catalog";

/** The design with its way back and forward. */
export function useDesign(first: () => Design) {
  const { now, set, canUndo, canRedo, undo, redo } = useHistory(first);
  return {
    canUndo,
    canRedo,
    undo,
    redo,
    d: now,
    /** `tag`: quick changes with the same tag are one step. */
    set: (to: Partial<Design>, tag?: string) => set((d) => ({ ...d, ...to }), tag),
  };
}
