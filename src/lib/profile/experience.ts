import "server-only";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { profileExperiences } from "@/lib/db/schema";

export { monthsBetween } from "./experience-time";

import { EXPERIENCE_KINDS, EXPERIENCE_MAX, type ExperienceKind } from "./experience-time";
export { EXPERIENCE_KINDS, EXPERIENCE_MAX, type ExperienceKind };

export type Experience = {
  id: string;
  title: string;
  org: string;
  kind: ExperienceKind;
  location: string | null;
  startsOn: string;
  endsOn: string | null;
  description: string | null;
};

/** Current ones first, then by when they started, newest first. */
export async function listExperiences(userId: string): Promise<Experience[]> {
  const rows = await db
    .select()
    .from(profileExperiences)
    .where(eq(profileExperiences.userId, userId))
    .orderBy(sql`${profileExperiences.endsOn} is null desc`, desc(profileExperiences.startsOn), asc(profileExperiences.createdAt))
    .limit(EXPERIENCE_MAX);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    org: r.org,
    kind: (EXPERIENCE_KINDS as readonly string[]).includes(r.kind) ? (r.kind as ExperienceKind) : "other",
    location: r.location,
    startsOn: r.startsOn,
    endsOn: r.endsOn,
    description: r.description,
  }));
}

export type ExperienceInput = Omit<Experience, "id">;

/** Add (no id) or change one of the member's own. False when it isn't theirs or they have too many. */
export async function saveExperience(userId: string, id: string | null, input: ExperienceInput): Promise<boolean> {
  if (id) {
    const r = await db
      .update(profileExperiences)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(profileExperiences.id, id), eq(profileExperiences.userId, userId)))
      .returning({ id: profileExperiences.id });
    return r.length > 0;
  }
  const [{ n }] = await db.select({ n: count() }).from(profileExperiences).where(eq(profileExperiences.userId, userId));
  if (n >= EXPERIENCE_MAX) return false;
  await db.insert(profileExperiences).values({ ...input, userId });
  return true;
}

export async function deleteExperience(userId: string, id: string): Promise<boolean> {
  const r = await db
    .delete(profileExperiences)
    .where(and(eq(profileExperiences.id, id), eq(profileExperiences.userId, userId)))
    .returning({ id: profileExperiences.id });
  return r.length > 0;
}
