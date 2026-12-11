/*
 * Institution ranking for a competition: entrants grouped by the institution they typed, with
 * aggregate numbers only (no names), so it can be public. Typed names vary ("Dhaka College",
 * "dhaka college.", "Dhaka  College"), so they are grouped by a loose key and shown with the
 * spelling most entrants used.
 */

export type CertRow = { institution: string; score: number; maxScore: number; kind: "merit" | "participation" };
export type InstitutionRow = { rank: number; name: string; entrants: number; merit: number; avgPct: number; bestPct: number };

/** Institutions need at least this many entrants to be ranked, so one strong student doesn't top the list. */
export const MIN_ENTRANTS = 3;

/** "Govt. Science College, Dhaka" and "govt science college dhaka" → the same key. Bangla letters stay as they are. */
export function institutionKey(name: string): string {
  return name
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

const pct = (score: number, max: number) => (max > 0 ? (score / max) * 100 : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

export function rankInstitutions(rows: CertRow[], min = MIN_ENTRANTS): InstitutionRow[] {
  type Group = { names: Map<string, number>; pcts: number[]; merit: number };
  const groups = new Map<string, Group>();
  for (const r of rows) {
    const key = institutionKey(r.institution);
    if (!key) continue;
    const g: Group = groups.get(key) ?? { names: new Map(), pcts: [], merit: 0 };
    const shown = r.institution.trim().replace(/\s+/g, " ");
    g.names.set(shown, (g.names.get(shown) ?? 0) + 1);
    g.pcts.push(pct(r.score, r.maxScore));
    if (r.kind === "merit") g.merit++;
    groups.set(key, g);
  }
  const list = [...groups.values()]
    .filter((g) => g.pcts.length >= min)
    .map((g) => ({
      // The most used spelling; ties go to the alphabetically first, so the result is stable.
      name: [...g.names.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0],
      entrants: g.pcts.length,
      merit: g.merit,
      avgPct: round1(g.pcts.reduce((s, x) => s + x, 0) / g.pcts.length),
      bestPct: round1(Math.max(...g.pcts)),
    }))
    .sort((a, b) => b.avgPct - a.avgPct || b.entrants - a.entrants || a.name.localeCompare(b.name));
  // Equal average and size share a place.
  let rank = 0;
  return list.map((x, i) => {
    const prev = list[i - 1];
    if (!prev || prev.avgPct !== x.avgPct || prev.entrants !== x.entrants) rank = i + 1;
    return { rank, ...x };
  });
}
