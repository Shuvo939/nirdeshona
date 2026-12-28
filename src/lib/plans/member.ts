import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { subscriptions } from "@/lib/db/schema";
import { myCourseAccess } from "@/lib/purchases";

import { activePlan } from "./index";
import { trialState, type MemberPlan } from "./member-rules";

/** The plan that runs now, whether a trial can still be started, and the courses already open. */
export async function memberPlan(userId: string): Promise<MemberPlan> {
  const [{ plan, sub }, subs, courses] = await Promise.all([
    activePlan(userId),
    db.select({ source: subscriptions.source, status: subscriptions.status, endsAt: subscriptions.endsAt }).from(subscriptions).where(eq(subscriptions.userId, userId)),
    myCourseAccess(userId),
  ]);
  return {
    plan: sub && plan ? { id: plan.id, nameBn: plan.nameBn, nameEn: plan.nameEn, endsAt: sub.endsAt?.toISOString() ?? null, trial: sub.source === "trial" } : null,
    trial: trialState(subs),
    courses: courses.map((c) => ({ slug: c.slug, endsAt: c.endsAt?.toISOString() ?? null })),
  };
}
