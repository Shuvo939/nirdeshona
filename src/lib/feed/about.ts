import type { Vocab } from "./auto-topics";
import { autoTopics } from "./auto-topics";
import { keywordsOf } from "./keywords";
import { levelCategory } from "./learn-rules";

/*
 * What a member's own profile says about their interests ("পরিচিতি": class, group, goal, chosen
 * sections, about text, institution, work). Read afresh each time, so a changed profile changes the
 * feed at once. Small weights: what they really read soon outweighs it. Pure.
 */

export type About = {
  level?: string | null;
  group?: string | null;
  goal?: string | null;
  accountType?: string | null;
  subjects?: string[] | null;
  interests?: string[] | null;
  /** Their own words: about text, institution, jobs. */
  text?: string;
};

const GROUP: Record<string, string[]> = {
  science: ["sub:physics", "sub:chemistry", "sub:biology"],
  commerce: ["sub:accounting", "sub:finance", "sub:business"],
  humanities: ["sub:history", "sub:civics", "sub:economics"],
};
/** Blog topics (categories) and levels that go with a goal or a chosen section. */
const GOAL: Record<string, string[]> = {
  admission: ["lvl:admission", "admission", "study-abroad"],
  job: ["lvl:job", "jobs", "career"],
  skills: ["skills", "technology"],
  teach: ["education-career", "skills"],
};
/** The feed's topics under a section of the site ("education"). */
export const sectionTopics = (slug: string) => SECTION[slug] ?? [];
const SECTION: Record<string, string[]> = {
  education: ["education-career", "study-abroad"],
  legal: ["land", "family-law", "police", "case", "court", "gd"],
  health: ["nutrition", "fitness", "skincare", "bmi-bmr", "grooming"],
  perspective: ["life", "society", "world", "perspective-technology"],
};

export function aboutTopics(a: About, vocab: Vocab): { topics: Record<string, number>; words: Record<string, number> } {
  const topics: Record<string, number> = {};
  const put = (k: string, v: number) => (topics[k] = Math.max(topics[k] ?? 0, v));
  const cat = levelCategory(a.level);
  if (cat) put(`lvl:${cat}`, 3);
  for (const s of a.subjects ?? []) put(`sub:${s.replace(/\d+$/, "")}`, 2.5);
  if (!a.subjects?.length) for (const k of GROUP[a.group ?? ""] ?? []) put(k, 1.2);
  for (const k of GOAL[a.goal ?? ""] ?? []) put(k, 2);
  if (a.accountType === "teacher") put("education-career", 1.5);
  for (const s of a.interests ?? []) for (const k of SECTION[s] ?? []) put(k, 1.2);
  const text = a.text?.trim() ?? "";
  if (text) for (const k of autoTopics(text, vocab)) put(k, 1.5);
  return { topics, words: Object.fromEntries((text ? keywordsOf("", text, 10) : []).map((w) => [w, 1])) };
}
