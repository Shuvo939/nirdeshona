import type { FilterTab } from "@/components/ui/list-filter";
import type { examFacets, levelTree } from "@/lib/content/queries";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { subjectOrder, takesSubject } from "@/lib/syllabus/choices";
import { GROUP_LEVELS, groupRank, GROUPS, type Group } from "@/lib/syllabus/groups";

type Facets = Awaited<ReturnType<typeof examFacets>>;
type Tree = Awaited<ReturnType<typeof levelTree>>;
type Mine = { level: string | null; group: string | null; subjects?: string[] } | null;

const UUID = /^[0-9a-f-]{36}$/;
/** Matches no exam: an address naming a class that isn't there. */
const NOWHERE = "00000000-0000-0000-0000-000000000000";

/**
 * Class, group and subject on /exams and /study: what the address (`level`, `group`, `subject`) and the member's own setup
 * mean, and which choices there are. Pure. `level` is a slug or, in older links, an id.
 */
export function examScope(o: { facets: Facets; tree: Tree; mine: Mine; practised?: string[]; locale: Locale; level?: string; group?: string }) {
  const { facets, tree, mine, practised = [] } = o;
  const bn = o.locale === "bn";
  const byId = new Map(tree.map((l) => [l.id, l]));
  // Exams sit on a class (SSC) or one of its sub-classes (an admission unit): the menu shows the
  // classes, and a second menu beside it the sub-classes of the chosen one.
  const topOf = (id: string) => {
    const l = byId.get(id);
    return l?.parentId && byId.has(l.parentId) ? l.parentId : id;
  };
  const count = new Map<string, number>();
  for (const f of facets) {
    count.set(f.levelId, (count.get(f.levelId) ?? 0) + f.n);
    const top = topOf(f.levelId);
    if (top !== f.levelId) count.set(top, (count.get(top) ?? 0) + f.n);
  }
  const facetLevel = new Map(facets.map((f) => [f.levelId, f]));
  const levelFor = (id: string) => {
    const l = byId.get(id);
    const f = facetLevel.get(id);
    return { id, slug: l?.slug ?? f?.levelSlug ?? id, name: (l ? (bn ? l.nameBn : l.nameEn) : f ? (bn ? f.levelBn : f.levelEn) : "") ?? "", n: count.get(id) ?? 0 };
  };
  const order = new Map(tree.map((l, i) => [l.id, i]));
  const levels = [...new Set(facets.map((f) => topOf(f.levelId)))].sort((a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999)).map(levelFor);
  const picked = o.level ? tree.find((l) => l.slug === o.level || (UUID.test(o.level!) && l.id === o.level)) : undefined;
  const active = picked ? levelFor(topOf(picked.id)) : undefined;
  const activeSub = picked && active && picked.id !== active.id ? levelFor(picked.id) : undefined;
  const subs = active ? tree.filter((l) => l.parentId === active.id && count.get(l.id)).map((l) => levelFor(l.id)) : [];
  const scope = active ? (activeSub ? [activeSub.id] : [active.id, ...subs.map((x) => x.id)]) : null;

  // Class 9 to HSC and admission: the group narrows subjects (a humanities student doesn't see physics). A member's
  // own group is chosen from the start, like their class; "all" shows every group.
  const grouped = !!active && (GROUP_LEVELS.test(active.slug) || active.slug.startsWith("admission"));
  const isGroup = (g?: string | null): g is Group => (GROUPS as readonly string[]).includes(g ?? "");
  const activeGroup = !grouped ? undefined : isGroup(o.group) ? o.group : o.group !== "all" && isGroup(mine?.group) ? mine.group : undefined;
  // In their own class and group, only the subjects they take (economics but not civics).
  const own = !!mine && !!active && mine.level === active.slug && mine.group === (activeGroup ?? null);
  const studies = { level: active?.slug ?? null, group: activeGroup ?? null, subjects: own ? (mine.subjects ?? []) : [] };
  const takes = (slug: string | null, levelSlug?: string | null) => takesSubject(slug, studies, levelSlug ?? active?.slug ?? null);
  const often = (id: string) => (practised.includes(id) ? practised.indexOf(id) : 999);
  const rows = facets
    .filter((f) => !scope || scope.includes(f.levelId))
    .filter((f) => takes(f.subjectSlug, f.levelSlug))
    .sort((a, b) => subjectOrder(a.subjectSlug) - subjectOrder(b.subjectSlug) || groupRank(a.subjectSlug, activeGroup ?? null) - groupRank(b.subjectSlug, activeGroup ?? null));
  const subjects = active
    ? [...new Map(rows.map((f) => [f.subjectId, { id: f.subjectId, slug: f.subjectSlug, name: (bn ? f.subjectBn : f.subjectEn) ?? "" }])).values()].map((s) => ({ ...s, n: rows.reduce((sum, f) => sum + (f.subjectId === s.id ? f.n : 0), 0) }))
    : [];
  return {
    counts: count,
    levels,
    active,
    activeSub,
    subs,
    /** Level ids to list; undefined: every class. */
    levelIds: scope ?? (o.level ? [NOWHERE] : undefined),
    grouped,
    activeGroup,
    own,
    takes,
    subjects,
    live: rows.reduce((sum, f) => sum + f.live, 0),
    /** The subject they practise most, else the first in the usual order. */
    usual: [...subjects].sort((a, b) => often(a.id) - often(b.id))[0]?.id,
    /** Address parts that keep the choice: "all groups" is said aloud, or the member's own would come back. */
    level: (activeSub ?? active)?.slug,
    group: activeGroup ?? (grouped && o.group === "all" ? "all" : undefined),
  };
}
export type ExamScope = ReturnType<typeof examScope>;

