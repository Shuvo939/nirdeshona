/*
 * Which courses are for a member's own class and group. Pure: the courses page and its tests.
 */
import { takesSubject } from "@/lib/syllabus/choices";

export type MyClass = { level: string; group: string | null; subjects?: string[] };
type Row = { levelSlug?: string | null; subjectSlug?: string | null; category?: string };

/** The shelf a class belongs to ("ssc" → school, "bank-job" → jobs). */
export function shelfOf(level: string): string | null {
  if (/^(ssc|class-([6-9]|10)(-|$))/.test(level)) return "school";
  if (/^(hsc|class-1[12])/.test(level)) return "hsc";
  if (/admission/.test(level)) return "admission";
  if (/^(job|bcs|bank-job|primary-teacher)/.test(level)) return "jobs";
  return null;
}

export function courseForMe(c: Row, me: MyClass): boolean {
  const mine = c.levelSlug === me.level || (!!c.category && c.category === shelfOf(me.level));
  return mine && takesSubject(c.subjectSlug, me);
}
