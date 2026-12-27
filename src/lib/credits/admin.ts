import "server-only";

import { and, eq, gt, inArray, or, sql } from "drizzle-orm";

import { estimateCost } from "@/lib/ai/prices";
import { db } from "@/lib/db";
import { aiCalls, plans, users } from "@/lib/db/schema";
import { planMonths } from "@/lib/plans/price";
import { setting } from "@/lib/settings";

import { creditMismatches, creditPriceList } from "./index";
import { ACTION_KEYS, CREDIT_TAKA, type Action } from "./rules";

/** Which AI calls a job makes (the `feature` in `ai_calls`). A quiz of 5 and of 10 share one. */
const CALLS: Partial<Record<Action, string>> = { tutor: "tutor", pdf: "pdf", pdfjob: "pdf", grade: "grading", writing: "writing", coach: "coach", summary: "summary", quiz5: "quizmaker", quiz10: "quizmaker", scan: "scan" };

/** Everything the owner's credits page shows. */
export async function creditsAdmin() {
  const [all, prices, taka, calls, wrong] = await Promise.all([
    db.select().from(plans).orderBy(plans.sort),
    creditPriceList(),
    setting("ai.usdTaka"),
    db
      .select({ feature: aiCalls.feature, model: aiCalls.model, n: sql<number>`count(*)::int`, i: sql<number>`coalesce(sum(${aiCalls.inputTokens}), 0)::float`, o: sql<number>`coalesce(sum(${aiCalls.outputTokens}), 0)::float` })
      .from(aiCalls)
      .where(and(eq(aiCalls.ok, true), eq(aiCalls.payer, "platform"), gt(aiCalls.createdAt, sql`now() - interval '30 days'`)))
      .groupBy(aiCalls.feature, aiCalls.model),
    creditMismatches(),
  ]);
  const real = (feature: string | undefined) => {
    const rows = calls.filter((c) => c.feature === feature);
    const n = rows.reduce((s, r) => s + r.n, 0);
    return n ? { n, taka: (rows.reduce((s, r) => s + estimateCost(r.model, r.i, r.o), 0) / n) * taka } : null;
  };
  const pro = all.filter((p) => p.interval !== "free" && p.priceBdt > 0);
  return {
    free: all.find((p) => p.interval === "free")?.credits ?? 0,
    pro: (pro.find((p) => p.active) ?? pro[0])?.credits ?? 0,
    trial: (pro.find((p) => p.active) ?? pro[0])?.trialCredits ?? 0,
    plans: pro.filter((p) => p.active).map((p) => ({ slug: p.slug, price: p.priceBdt, months: planMonths(p) ?? 0 })),
    prices: ACTION_KEYS.map((k) => ({ action: k, credits: prices[k], covers: prices[k] * CREDIT_TAKA, real: real(CALLS[k]) })),
    wrong,
  };
}

/** People by username, e-mail or id: what an admin pastes in to gift credits to several at once. */
export async function findPeople(list: string[]) {
  const names = [...new Set(list.map((x) => x.trim().replace(/^@/, "").toLowerCase()).filter(Boolean))].slice(0, 200);
  if (!names.length) return { found: [], missing: [] };
  const rows = await db
    .select({ id: users.id, name: users.name, username: users.username, email: users.email })
    .from(users)
    .where(or(inArray(sql`lower(${users.username})`, names), inArray(sql`lower(${users.email})`, names), inArray(sql`lower(${users.id})`, names)));
  const known = new Set(rows.flatMap((r) => [r.username?.toLowerCase(), r.email.toLowerCase(), r.id.toLowerCase()]));
  return { found: rows, missing: names.filter((n) => !known.has(n)) };
}
