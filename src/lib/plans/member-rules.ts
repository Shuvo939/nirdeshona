/* What a member already has, for pages that sell (safe in the browser). */

export type MemberPlan = {
  /** The paid or trial plan that runs now; null on Free. */
  plan: { id: string; nameBn: string; nameEn: string; endsAt: string | null; trial: boolean } | null;
  trial: "ok" | "used" | "running";
  courses: { slug: string; endsAt: string | null }[];
};

/** One free trial a person, and not while a plan runs. The same rule starts the trial (actions/plans.ts). */
export function trialState(subs: { source: string; status: string; endsAt: Date | null }[], now = new Date()): MemberPlan["trial"] {
  if (subs.some((s) => s.source === "trial")) return "used";
  return subs.some((s) => (s.status === "active" || s.status === "trialing") && (!s.endsAt || s.endsAt > now)) ? "running" : "ok";
}
