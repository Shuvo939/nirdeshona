/** Pure helpers for the admin Insights page (lib/admin/insights.ts reads the numbers). */

/** Whole percent of part / total, or null when there is nothing to divide. */
export function rate(part: number, total: number): number | null {
  return total > 0 ? Math.round((part / total) * 100) : null;
}

/** Colour band for a percentage where higher is better. */
export function band(pct: number | null, warnBelow = 60, badBelow = 40): "good" | "warn" | "bad" | "none" {
  if (pct === null) return "none";
  return pct < badBelow ? "bad" : pct < warnBelow ? "warn" : "good";
}

/** Average course progress: finished lesson rows over (students × lessons). */
export function avgProgress(doneRows: number, enrolled: number, lessons: number): number | null {
  return rate(doneRows, enrolled * lessons);
}

/** One-line plain text from a Markdown stem, cut to `max` characters. */
export function plainLine(md: string, max = 120): string {
  const s = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}
