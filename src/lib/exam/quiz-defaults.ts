/*
 * Quiz builder defaults from the member's own class and group (the nd.exlvl pick, lib/exam/pick.ts).
 * Pure, so the builder (a client component) and tests share it.
 */
import { takesSubject } from "@/lib/syllabus/choices";
import { GROUP_LEVELS, groupRank } from "@/lib/syllabus/groups";

export type MinePick = { level: string; group: string | null; subjects?: string[] };
type LevelRow = {
  levelId: string;
  levelSlug: string;
  parentSlug: string | null;
  n: number;
};

/** The member's level among the builder's rows: the same slug first, else the busiest level below it. */
export function defaultLevelId(rows: LevelRow[], mine: MinePick | null | undefined): string | undefined {
  if (!mine) return undefined;
  const exact = rows.find((r) => r.levelSlug === mine.level);
  if (exact) return exact.levelId;
  const size = new Map<string, number>();
  for (const r of rows) if (r.parentSlug === mine.level) size.set(r.levelId, (size.get(r.levelId) ?? 0) + r.n);
  return [...size.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Splits a level's subjects into the member's own (their group's and the ones they chose) and the rest. */
export function splitByGroup<T extends { slug: string }>(subjects: T[], group: string | null | undefined, levelSlug: string | null | undefined, chosen: string[] = []): { mine: T[]; other: T[] } {
  if (!group || !levelSlug || !(GROUP_LEVELS.test(levelSlug) || levelSlug.startsWith("admission"))) return { mine: subjects, other: [] };
  const mine = subjects.filter((s) => takesSubject(s.slug, { level: GROUP_LEVELS.test(levelSlug) ? levelSlug : null, group, subjects: chosen }));
  const other = subjects.filter((s) => !mine.includes(s));
  return {
    mine: [...mine].sort((a, b) => groupRank(a.slug, group) - groupRank(b.slug, group)),
    other,
  };
}
