import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

import { monthForecast } from "./alert-rules";
import { BACK_JOBS } from "./lanes";
import { dhakaMonthStart, ratesOf } from "./prices";
import { TASKS } from "./tasks";

/*
 * What the AI costs us, from `ai_calls.cost_usd`: our estimate at list prices, worked out when each
 * call is logged. Calls paid by a member's own AI are never in it. For super admins only.
 */

const rowsOf = async <T>(q: ReturnType<typeof sql>) => [...(await db.execute(q))] as T[];
const back = sql.join(BACK_JOBS.map((j) => sql`${j}`), sql`, `);
/** The start of a day in Dhaka, `ago` days back. */
export const dhakaDay0 = (ago = 0, now = Date.now()) => new Date(Math.floor((now + 21_600_000) / 86_400_000 - ago) * 86_400_000 - 21_600_000);
const at = (d: Date) => sql`${d.toISOString()}::timestamptz`;
export const labelOf = (feature: string) => (Object.hasOwn(TASKS, feature) ? TASKS[feature as keyof typeof TASKS].label : feature === "ai-test" ? "Trying a model" : feature === "meaning" ? "Search by meaning" : feature);

/** Whose work it was: the team's jobs, a member by plan at that moment, a visitor, or the site itself. */
const GROUP = sql`case when c.feature in (${back}) then 'staff'
  when c.user_id is not null then case when exists (select 1 from subscriptions s join plans p on p.id = s.plan_id where s.user_id = c.user_id and p.slug <> 'free' and s.status in ('active', 'trialing') and s.starts_at <= c.created_at and (s.ends_at is null or s.ends_at > c.created_at)) then 'pro' else 'free' end
  when c.guest then 'guest' else 'site' end`;

export type Share = { key: string; calls: number; usd: number };

export async function aiCosts(now = new Date()) {
  const month = dhakaMonthStart(now.getTime());
  const today = dhakaDay0(0, now.getTime());
  const mine = sql`from ai_calls c where c.payer = 'platform' and c.created_at >= ${at(month)}`;
  const share = (by: ReturnType<typeof sql>) => rowsOf<Share>(sql`select ${by} as key, count(*)::int as calls, coalesce(sum(c.cost_usd), 0)::float8 as usd ${mine} group by 1 order by 3 desc, 2 desc`);
  const [[sum], providers, features, groups, people, days, big, tokens] = await Promise.all([
    rowsOf<{ month: number; today: number; jobs: number; calls: number }>(sql`
      select coalesce(sum(c.cost_usd), 0)::float8 as month, count(*)::int as calls,
             coalesce(sum(c.cost_usd) filter (where c.created_at >= ${at(today)}), 0)::float8 as today,
             coalesce(sum(c.cost_usd) filter (where c.feature in (${back})), 0)::float8 as jobs ${mine}`),
    share(sql`c.provider`),
    share(sql`c.feature`),
    share(GROUP),
    rowsOf<{ id: string; name: string; username: string | null; calls: number; usd: number }>(sql`
      select u.id, u.name, u.username, count(*)::int as calls, coalesce(sum(c.cost_usd), 0)::float8 as usd
      from ai_calls c join users u on u.id = c.user_id where c.payer = 'platform' and c.created_at >= ${at(month)} and c.feature not in (${back})
      group by u.id order by 5 desc limit 10`),
    rowsOf<{ day: string; usd: number; jobs: number }>(sql`
      select to_char((c.created_at at time zone 'Asia/Dhaka')::date, 'YYYY-MM-DD') as day, coalesce(sum(c.cost_usd) filter (where c.feature not in (${back})), 0)::float8 as usd,
             coalesce(sum(c.cost_usd) filter (where c.feature in (${back})), 0)::float8 as jobs
      from ai_calls c where c.payer = 'platform' and c.created_at >= ${at(dhakaDay0(29, now.getTime()))} group by 1 order by 1`),
    rowsOf<{ feature: string; model: string; at: string; input: number; output: number; usd: number }>(sql`
      select c.feature, c.model, c.created_at as at, coalesce(c.input_tokens, 0)::int as input, coalesce(c.output_tokens, 0)::int as output, c.cost_usd::float8 as usd
      ${mine} and c.cost_usd > 0 order by c.cost_usd desc limit 10`),
    // What a call really takes, to set the ceilings by: 30% above what 95 of 100 calls need.
    rowsOf<{ feature: string; n: number; input: number | null; output: number | null; cut: number }>(sql`
      select feature, count(*)::int as n, percentile_cont(0.95) within group (order by input_tokens)::int as input, percentile_cont(0.95) within group (order by output_tokens)::int as output,
             count(*) filter (where cut)::int as cut
      from ai_calls where payer = 'platform' and created_at >= ${at(dhakaDay0(29, now.getTime()))} and (ok or cut) group by 1 order by 2 desc`),
  ]);
  const members = await rowsOf<{ n: number; usd: number }>(sql`select count(distinct c.user_id)::int as n, coalesce(sum(c.cost_usd), 0)::float8 as usd ${mine} and c.user_id is not null and c.feature not in (${back})`);
  return {
    today: sum.today,
    month: sum.month,
    jobs: sum.jobs,
    calls: sum.calls,
    // The owner's big jobs don't repeat by themselves: counted once, not carried on.
    forecast: monthForecast(sum.month - sum.jobs, now) + sum.jobs,
    perMember: members[0].n ? members[0].usd / members[0].n : 0,
    members: members[0].n,
    providers,
    features,
    groups,
    people,
    days: everyDay(days),
    big,
    tokens,
  };
}

/** The days without a call too, so the chart keeps its time scale. */
export function everyDay<T extends { day: string; usd: number; jobs: number }>(rows: T[]): { day: string; usd: number; jobs: number }[] {
  if (!rows.length) return [];
  const by = new Map(rows.map((r) => [r.day, r]));
  const out = [];
  for (let t = Date.parse(rows[0].day); t <= Date.parse(rows.at(-1)!.day); t += 86_400_000) {
    const day = new Date(t).toISOString().slice(0, 10);
    out.push(by.get(day) ?? { day, usd: 0, jobs: 0 });
  }
  return out;
}

/** Calls logged before the cost was kept get it from their tokens. Small: only the models still missing it. */
export async function fillOldCosts(): Promise<number> {
  const models = await rowsOf<{ model: string }>(sql`select distinct model from ai_calls where cost_usd is null and ok and input_tokens is not null limit 20`);
  for (const { model } of models) {
    const r = ratesOf(model);
    await db.execute(sql`update ai_calls set cost_usd = (coalesce(input_tokens, 0) * ${r.inPerM}::float8 + coalesce(output_tokens, 0) * ${r.outPerM}::float8) / 1000000 where model = ${model} and cost_usd is null and ok and input_tokens is not null`);
  }
  return models.length;
}
