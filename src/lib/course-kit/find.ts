import type { Locale } from "@/lib/i18n/config";

import type { KitContent } from "./content";
import { flat, matchEntries, type CourseEntry } from "./search";

/** Lessons and labs of a course that hold every word of the query, best first. */
export async function findInKit(c: KitContent, query: string, locale: Locale, limit = 30) {
  if (query.trim().length < 2) return [];
  const entries = await c.entries();
  const names = c.labels(locale).labNames;
  const all = c.labs ?? c.homeLabs.map((id) => ({ id, chapter: c.units.find((u) => u.labs.includes(id))?.n ?? c.kit.first }));
  const labs = all.map(({ id, chapter }): CourseEntry => ({ id: `${c.kit.id}-lab-${id}`, kind: "lab", chapter, title: names[id], path: `${c.kit.path}/lab/${id}`, lab: id, heads: [], text: { title: flat(`${names[id]} ${id} lab ল্যাব`), heads: "", body: "" } }));
  return matchEntries(query, [...entries, ...labs], new Set(c.words))
    .slice(0, limit)
    .map(({ entry, head }) => ({ id: entry.id, kind: entry.kind, chapter: entry.chapter, title: entry.title, head, path: entry.path }));
}
