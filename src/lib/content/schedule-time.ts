/* Pure helpers for scheduled publishing (tested; no database). */

/** Parse the editor's go-live time; must be in the future (a little slack for slow forms). */
export function parseScheduleTime(raw: unknown, now = Date.now()): Date | "missing" | "past" {
  if (typeof raw !== "string" || !raw) return "missing";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "missing";
  if (d.getTime() < now + 60_000) return "past";
  return d;
}
