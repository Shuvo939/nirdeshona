/*
 * Points and levels (pure; tested). Points are derived from what members already do — nothing is
 * recorded twice — so the history counts from day one and a deleted answer takes its points with it.
 *
 * Helping other people is worth the most; your own study earns less:
 *  - helping: an answer others found useful or the asker picked, upvotes, reactions and "helpful"
 *    votes from other people, a comment of yours someone else reacted to, reviewing other people's
 *    work (approving posts and questions, grading, reports), and — a little, a few times a day —
 *    answering, commenting on or reacting to someone else's post;
 *  - creating: a published post, a question accepted into the bank;
 *  - learning: an exam passed (once per exam; built-your-own quizzes don't count), a high score,
 *    a lesson, a course finished, an exercise passed, a revision card mastered, a day's revision goal.
 * Anything that can be repeated without effort is capped (reply, cheer: a few per day) or worth
 * nothing; points from what others do for you never count your own clicks.
 */

export const POINT_SOURCES = [
  "answer",
  "accepted",
  "vote",
  "reaction",
  "helpful",
  "useful",
  "approve",
  "reply",
  "cheer",
  "article",
  "question",
  "exam",
  "topscore",
  "lesson",
  "course",
  "exercise",
  "mastered",
  "goal",
] as const;
export type PointSource = (typeof POINT_SOURCES)[number];

/** What a point says about someone. Helping first: it counts the most. */
export type PointGroup = "learning" | "helping" | "creating";
export const POINT_GROUPS: PointGroup[] = ["helping", "creating", "learning"];
export const GROUP_OF: Record<PointSource, PointGroup> = {
  answer: "helping",
  accepted: "helping",
  vote: "helping",
  reaction: "helping",
  helpful: "helping",
  useful: "helping",
  approve: "helping",
  reply: "helping",
  cheer: "helping",
  article: "creating",
  question: "creating",
  exam: "learning",
  topscore: "learning",
  lesson: "learning",
  course: "learning",
  exercise: "learning",
  mastered: "learning",
  goal: "learning",
};

/** A day's cap for the small, easy helping acts (Bangladesh day). */
export const DAILY_CAP = { reply: 5, cheer: 5 } as const;

/** Points per item of each source. */
export const POINTS: Record<PointSource, number> = {
  answer: 15, // an answer someone upvoted or the asker picked
  accepted: 40, // your answer was picked as the best answer
  vote: 5, // an upvote (or a like) from someone else on your question, answer or group post
  reaction: 3, // a reaction from someone else on your post or comment
  helpful: 5, // someone found your course review helpful
  useful: 8, // a comment of yours on someone else's post or lesson that another person reacted to (once per comment)
  approve: 5, // you reviewed someone else's work: approved or sent back a post or question, graded an answer, handled a report
  reply: 2, // you answered or commented (30+ letters) on someone else's question or post — up to 5 a day
  cheer: 1, // you reacted to, liked or upvoted someone else's post, comment or answer — up to 5 a day
  article: 25, // a post of yours published
  question: 5, // a question of yours in the bank (active)
  exam: 5, // an exam passed (pass mark, or 60% without one), first time per exam; not your own quizzes
  topscore: 5, // 90% or more in that exam, first time
  lesson: 1, // a lesson completed
  course: 20, // a course finished (certificate)
  exercise: 1, // an exercise passed (once per exercise)
  mastered: 1, // a revision card reached the last step
  goal: 2, // a day with the daily revision goal met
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
  const out: Record<PointGroup, number> = { helping: 0, creating: 0, learning: 0 };
  for (const s of POINT_SOURCES) out[GROUP_OF[s]] += (counts[s] ?? 0) * weights[s];
  return out;
}

/** Total from per-source counts. */
export function totalPoints(counts: Partial<Record<PointSource, number>>): number {
  return POINT_SOURCES.reduce((sum, s) => sum + (counts[s] ?? 0) * POINTS[s], 0);
}
