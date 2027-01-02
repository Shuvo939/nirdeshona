import "server-only";

import { inArray, sql } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { aiAlerts } from "@/lib/db/schema";
import { queueEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { marksByModel } from "@/lib/exam/model-marks";
import { changedOften } from "@/lib/exam/shadow-rules";
import { setting } from "@/lib/settings";

import { alertsDue, type Alert } from "./alert-rules";
import { dhakaDay0, labelOf } from "./costs";
import { BACK_JOBS } from "./lanes";
import { dhakaMonthStart } from "./prices";

/*
 * Tells the owner about cost and failures; never stops anything. Looked at after an AI call was
 * logged, at most every five minutes in one isolate, so it never wakes the database by itself.
 */

const GAP = 5 * 60_000;
let last = 0;

export async function maybeCheckAlerts(now = Date.now()): Promise<void> {
  if (now - last < GAP) return;
  last = now;
  await checkAlerts(new Date(now)).catch((err: unknown) => console.warn("[ai alerts]", err instanceof Error ? err.message : err));
}

const rowsOf = async <T>(q: ReturnType<typeof sql>) => [...(await db.execute(q))] as T[];

export async function checkAlerts(now = new Date()): Promise<Alert[]> {
  const n = now.getTime();
  const [today, month] = [dhakaDay0(0, n).toISOString(), dhakaMonthStart(n).toISOString()];
  const jobs = sql.join(BACK_JOBS.map((j) => sql`${j}`), sql`, `);
  const [cost, users, failing, retired, l, marks, often] = await Promise.all([
    rowsOf<{ today: number; jobs: number; before: number; month: number; gemini: number }>(sql`
      select coalesce(sum(cost_usd) filter (where created_at >= ${today}::timestamptz and feature not in (${jobs})), 0)::float8 as today,
             coalesce(sum(cost_usd) filter (where created_at >= ${today}::timestamptz and feature in (${jobs})), 0)::float8 as jobs,
             coalesce(sum(cost_usd) filter (where created_at < ${today}::timestamptz and created_at >= ${dhakaDay0(7, n).toISOString()}::timestamptz and feature not in (${jobs})), 0)::float8 as before,
             coalesce(sum(cost_usd) filter (where created_at >= ${month}::timestamptz), 0)::float8 as month,
             coalesce(sum(cost_usd) filter (where created_at >= ${month}::timestamptz and provider = 'gemini'), 0)::float8 as gemini
      from ai_calls where payer = 'platform' and created_at >= least(${month}::timestamptz, ${dhakaDay0(7, n).toISOString()}::timestamptz)`),
    // A member against the price of their plan for one month; someone without a paid plan has no such price.
    rowsOf<{ id: string; name: string; usd: number; bdt: number }>(sql`
      select u.id, u.name, x.usd, p.bdt from (
        select user_id, sum(cost_usd)::float8 as usd from ai_calls where payer = 'platform' and user_id is not null and created_at >= ${month}::timestamptz and feature not in (${jobs}) group by 1 having sum(cost_usd) > 0.1 order by 2 desc limit 50
      ) x join users u on u.id = x.user_id join lateral (
        select (p.price_bdt::float8 / greatest(1, case p.interval::text when 'year' then p.interval_count * 12 when 'month' then p.interval_count else 1 end)) as bdt
        from subscriptions s join plans p on p.id = s.plan_id where s.user_id = x.user_id and p.price_bdt > 0 and s.status in ('active', 'trialing') and (s.ends_at is null or s.ends_at > now()) order by p.price_bdt desc limit 1
      ) p on true`),
    rowsOf<{ feature: string; calls: number; failed: number }>(sql`
      select feature, count(*)::int as calls, count(*) filter (where not ok)::int as failed from ai_calls
      where payer = 'platform' and feature <> 'ai-test' and created_at >= ${new Date(n - 15 * 60_000).toISOString()}::timestamptz group by 1`),
    rowsOf<{ model: string }>(sql`select distinct model from ai_calls where status = 410 and feature <> 'ai-test' and created_at >= ${new Date(n - 86_400_000).toISOString()}::timestamptz`),
    limits(),
    marksByModel(),
    setting("eval.changed"),
  ]);
  const c = cost[0];
  const due = alertsDue(
    {
      day: new Date(n + 21_600_000).toISOString().slice(0, 10),
      todayUsd: c.today,
      usualUsd: c.before / 7,
      jobsUsd: c.jobs,
      monthUsd: c.month,
      geminiMonthUsd: c.gemini,
      users: users.map((u) => ({ id: u.id, name: u.name, usd: u.usd, percent: ((u.usd * l.taka) / u.bdt) * 100 })),
      failing: failing.map((f) => ({ ...f, label: labelOf(f.feature) })),
      retired: retired.map((r) => r.model),
      changed: marks.filter((m) => changedOften(m, often)).map((m) => ({ model: `${m.provider}/${m.model}`, reviewed: m.reviewed, changed: m.changed })),
    },
    l,
  );
  if (!due.length) return [];
  // The insert decides who sends: two isolates looking at the same moment send one message.
  const fresh = await db.insert(aiAlerts).values(due.map((a) => ({ key: a.key, title: a.title, body: a.body }))).onConflictDoNothing().returning({ key: aiAlerts.key });
  const send = due.filter((a) => fresh.some((f) => f.key === a.key));
  for (const a of send) await tell(a);
  return send;
}

async function limits() {
  const [times, dayUsd, first, second, third, step, userPercent, geminiUsd, geminiPercent, failPercent, taka] = await Promise.all([
    setting("alerts.dayTimes"),
    setting("alerts.dayUsd"),
    setting("alerts.month1"),
    setting("alerts.month2"),
    setting("alerts.month3"),
    setting("alerts.monthStep"),
    setting("alerts.userPercent"),
    setting("alerts.geminiUsd"),
    setting("alerts.geminiPercent"),
    setting("alerts.failPercent"),
    setting("ai.usdTaka"),
  ]);
  return { times, dayUsd, first, second, third, step, userPercent, geminiUsd, geminiPercent, failPercent, taka };
}

async function tell(a: Alert): Promise<void> {
  const owners = await rowsOf<{ id: string; email: string }>(sql`select id, email from users where role = 'super_admin'`);
  for (const o of owners) await notify(o.id, { kind: "system", title: a.title, body: a.body, href: null }, { email: false });
  // Without ADMIN_EMAIL the super admins get it at their own address.
  const set = env("ADMIN_EMAIL");
  for (const [i, to] of (set ? [set] : owners.map((o) => o.email)).entries()) await queueEmail({
    to,
    subject: a.title,
    eyebrow: "AI cost and health",
    heading: a.title,
    body: `${a.body} Nothing was stopped.`,
    cta: { label: "Open AI costs", url: `https://${env("ADMIN_HOST") ?? "admin.nirdeshona.com"}/en/admin/ai/costs` },
    template: "ai-alert",
    idempotencyKey: `ai-alert-${a.key}-${i}`,
  }).catch((e: unknown) => console.warn("[ai alerts] e-mail", e instanceof Error ? e.message : e));
}

export const recentAlerts = () => db.select().from(aiAlerts).orderBy(sql`${aiAlerts.at} desc`).limit(10);
/** For tests. */
export const forgetAlerts = (keys: string[]) => db.delete(aiAlerts).where(inArray(aiAlerts.key, keys));
