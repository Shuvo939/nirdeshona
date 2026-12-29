/*
 * Which subjects belong to a student's group (SSC / HSC: science, commerce, humanities). Subjects
 * are rows the team edits, so this goes by their slug: a subject is "for" a group when its slug
 * names one of the group's subjects, and common subjects (Bangla, English, ICT, …) are for everyone.
 * Pure: used by the member home to put the student's own subjects, exams and courses first.
 */

export type Group = "science" | "commerce" | "humanities";

export const GROUPS: readonly Group[] = ["science", "commerce", "humanities"];

/** Levels where groups apply (class 9 and up, up to HSC). */
export const GROUP_LEVELS = /^(class-9|class-10|class-9-10|ssc|hsc|class-11|class-12|class-11-12)(-|$)/;

const COMMON = ["bangla", "english", "ict", "bgs", "bangladesh", "global", "religion", "islam", "hindu", "christian", "buddhist", "moral", "career", "physical", "health", "gk", "general"];

const BY_GROUP: Record<Group, string[]> = {
  science: ["physics", "chemistry", "biology", "higher-math", "hmath", "math", "science", "botany", "zoology", "statistics"],
  commerce: ["accounting", "finance", "banking", "business", "entrepreneurship", "management", "marketing", "production", "economics", "commerce", "math"],
  humanities: ["history", "geography", "civics", "civic", "economics", "sociology", "social-work", "logic", "psychology", "islamic-history", "islamic-studies", "home-science", "agriculture", "arts", "humanities", "philosophy"],
};

const has = (slug: string, words: string[]) => {
  const s = slug.toLowerCase();
  return words.some((w) => s === w || s.startsWith(`${w}-`) || s.endsWith(`-${w}`) || s.includes(`-${w}-`) || (w.includes("-") && s.includes(w)));
};

/** The same subject, however the row's slug is prefixed ("hsc-economics"). "history" is not "islamic-history". */
export const sameSubject = (slug: string, name: string) => {
  const s = slug.toLowerCase();
  if (name === "history" && s.includes("islamic-history")) return false;
  if (name === "science" && s.includes("home-science")) return false;
  if (name === "math" && /higher-math|hmath/.test(s)) return false;
  return has(s, [name]);
};

/** True when a subject slug is for this group (or for everyone). No group or no slug: true. */
export function subjectForGroup(subjectSlug: string | null | undefined, group: string | null | undefined, levelSlug?: string | null): boolean {
  if (!subjectSlug || !group || !(GROUPS as readonly string[]).includes(group)) return true;
  if (levelSlug && !GROUP_LEVELS.test(levelSlug)) return true;
  if (has(subjectSlug, COMMON)) return true;
  // SSC: business and humanities students also take General Science, and everybody General Mathematics.
  if (group !== "science" && ["science", "math"].includes(subjectSlug.replace(/\d+$/, "")) && levelSlug && /^(ssc|class-9|class-10)/.test(levelSlug)) return true;
  return has(subjectSlug, BY_GROUP[group as Group]);
}

/** Sort key: the group's own subjects first, then common ones, then the rest. */
export function groupRank(subjectSlug: string | null | undefined, group: string | null | undefined): number {
  if (!subjectSlug || !group || !(GROUPS as readonly string[]).includes(group)) return 1;
  if (has(subjectSlug, BY_GROUP[group as Group]) && !has(subjectSlug, COMMON)) return 0;
  if (has(subjectSlug, COMMON)) return 1;
  return 2;
}
