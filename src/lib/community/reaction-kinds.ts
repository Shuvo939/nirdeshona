/** Reaction kinds, in picker order. Shared by server and browser code (no imports). */
export const REACTIONS = ["like", "love", "helpful", "haha", "wow", "sad"] as const;
export type Reaction = (typeof REACTIONS)[number];

export function isReaction(v: unknown): v is Reaction {
  return typeof v === "string" && (REACTIONS as readonly string[]).includes(v);
}

/** Text colour for the chosen reaction's label in the action bar (tokens in globals.css). */
export const REACTION_TEXT: Record<Reaction, string> = {
  like: "text-rx-like",
  love: "text-rx-love",
  helpful: "text-rx-helpful",
  haha: "text-rx-face",
  wow: "text-rx-face",
  sad: "text-rx-face",
};

/** The three most used kinds, most used first (ties keep picker order). */
export function topReactions(counts: Partial<Record<Reaction, number>>, n = 3): Reaction[] {
  return REACTIONS.filter((r) => (counts[r] ?? 0) > 0)
    .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))
    .slice(0, n);
}
