/*
 * Points and levels (pure; tested). Points are derived from what members already do — nothing is
 * recorded twice — so the history counts from day one and a deleted comment takes its points with it.
 */

export const POINT_SOURCES = ["comment", "reaction", "lesson", "course", "exam", "exercise", "helpful", "article", "answer", "accepted", "vote"] as const;
export type PointSource = (typeof POINT_SOURCES)[number];

/** Points per item of each source. */
export const POINTS: Record<PointSource, number> = {
  comment: 2, // a visible comment or reply
  reaction: 1, // a reaction from someone else on your post or comment
  lesson: 5, // a lesson completed
  course: 50, // a course finished (certificate)
  exam: 5, // an exam submitted
  exercise: 3, // an exercise passed (once per exercise)
  helpful: 2, // someone found your course review helpful
  article: 20, // a post of yours published
  answer: 5, // an answer in the Q&A
  accepted: 15, // your answer was picked as the best answer
  vote: 2, // an upvote on your question or answer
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

/** Total from per-source counts. */
export function totalPoints(counts: Partial<Record<PointSource, number>>): number {
  return POINT_SOURCES.reduce((sum, s) => sum + (counts[s] ?? 0) * POINTS[s], 0);
}
