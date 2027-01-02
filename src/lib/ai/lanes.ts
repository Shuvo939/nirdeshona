/*
 * Who goes first when a provider is short of room (pure). A limit met by one lane holds back that
 * lane and the ones behind it, never the ones in front: ten thousand posts being translated can't
 * stop a student's answer, and nothing stops live marking from trying.
 */
export const LANES = { live: 0, front: 1, practice: 2, back: 3 } as const;
export type Lane = keyof typeof LANES;

/** Work the owner or an editor starts, that nobody is waiting for on a page. */
export const BACK_JOBS = ["qgen", "article-translation", "disha-draft", "disha-fill", "disha-fill-check", "disha-fill-sample", "autopilot", "ai-test", "explain", "grading-shadow"] as const;

export const laneOf = (feature: string | undefined): Lane => (feature === "grading" ? "live" : (BACK_JOBS as readonly string[]).includes(feature ?? "") ? "back" : "front");

/** Until when each thing rests, per lane. */
export class Rest {
  private until = new Map<string, number[]>();
  set(key: string, lane: Lane, until: number) {
    const u = this.until.get(key) ?? [0, 0, 0, 0];
    this.until.set(key, u.map((x, i) => (i >= LANES[lane] ? Math.max(x, until) : x)));
  }
  of(key: string, lane: Lane): number {
    return this.until.get(key)?.[LANES[lane]] ?? 0;
  }
}
