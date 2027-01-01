import { outlineOf } from "./content";
import type { Index } from "./format";
import { readKey, type Kit } from "./kit";
import { hallOnly } from "./sets";

/** The pages that show whether one lesson is open (its row's key): its own, its unit's and the unit's check. Addresses without the language. */
export function lessonPages(kit: Kit, row: string): string[] {
  const k = readKey(row);
  if (!k || k.kit.id !== kit.id) return [];
  const unit = `${kit.path}/${k.unitSlug}`;
  return [`${unit}/${k.lesson}`, unit, `${unit}/test`];
}

/** Which pages of a course read something that differs between two indexes; "all" when names, order or numbers changed (every page has the menu). */
export function changedPages(kit: Kit, a: Index, b: Index): string[] | "all" {
  // What is in every page or in lists: titles, order, minutes, parts, sets' names. Compared without the files' hashes.
  const names = (x: Index) =>
    JSON.stringify([outlineOf({ kit, units: x.units }), x.units.map(({ bank: _b, lessons, ...u }) => [u, lessons.map(({ text: _t, q: _q, past: _p, ...l }) => l)]), x.items.map(({ rows, ...i }) => [i, rows.map(({ paper: _p, answers: _a, ...r }) => r)]), (x.challenges ?? []).map(({ file: _f, ...c }) => c)]);
  if (names(a) !== names(b)) return "all";
  const out = new Set<string>();
  for (const [i, u] of b.units.entries()) {
    const unit = `${kit.path}/${u.slug}`;
    if (u.bank !== a.units[i].bank) out.add(unit);
    for (const [j, l] of u.lessons.entries()) {
      const had = a.units[i].lessons[j];
      if (l.text !== had.text || l.q !== had.q || l.past !== had.past) out.add(`${unit}/${l.slug}`);
      if (l.q !== had.q) out.add(`${unit}/test`);
    }
  }
  // Questions in parts and MCQ papers open in the exam hall only: they have no page.
  for (const [i, item] of b.items.entries()) if (!hallOnly(item)) for (const [j, r] of item.rows.entries()) if (r.paper !== a.items[i].rows[j].paper) out.add(`${kit.path}/tests/${r.slug}`);
  // The page of a challenge has its tests when challenges are open to all.
  for (const [i, c] of (b.challenges ?? []).entries()) if (c.file !== a.challenges![i].file) out.add(`${kit.path}/challenges/${c.key}`);
  return [...out];
}
