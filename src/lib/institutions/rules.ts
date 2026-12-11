/* Pure rules for institutions (no database), so they can be unit tested. */

export type InstRole = "admin" | "teacher" | "student";

/** Admins and teachers see the whole dashboard; students see their quizzes. */
export const isInstStaff = (r: InstRole | null | undefined): r is "admin" | "teacher" => r === "admin" || r === "teacher";

/**
 * The role after joining with a code: a teacher code makes a student a teacher; nobody is ever
 * moved down (an admin stays admin, a teacher who uses the student code stays teacher).
 * null = nothing changes.
 */
export function roleAfterJoin(current: InstRole | null, code: "student" | "teacher"): InstRole | null {
  const rank = { student: 0, teacher: 1, admin: 2 } as const;
  const next: InstRole = code;
  if (!current) return next;
  return rank[next] > rank[current] ? next : null;
}

/** A readable, URL-safe slug from an institution's name (Bangla kept), with a short suffix for uniqueness. */
export function institutionSlug(name: string, suffix: string): string {
  const base = name
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
  return base ? `${base}-${suffix}` : suffix;
}

export const NAME_MIN = 3;
export const NAME_MAX = 120;

/** Percent with one decimal, or null when nothing was graded. */
export const pct1 = (score: number | null, max: number | null) => (score == null || !max ? null : Math.round((score / max) * 1000) / 10);
