import "server-only";

import { and, eq, gt, isNull, or } from "drizzle-orm";

import { db } from "@/lib/db";
import { courseGrants } from "@/lib/db/schema";
import { activePlan, planLimits } from "@/lib/plans";

import type { Tier } from "./access-rules";

export * from "./access-rules";

/** Pro for this course: a Pro plan (courses.pro) or this course granted to the learner and not ended. */
export async function courseTier(userId: string | null | undefined, courseId: string): Promise<Tier> {
  if (!userId) return "free";
  const [grant, plan] = await Promise.all([
    db
      .select({ userId: courseGrants.userId })
      .from(courseGrants)
      .where(and(eq(courseGrants.userId, userId), eq(courseGrants.courseId, courseId), or(isNull(courseGrants.endsAt), gt(courseGrants.endsAt, new Date()))))
      .limit(1)
      .catch(() => []),
    activePlan(userId).catch(() => ({ plan: null })),
  ]);
  if (grant.length) return "pro";
  if (!plan.plan) return "free";
  const limits = await planLimits(plan.plan.id).catch(() => null);
  return limits && limits["courses.pro"] !== 0 ? "pro" : "free";
}
