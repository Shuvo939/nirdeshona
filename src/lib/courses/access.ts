import "server-only";

import { and, eq, gt, isNull, or } from "drizzle-orm";

import { db } from "@/lib/db";
import { courseGrants } from "@/lib/db/schema";
import { activePlan, planLimits } from "@/lib/plans";

import type { Tier } from "./access-rules";

export * from "./access-rules";

/** Pro for this course: a Pro plan (courses.pro) or this course granted to the learner and not ended. Throws when that can't be read: a paying learner is never told to buy. */
export async function courseTier(userId: string | null | undefined, courseId: string): Promise<Tier> {
  if (!userId) return "free";
  const [grant, plan] = await Promise.allSettled([
    db
      .select({ userId: courseGrants.userId })
      .from(courseGrants)
      .where(and(eq(courseGrants.userId, userId), eq(courseGrants.courseId, courseId), or(isNull(courseGrants.endsAt), gt(courseGrants.endsAt, new Date()))))
      .limit(1),
    activePlan(userId),
  ]);
  if (grant.status === "fulfilled" && grant.value.length) return "pro";
  const plan1 = plan.status === "fulfilled" ? plan.value.plan : null;
  if (plan1 && (await planLimits(plan1.id))["courses.pro"] !== 0) return "pro";
  if (grant.status === "rejected") throw grant.reason;
  if (plan.status === "rejected") throw plan.reason;
  return "free";
}