/** The class, group and subject tabs of the filter card. `link` builds an address: `level` alone starts over, the rest keep the choice. */
export function scopeTabs(
  s: ExamScope,
  o: { t: Dict; n: (v: number) => string; link: (p: { level?: string; group?: string; subject?: string }) => string; allHref: string; allLabel: string; allValue: string; subject?: string; asked?: boolean; anySubject?: boolean },
): FilterTab[] {
  const B = o.t.exams.browse;
  const G = o.t.onboarding.groups;
  const level = (slug: string) => o.link({ level: slug });
  const tabs: FilterTab[] = [
    {
      key: "class",
      label: B.classTab,
      value: s.activeSub?.name ?? s.active?.name ?? o.allValue,
      options: s.levels.map((l) => ({ href: level(l.slug), label: l.name, count: o.n(l.n), active: s.active?.id === l.id })),
      more:
        s.active && s.subs.length > 0
          ? { label: s.active.name, options: [{ href: level(s.active.slug), label: B.allOf, active: !s.activeSub }, ...s.subs.map((x) => ({ href: level(x.slug), label: x.name, count: o.n(x.n), active: s.activeSub?.id === x.id }))] }
          : undefined,
      all: { href: o.allHref, label: o.allLabel, active: !s.active },
    },
  ];
  if (s.grouped)
    tabs.push({
      key: "group",
      label: B.group,
      value: s.activeGroup ? G[s.activeGroup] : B.allGroups,
      options: [...(["science", "commerce", "humanities"] as const).map((g) => ({ href: o.link({ level: s.level, group: g }), label: G[g], active: s.activeGroup === g })), { href: o.link({ level: s.level, group: "all" }), label: B.allGroups, active: !s.activeGroup }],
    });
  if (s.subjects.length > 1 || (o.asked && s.subjects.length > 0))
    tabs.push({
      key: "subject",
      label: B.subjectTab,
      value: s.subjects.find((x) => x.id === o.subject)?.name ?? B.allSubjects,
      options: [
        ...(o.anySubject ? [{ href: o.link({ level: s.level, group: s.group }), label: B.allSubjects, active: !o.subject }] : []),
        ...s.subjects.map((x) => ({ href: o.link({ level: s.level, group: s.group, subject: x.id }), label: x.name, count: o.n(x.n), active: o.subject === x.id })),
      ],
    });
  return tabs;
}
