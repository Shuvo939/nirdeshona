import "server-only";

import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { aiTasks, users } from "@/lib/db/schema";
import { dhakaDayStart } from "@/lib/exam/draw";
import { estimateCost, neuronCost } from "@/lib/ai/prices";
import { chainWith, cleanStep, TASK_IDS, type Step, type TaskId } from "@/lib/ai/tasks";

/* Admin → AI tasks: the order of models per job, today's use and the last failure. */

export type TaskRow = {
  id: TaskId;
  chain: Step[];
  /** The owner chose something else than the code. */
  chosen: Step | null;
  /** What "go back" returns to; undefined = nothing to go back to. */
  back?: Step | null;
  by: string | null;
  at: Date | null;
  today: { calls: number; failed: number; neurons: number; usd: number };
  failure: { at: Date; model: string; error: string; status: number | null } | null;
  /** A model in its order was switched off by its maker in the last week. */
  retired: string | null;
};

const iso = (d: Date) => d.toISOString();
const rowsOf = async <T>(q: ReturnType<typeof sql>) => [...(await db.execute(q))] as T[];

export async function taskOverview(): Promise<TaskRow[]> {
  const week = new Date(Date.now() - 7 * 86_400_000);
  const [saved, today, last, off] = await Promise.all([
    db.select({ t: aiTasks, by: users.name }).from(aiTasks).leftJoin(users, eq(users.id, aiTasks.by)),
    rowsOf<{ feature: string; model: string; calls: number; failed: number; input: number; output: number; neurons: number }>(sql`
      select feature, model, count(*)::int as calls, count(*) filter (where not ok)::int as failed, coalesce(sum(input_tokens), 0)::int as input,
             coalesce(sum(output_tokens), 0)::int as output, coalesce(sum(neurons), 0)::float8 as neurons
      from ai_calls where payer = 'platform' and created_at >= ${iso(dhakaDayStart())}::timestamptz group by 1, 2`),
    rowsOf<{ feature: string; model: string; error: string | null; status: number | null; at: string }>(sql`
      select distinct on (feature) feature, model, error, status, created_at as at
      from ai_calls where payer = 'platform' and not ok and created_at >= ${iso(week)}::timestamptz order by feature, created_at desc`),
    rowsOf<{ model: string }>(sql`select distinct model from ai_calls where status = 410 and created_at >= ${iso(week)}::timestamptz`),
  ]);
  const gone = new Set(off.map((r) => r.model));
  return TASK_IDS.map((id) => {
    const s = saved.find((r) => r.t.task === id);
    const chosen = s?.t.provider ? cleanStep(id, s.t.provider, s.t.model ?? "") : null;
    const chain = chainWith(id, chosen);
    const f = last.find((r) => r.feature === id);
    return {
      id,
      chain,
      chosen,
      back: s && (s.t.prevProvider || s.t.provider) ? (s.t.prevProvider ? cleanStep(id, s.t.prevProvider, s.t.prevModel ?? "") : null) : undefined,
      by: s?.by ?? null,
      at: s?.t.updatedAt ?? null,
      today: today.filter((r) => r.feature === id).reduce((a, r) => ({ calls: a.calls + r.calls, failed: a.failed + r.failed, neurons: a.neurons + r.neurons, usd: a.usd + (r.neurons ? neuronCost(r.neurons) : estimateCost(r.model, r.input, r.output)) }), { calls: 0, failed: 0, neurons: 0, usd: 0 }),
      failure: f ? { at: new Date(f.at), model: f.model, error: f.error ?? "", status: f.status } : null,
      retired: chain.find((c) => c.model && gone.has(c.model))?.model ?? null,
    };
  });
}
