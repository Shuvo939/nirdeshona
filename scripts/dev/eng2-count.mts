import { ENG2_UNITS, SET_ITEMS } from "../../src/lib/eng2/source";
import { parseSet } from "../../src/lib/eng2/set-text";
for (const i of SET_ITEMS) console.log(i.id, i.each, i.sets.length, [...new Set(i.sets.map((s) => (i.marks ? "marks" : parseSet(s.text).gaps.length)))].join(","), i.sets.map((s) => s.level).join(""));
for (const u of ENG2_UNITS) {
  const q = u.lessons.flatMap((l) => l.checks);
  const k: Record<string, number> = {};
  for (const c of q) k[(c as { kind?: string }).kind ?? "mcq"] = (k[(c as { kind?: string }).kind ?? "mcq"] ?? 0) + 1;
  const m = ((k.mcq ?? 0) + (k.tf ?? 0) + (k.multi ?? 0)) / q.length;
  console.log(u.n, u.slug, u.lessons.length, q.length, JSON.stringify(k), Math.round(m * 100) + "%");
}
