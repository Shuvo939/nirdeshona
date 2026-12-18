/*
 * The member's own exam level, remembered in a small cookie so /exams can open straight on it.
 * PrefsProvider writes it from the member's setup (class and group) and clears it on sign-out;
 * src/proxy.ts reads it and redirects a bare /exams to /exams?level=<slug>[&group=<g>].
 * No database and no session lookup: the value is only a level slug and a group.
 */
export const EXAM_PICK_COOKIE = "nd.exlvl";

const GROUPS = ["science", "commerce", "humanities"] as const;
export type PickGroup = (typeof GROUPS)[number];
const VALUE = /^([a-z0-9][a-z0-9-]{0,47})(?:~(science|commerce|humanities))?$/;

export function formatPick(level: string, group?: string | null): string | null {
  const g = group && (GROUPS as readonly string[]).includes(group) ? `~${group}` : "";
  const v = `${level}${g}`;
  return VALUE.test(v) ? v : null;
}

export function parsePick(raw: string | undefined | null): { level: string; group: PickGroup | null } | null {
  if (!raw) return null;
  const m = VALUE.exec(decodeURIComponent(raw));
  return m ? { level: m[1], group: (m[2] as PickGroup | undefined) ?? null } : null;
}

/** /exams?level=…&group=… for a remembered pick. */
export function pickQuery(p: { level: string; group: PickGroup | null }): string {
  const q = new URLSearchParams({ level: p.level });
  if (p.group) q.set("group", p.group);
  return q.toString();
}
