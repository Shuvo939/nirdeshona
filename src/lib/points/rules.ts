/*
 * Points and levels (pure; tested). Points are derived from what members already do — nothing is
 * recorded twice — so the history counts from day one and a deleted answer takes its points with it.
 *
 * Points are meant to say something about a person, so they come only from work that shows it:
 *  - learning: an exam passed (once per exam; built-your-own quizzes don't count), a high score,
 *    a lesson, a course finished, an exercise passed, a revision card mastered, a day's revision goal;
 *  - helping: an answer others upvoted or the asker picked, upvotes, reactions and "helpful" votes
 *    from other people;
 *  - creating: a published article, a question accepted into the bank.
 * Merely posting, commenting or submitting earns nothing: anything that can be repeated without
 * effort is worth nothing.
 */

export const POINT_SOURCES = ["exam", "topscore", "lesson", "course", "exercise", "mastered", "goal", "answer", "accepted", "vote", "reaction", "helpful", "article", "question"] as const;
export type PointSource = (typeof POINT_SOURCES)[number];

/** What a point says about someone. */
export type PointGroup = "learning" | "helping" | "creating";
export const POINT_GROUPS: PointGroup[] = ["learning", "helping", "creating"];
export const GROUP_OF: Record<PointSource, PointGroup> = {
  exam: "learning",
  topscore: "learning",
  lesson: "learning",
  course: "learning",
  exercise: "learning",
  mastered: "learning",
  goal: "learning",
  answer: "helping",
  accepted: "helping",
  vote: "helping",
  reaction: "helping",
  helpful: "helping",
  article: "creating",
  question: "creating",
};

/** Points per item of each source. */
export const POINTS: Record<PointSource, number> = {
  exam: 10, // an exam passed (pass mark, or 60% without one), first time per exam; not your own quizzes
  topscore: 10, // 90% or more in that exam, first time
  lesson: 3, // a lesson completed
  course: 50, // a course finished (certificate)
  exercise: 3, // an exercise passed (once per exercise)
  mastered: 2, // a revision card reached the last step
  goal: 5, // a day with the daily revision goal met
  answer: 5, // an answer someone upvoted or the asker picked
  accepted: 15, // your answer was picked as the best answer
  vote: 2, // an upvote from someone else on your question or answer
  reaction: 1, // a reaction from someone else on your post or comment
  helpful: 2, // someone found your course review helpful
  article: 20, // a post of yours published
  question: 3, // a question of yours in the bank (active)
};

export const LEVELS = [
  { min: 0, bn: "নবীন", en: "Newcomer" },
  { min: 50, bn: "শিক্ষার্থী", en: "Learner" },
  { min: 150, bn: "অনুসন্ধানী", en: "Explorer" },
  { min: 400, bn: "নিয়মিত", en: "Regular" },
  { min: 1000, bn: "দক্ষ", en: "Skilled" },
  { min: 2500, bn: "পারদর্শী", en: "Adept" },
  { min: 5000, bn: "বিশেষজ্ঞ", en: "Expert" },
  { min: 10000, bn: "কিংবদন্তি", en: "Legend" },
] as const;

export type LevelInfo = { level: number; name: { bn: string; en: string }; min: number; next: number | null; progress: number };

/** Level 1–8 for a point total, with the next threshold and progress towards it (0–1). */
export function levelOf(points: number): LevelInfo {
  const p = Math.max(0, Math.floor(points));
  let i = 0;
  while (i + 1 < LEVELS.length && p >= LEVELS[i + 1].min) i++;
  const cur = LEVELS[i];
  const next = LEVELS[i + 1]?.min ?? null;
  return { level: i + 1, name: { bn: cur.bn, en: cur.en }, min: cur.min, next, progress: next === null ? 1 : (p - cur.min) / (next - cur.min) };
}

/** Points per group from per-source counts and weights. */
export function groupTotals(counts: Partial<Record<PointSource, number>>, weights: Record<PointSource, number> = POINTS): Record<PointGroup, number> {
  const out: Record<PointGroup, number> = { learning: 0, helping: 0, creating: 0 };
  for (const s of POINT_SOURCES) out[GROUP_OF[s]] += (counts[s] ?? 0) * weights[s];
  return out;
}

/** Total from per-source counts. */
export function totalPoints(counts: Partial<Record<PointSource, number>>): number {
  return POINT_SOURCES.reduce((sum, s) => sum + (counts[s] ?? 0) * POINTS[s], 0);
}
