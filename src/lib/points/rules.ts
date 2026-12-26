/*
 * Points and levels (pure; tested). Points are for one thing: what a member gives to others. Nothing
 * is recorded twice — they are derived from what members already do, so the history counts from day
 * one and a deleted comment takes its points with it.
 *  - helping: a comment of yours someone else reacted to, reactions, likes and "helpful" votes from
 *    other people, reviewing other people's work (posts, questions, grading, reports), and — a
 *    little, a few times a day — commenting on or reacting to someone else's post;
 *  - sharing: a published post, a question accepted into the bank.
 * Your own study (exams, lessons, courses, revision) earns no points. Anything that can be repeated
 * without effort is capped (reply, cheer: a few per day); your own clicks on your own work never count.
 */

export const POINT_SOURCES = [
  "vote",
  "reaction",
  "helpful",
  "useful",
  "approve",
  "reply",
  "cheer",
  "article",
  "question",
] as const;
export type PointSource = (typeof POINT_SOURCES)[number];

/** What a point says about someone.  */
export type PointGroup = "helping" | "creating";
export const POINT_GROUPS: PointGroup[] = ["helping", "creating"];
export const GROUP_OF: Record<PointSource, PointGroup> = {
  vote: "helping",
  reaction: "helping",
  helpful: "helping",
  useful: "helping",
  approve: "helping",
  reply: "helping",
  cheer: "helping",
  article: "creating",
  question: "creating",
};

/** A day's cap for the small, easy helping acts (Bangladesh day). */
export const DAILY_CAP = { reply: 5, cheer: 5 } as const;

/** Points per item of each source. */
export const POINTS: Record<PointSource, number> = {
  vote: 5, // a like from someone else on your group post
  reaction: 3, // a reaction from someone else on your post or comment
  helpful: 5, // someone found your course review helpful
  useful: 8, // a comment of yours on someone else's post or lesson that another person reacted to (once per comment)
  approve: 5, // you reviewed someone else's work: approved or sent back a post or question, graded an answer, handled a report
  reply: 2, // you commented (30+ letters) on someone else's post — up to 5 a day
  cheer: 1, // you reacted to or liked someone else's post or comment — up to 5 a day
  article: 25, // a post of yours published
  question: 5, // a question of yours in the bank (active)
};

export const LEVELS = [
  { min: 0, bn: "নবীন", en: "Newcomer" },
  { min: 50, bn: "সহযোগী", en: "Helper" },
  { min: 150, bn: "সক্রিয়", en: "Active" },
  { min: 400, bn: "নিয়মিত", en: "Regular" },
  { min: 1000, bn: "নির্ভরযোগ্য", en: "Trusted" },
  { min: 2500, bn: "পথপ্রদর্শক", en: "Guide" },
  { min: 5000, bn: "স্তম্ভ", en: "Pillar" },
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
  const out: Record<PointGroup, number> = { helping: 0, creating: 0 };
  for (const s of POINT_SOURCES) out[GROUP_OF[s]] += (counts[s] ?? 0) * weights[s];
  return out;
}

/** Total from per-source counts. */
export function totalPoints(counts: Partial<Record<PointSource, number>>): number {
  return POINT_SOURCES.reduce((sum, s) => sum + (counts[s] ?? 0) * POINTS[s], 0);
}
