import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

import type { Source } from "./usage";

/* /admin/usage → AI: everything from the ai_calls log (plus the older per-feature tables). */

export type AiUsage = {
  since: string;
  providers: {
    provider: string;
    calls: number;
    ok: number;
    failed: number;
    rescued: number;
    avgMs: number | null;
    p95Ms: number | null;
    inputTokens: number;
    outputTokens: number;
    neurons: number;
    lastError: string | null;
    lastErrorAt: string | null;
    restUntil: string | null;
    rateLimited: number;
  }[];
  features: { feature: string; calls: number; ok: number }[];
  days: { date: string; ok: number; failed: number }[];
  /** Failed calls grouped by provider, feature and message (newest first). */
  errors: { at: string; provider: string; feature: string; status: number | null; error: string | null; n: number }[];
  models: { provider: string; model: string; calls: number }[];
  translations: { provider: string; n: number }[];
  graded: { provider: string; n: number }[];
};

export async function aiUsage(days = 30): Promise<Source<AiUsage>> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const q = async <T>(s: ReturnType<typeof sql>) => [...(await db.execute(s))] as T[];
  try {
    const [providers, features, perDay, errors, models, translations, graded] = await Promise.all([
      q<Record<string, unknown>>(sql`
        select provider,
               count(*)::int as calls,
               count(*) filter (where ok)::int as ok,
               count(*) filter (where not ok)::int as failed,
               count(*) filter (where ok and fallback)::int as rescued,
               count(*) filter (where status = 429)::int as rate_limited,
               (avg(latency_ms) filter (where ok))::int as avg_ms,
               (percentile_cont(0.95) within group (order by latency_ms) filter (where ok))::int as p95_ms,
               coalesce(sum(input_tokens), 0)::bigint as input,
               coalesce(sum(output_tokens), 0)::bigint as output,
               coalesce(sum(neurons), 0)::float8 as neurons,
               max(rest_until) as rest_until,
               (array_agg(error order by created_at desc) filter (where not ok))[1] as last_error,
               max(created_at) filter (where not ok) as last_error_at
        from ai_calls where created_at >= ${since}::timestamptz group by 1 order by 2 desc`),
      q<{ feature: string; calls: number; ok: number }>(sql`
        select feature, count(*)::int as calls, count(*) filter (where ok)::int as ok
        from ai_calls where created_at >= ${since}::timestamptz group by 1 order by 2 desc`),
      q<{ date: string; ok: number; failed: number }>(sql`
        select to_char((created_at at time zone 'Asia/Dhaka')::date, 'YYYY-MM-DD') as date,
               count(*) filter (where ok)::int as ok, count(*) filter (where not ok)::int as failed
        from ai_calls where created_at >= ${since}::timestamptz group by 1 order by 1`),
      q<{ at: string; provider: string; feature: string; status: number | null; error: string | null; n: number }>(sql`
        select max(created_at) as at, provider, feature, status, left(error, 160) as error, count(*)::int as n
        from ai_calls where not ok and created_at >= ${since}::timestamptz
        group by provider, feature, status, left(error, 160) order by 1 desc limit 8`),
      q<{ provider: string; model: string; calls: number }>(sql`
        select provider, model, count(*)::int as calls from ai_calls where created_at >= ${since}::timestamptz group by 1, 2 order by 3 desc limit 10`),
      q<{ provider: string; n: number }>(sql`select provider, count(*)::int as n from comment_translations where created_at >= ${since}::timestamptz group by 1 order by 2 desc`),
      q<{ provider: string; n: number }>(sql`select provider, count(*)::int as n from grading_results where created_at >= ${since}::timestamptz group by 1 order by 2 desc`),
    ]);
    const iso = (v: unknown) => (v == null ? null : new Date(v as string).toISOString());
    return {
      ok: true,
      data: {
        since,
        providers: providers.map((p) => ({
          provider: String(p.provider),
          calls: Number(p.calls),
          ok: Number(p.ok),
          failed: Number(p.failed),
          rescued: Number(p.rescued),
          rateLimited: Number(p.rate_limited),
          avgMs: p.avg_ms == null ? null : Number(p.avg_ms),
          p95Ms: p.p95_ms == null ? null : Number(p.p95_ms),
          inputTokens: Number(p.input),
          outputTokens: Number(p.output),
          neurons: Number(p.neurons),
          restUntil: iso(p.rest_until),
          lastError: (p.last_error as string) ?? null,
          lastErrorAt: iso(p.last_error_at),
        })),
        features,
        days: perDay,
        errors: errors.map((e) => ({ ...e, at: iso(e.at)! })),
        models,
        translations,
        graded,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
