/*
 * The filter on /courses: class, group and subject, then access and level. Pure. A tab or chip is offered only
 * when it would change the list, so a small catalogue shows no empty choices.
 */
import { takesSubject } from "@/lib/syllabus/choices";
import { GROUP_LEVELS, GROUPS, type Group } from "@/lib/syllabus/groups";

type Row = { id: string; levelSlug?: string | null; subjectSlug?: string | null; category?: string; difficulty: string; access?: string };

/** Courses for no class in particular (skills). */
export const NO_CLASS = "general";
export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export type Pick = { class?: string; group?: Group; subject?: string; access?: "free" | "pro"; level?: (typeof DIFFICULTIES)[number]; cat?: string };

const classOf = (c: Row) => c.levelSlug ?? NO_CLASS;
/** A course with some Pro lessons is under Pro: its price label says "Free + Pro". */
const accessOf = (c: Row) => (c.access && c.access !== "free" ? "pro" : "free");

const inClass = (p: Pick) => (c: Row) => !p.class || classOf(c) === p.class;
const inGroup = (p: Pick) => (c: Row) => !p.group || takesSubject(c.subjectSlug, { level: c.levelSlug ?? null, group: p.group }, c.levelSlug);
const inSubject = (p: Pick) => (c: Row) => !p.subject || c.subjectSlug === p.subject;

export function parsePick(get: (k: string) => string | undefined): Pick {
  const one = <T extends string>(v: string | undefined, of: readonly T[]) => of.find((x) => x === v);
  return {
    class: get("class"),
    group: one(get("group"), GROUPS),
    subject: get("subject"),
    access: one(get("access"), ["free", "pro"] as const),
    level: one(get("level"), DIFFICULTIES),
    cat: get("cat"),
  };
}

export function filterCourses<C extends Row>(list: C[], p: Pick): C[] {
  return list.filter((c) => inClass(p)(c) && inGroup(p)(c) && inSubject(p)(c) && (!p.access || accessOf(c) === p.access) && (!p.level || c.difficulty === p.level) && (!p.cat || c.category === p.cat));
}

const tally = <T extends string>(list: Row[], of: (c: Row) => T | null | undefined) => {
  const m = new Map<T, number>();
  for (const c of list) {
    const k = of(c);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
};

export function courseFacets(all: Row[], p: Pick) {
  const classes = tally(all, classOf);
  const atClass = all.filter(inClass(p));
  // Groups only within a class that has them, and only when they really differ there.
  const lists = p.class && GROUP_LEVELS.test(p.class) ? GROUPS.map((g) => ({ group: g, n: atClass.filter(inGroup({ group: g })).length, key: atClass.filter(inGroup({ group: g })).map((c) => c.id).join() })) : [];
  const groups = new Set(lists.map((l) => l.key)).size > 1 ? lists.map(({ group, n }) => ({ group, n })) : [];
  const atGroup = atClass.filter(inGroup(p));
  const subjects = tally(atGroup, (c) => c.subjectSlug);
  const here = atGroup.filter(inSubject(p));
  const sorts = <T extends string>(m: Map<T, number>, on: T | undefined) => (m.size > 1 || (on && m.has(on)) ? m : new Map<T, number>());
  return {
    classes: classes.size > 1 ? classes : new Map<string, number>(),
    groups,
    subjects: subjects.size > 1 || p.subject ? subjects : new Map<string, number>(),
    access: sorts(tally(here.filter((c) => !p.level || c.difficulty === p.level), accessOf), p.access),
    levels: sorts(tally(here.filter((c) => !p.access || accessOf(c) === p.access), (c) => c.difficulty as (typeof DIFFICULTIES)[number]), p.level),
  };
}
