import "server-only";

import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { levels, profiles } from "@/lib/db/schema";
import { activePlan, planLimits } from "@/lib/plans";

import { normalizePrefs, type Prefs } from "./defs";

export type MyPrefs = {
  prefs: Prefs;
  /** For ad targeting and the tab bar (from onboarding). */
  kind: string | null;
  level: string | null;
  group: string | null;
  adFree: boolean;
};

/** The member's saved layout and display choices (defaults where unset). */
export async function readPrefs(userId: string): Promise<Prefs> {
  const [row] = await db.select({ prefs: profiles.prefs }).from(profiles).where(eq(profiles.userId, userId));
  return normalizePrefs(row?.prefs);
}

/** Everything the browser keeps about the member's own setup (GET /api/me/prefs). */
export async function myPrefs(userId: string): Promise<MyPrefs> {
  const [[row], { plan }] = await Promise.all([
    db.select({ prefs: profiles.prefs, kind: profiles.accountType, level: profiles.levelSlug, group: profiles.groupSlug }).from(profiles).where(eq(profiles.userId, userId)),
    activePlan(userId).catch(() => ({ plan: null })),
  ]);
  const limits = plan ? await planLimits(plan.id).catch(() => null) : null;
  return {
    prefs: normalizePrefs(row?.prefs),
    kind: row?.kind ?? null,
    level: row?.level ?? null,
    group: row?.group ?? null,
    adFree: !!limits && limits["ads.free"] !== 0,
  };
}

/** The member's class, group and subjects from their setup (/welcome), or null when they haven't chosen one. */
export async function myClass(userId: string): Promise<{ level: string; group: string | null; subjects: string[] } | null> {
  const [row] = await db.select({ level: profiles.levelSlug, group: profiles.groupSlug, subjects: profiles.subjectSlugs }).from(profiles).where(eq(profiles.userId, userId));
  return row?.level ? { level: row.level, group: row.group ?? null, subjects: row.subjects ?? [] } : null;
}

/** The same with the class's name, for pages that say who a list is for. */
export async function myClassNamed(userId: string) {
  const [row] = await db
    .select({ level: profiles.levelSlug, group: profiles.groupSlug, subjects: profiles.subjectSlugs, type: profiles.accountType, levelId: levels.id, nameBn: sql<string>`coalesce(${levels.nameBn}, '')`, nameEn: sql<string>`coalesce(${levels.nameEn}, '')` })
    .from(profiles)
    .leftJoin(levels, eq(levels.slug, profiles.levelSlug))
    .where(eq(profiles.userId, userId));
  return row?.level && row.levelId ? { level: row.level, group: row.group ?? null, subjects: row.subjects ?? [], student: !row.type || row.type === "student", levelId: row.levelId, nameBn: row.nameBn, nameEn: row.nameEn } : null;
}

/** Merges a change into the saved prefs (normalised, so nothing invalid is ever stored). */
export async function writePrefs(userId: string, patch: Record<string, unknown>): Promise<Prefs> {
  const current = await readPrefs(userId);
  const next = normalizePrefs({ ...current, ...patch });
  await db
    .insert(profiles)
    .values({ userId, prefs: next })
    .onConflictDoUpdate({ target: profiles.userId, set: { prefs: next, updatedAt: new Date() } });
  return next;
}
