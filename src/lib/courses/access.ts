import "server-only";

import { sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { FEATURES } from "@/lib/plans/features";

import type { Tier } from "./access-rules";

export * from "./access-rules";

/** What says whether a learner is Pro in a course, as one column: the course granted to them, and their plan's "all Pro courses". */
export type ProFacts = { granted: boolean; plan: boolean; listed: boolean; limit: number | null };
export const proFacts = (userId: string, courseId: string | null): SQL => sql`(
  select json_build_object(
    'granted', exists (select 1 from course_grants g where g.user_id = ${userId} and g.course_id = ${courseId}::uuid and (g.ends_at is null or g.ends_at > now())),
    'plan', p.id is not null, 'listed', f.plan_id is not null, 'limit', f."limit")
  from (select coalesce(
    (select s.plan_id from subscriptions s join plans pl on pl.id = s.plan_id where s.user_id = ${userId} and s.status in ('active', 'trialing') and s.starts_at <= now() and (s.ends_at is null or s.ends_at > now()) order by pl.sort desc, s.created_at desc limit 1),
    (select id from plans where slug = 'free')) as id) p
  left join plan_features f on f.plan_id = p.id and f.feature = 'courses.pro')`;
/** Granted, or on a plan whose limit isn't 0 (null = no limit; not listed = the built-in one). */
export const proOf = (f: ProFacts): boolean => f.granted || (f.plan && (f.listed ? f.limit : FEATURES["courses.pro"].free) !== 0);

/** Pro for this course: a Pro plan (courses.pro) or this course granted to the learner and not ended. Throws when that can't be read: a paying learner is never told to buy. */
export async function courseTier(userId: string | null | undefined, courseId: string): Promise<Tier> {
  if (!userId) return "free";
  const [r] = await db.execute<{ pro: ProFacts | string }>(sql`select ${proFacts(userId, courseId)} as pro`);
  return proOf(typeof r.pro === "string" ? (JSON.parse(r.pro) as ProFacts) : r.pro) ? "pro" : "free";
}
