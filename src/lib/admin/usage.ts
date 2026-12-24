import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { env } from "@/lib/env";

import { emailPlan } from "@/lib/email";

import { neonPlan, r2Buckets, type NeonMetrics, type PlanId, type R2Bucket } from "./pricing";

/*
 * One page for every service bill: Cloudflare (Workers, R2), Neon, Resend, AI providers.
 * Each source is fetched independently; a missing key or a failing API only greys out its own card.
 * Keys (read-only, set by the owner — never in code):
 *   CF_ANALYTICS_TOKEN   Cloudflare API token with "Account Analytics: Read"
 *   CLOUDFLARE_ACCOUNT_ID (set by CI)
 *   NEON_API_KEY         Neon personal or org API key
 *   NEON_PROJECT_ID      (wrangler vars)
 * Plans are detected, not configured: Neon from the project owner's subscription, Cloudflare from the
 * account's subscriptions (when the token may read billing). Resend has no API for it (RESEND_PLAN).
 * Prices and allowances live in ./pricing.ts.
 */

export type Source<T> = { ok: true; data: T } | { ok: false; missing?: string[]; error?: string };

export async function getJson(url: string, init: RequestInit, ms = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`HTTP ${res.status}${body && typeof body === "object" && "message" in body ? `: ${String((body as { message: unknown }).message)}` : ""}`);
    return body;
  } finally {
    clearTimeout(t);
  }
}

function monthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/* ------------------------------------------------------------------ Cloudflare */

export type CloudflareUsage = {
  plan: { id: PlanId; detected: boolean; note?: string };
  days: { date: string; requests: number; errors: number; subrequests: number; cpuP50: number; cpuP99: number }[];
  requests: number;
  errors: number;
  subrequests: number;
  /** Whole account (every Worker): what the bill counts. null = that metric couldn't be read. */
  account: { requests: number | null; cpuMs: number | null; doRequests: number | null; doActiveSeconds: number | null; doStoredBytes: number | null; queueOps: number | null };
  r2: R2Bucket[];
  r2Ops: { classA: number; classB: number };
};

// R2 "class A" are writes and lists; everything else counted here is class B (reads).
const R2_CLASS_A = new Set(["ListBuckets", "PutBucket", "ListObjects", "PutObject", "CopyObject", "CompleteMultipartUpload", "CreateMultipartUpload", "UploadPart", "UploadPartCopy", "PutBucketEncryption", "ListMultipartUploads", "PutBucketCors", "PutBucketLifecycleConfiguration", "ListParts"]);

async function cfGraphql(token: string, query: string, variables: Record<string, unknown>) {
  const body = (await getJson("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  })) as { data?: { viewer?: { accounts?: Record<string, unknown[]>[] } }; errors?: { message: string }[] };
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join("; "));
  return body.data?.viewer?.accounts?.[0] ?? {};
}

/**
 * Workers plan from the account's subscriptions (needs "Billing: Read" on the token). Without that
 * permission the plan comes from CF_WORKERS_PLAN ("paid" by default) and is marked as not detected.
 */
async function cloudflarePlan(token: string, account: string): Promise<CloudflareUsage["plan"]> {
  try {
    const body = (await getJson(`https://api.cloudflare.com/client/v4/accounts/${account}/subscriptions`, { headers: { authorization: `Bearer ${token}` } })) as {
      result?: { rate_plan?: { id?: string; public_name?: string }; product?: { name?: string } }[];
    };
    const subs = body.result ?? [];
    const workers = subs.find((x) => /worker/i.test(`${x.rate_plan?.id} ${x.rate_plan?.public_name} ${x.product?.name}`));
    return { id: workers ? "paid" : "free", detected: true };
  } catch {
    const v = (env("CF_WORKERS_PLAN") ?? "paid").toLowerCase();
    return { id: v === "free" ? "free" : "paid", detected: false, note: "Add “Account › Billing: Read” to CF_ANALYTICS_TOKEN to detect the plan automatically." };
  }
}

export async function cloudflareUsage(): Promise<Source<CloudflareUsage>> {
  const token = env("CF_ANALYTICS_TOKEN");
  const account = env("CLOUDFLARE_ACCOUNT_ID");
  const missing = [!token && "CF_ANALYTICS_TOKEN", !account && "CLOUDFLARE_ACCOUNT_ID"].filter(Boolean) as string[];
  if (missing.length) return { ok: false, missing };
  const start = monthStart();
  const end = new Date();
  const vars = { a: account, s: start.toISOString(), e: end.toISOString(), n: new Date(end.getTime() - 6 * 3_600_000).toISOString(), sd: start.toISOString().slice(0, 10), ed: end.toISOString().slice(0, 10) };
  const main = `query($a: string!, $s: Time!, $e: Time!, $n: Time!, $sd: Date!, $ed: Date!) {
    viewer { accounts(filter: { accountTag: $a }) {
      workers: workersInvocationsAdaptive(limit: 100, filter: { scriptName: "nirdeshona", datetime_geq: $s, datetime_leq: $e }) {
        sum { requests errors subrequests }
        quantiles { cpuTimeP50 cpuTimeP99 }
        dimensions { date }
      }
      storage: r2StorageAdaptiveGroups(limit: 1000, filter: { date_geq: $sd, date_leq: $ed }) {
        max { payloadSize metadataSize objectCount }
        dimensions { bucketName date }
      }
      storageNow: r2StorageAdaptiveGroups(limit: 200, filter: { datetime_geq: $n }, orderBy: [datetime_DESC]) {
        max { payloadSize metadataSize objectCount }
        dimensions { bucketName datetime }
      }
      ops: r2OperationsAdaptiveGroups(limit: 100, filter: { datetime_geq: $s, datetime_leq: $e }) {
        sum { requests }
        dimensions { actionType }
      }
    } }
  }`;
  // Billing extras, each on its own so one unknown field never hides the rest.
  const one = async (q: string, pick: (acc: Record<string, unknown[]>) => number) => {
    try {
      // GraphQL rejects declared-but-unused variables: declare only the ones this query uses.
      const types = { s: "Time", e: "Time", sd: "Date", ed: "Date" } as const;
      const used = (Object.keys(types) as (keyof typeof types)[]).filter((k) => new RegExp(`\\$${k}\\b`).test(q));
      const decl = ["$a: string!", ...used.map((k) => `$${k}: ${types[k]}!`)].join(", ");
      const v = Object.fromEntries([["a", vars.a], ...used.map((k) => [k, vars[k]])]);
      return pick(await cfGraphql(token!, `query(${decl}) { viewer { accounts(filter: { accountTag: $a }) { ${q} } } }`, v));
    } catch {
      return null;
    }
  };
  const sumOf = (rows: unknown[] | undefined, f: (r: Record<string, Record<string, number>>) => number) => (rows ?? []).reduce<number>((t, r) => t + (f(r as Record<string, Record<string, number>>) || 0), 0);
  try {
    const [acc, plan, accRequests, cpuUs, doRequests, doActiveUs, doStored, queueOps] = await Promise.all([
      cfGraphql(token!, main, vars),
      cloudflarePlan(token!, account!),
      one(`x: workersInvocationsAdaptive(limit: 10000, filter: { datetime_geq: $s, datetime_leq: $e }) { sum { requests } }`, (a) => sumOf(a.x, (r) => r.sum.requests)),
      one(`x: workersInvocationsAdaptive(limit: 10000, filter: { datetime_geq: $s, datetime_leq: $e }) { sum { cpuTimeUs } }`, (a) => sumOf(a.x, (r) => r.sum.cpuTimeUs)),
      one(`x: durableObjectsInvocationsAdaptiveGroups(limit: 10000, filter: { datetime_geq: $s, datetime_leq: $e }) { sum { requests } }`, (a) => sumOf(a.x, (r) => r.sum.requests)),
      one(`x: durableObjectsPeriodicGroups(limit: 10000, filter: { datetime_geq: $s, datetime_leq: $e }) { sum { activeTime } }`, (a) => sumOf(a.x, (r) => r.sum.activeTime)),
      one(`x: durableObjectsStorageGroups(limit: 1, filter: { date_geq: $sd, date_leq: $ed }, orderBy: [date_DESC]) { max { storedBytes } }`, (a) => sumOf(a.x, (r) => r.max.storedBytes)),
      one(`x: queueMessageOperationsAdaptiveGroups(limit: 10000, filter: { datetime_geq: $s, datetime_leq: $e }) { sum { billableOperations } }`, (a) => sumOf(a.x, (r) => r.sum.billableOperations)),
    ]);
    type W = { sum: { requests: number; errors: number; subrequests: number }; quantiles: { cpuTimeP50: number; cpuTimeP99: number }; dimensions: { date: string } };
    const days = ((acc.workers ?? []) as W[])
      .map((w) => ({ date: w.dimensions.date, requests: w.sum.requests, errors: w.sum.errors, subrequests: w.sum.subrequests, cpuP50: w.quantiles.cpuTimeP50 / 1000, cpuP99: w.quantiles.cpuTimeP99 / 1000 }))
      .sort((a, b) => a.date.localeCompare(b.date));
    type S = { max: { payloadSize: number; metadataSize: number; objectCount: number }; dimensions: { bucketName: string } };
    const r2 = r2Buckets((acc.storage ?? []) as (S & { dimensions: { date: string } })[], (acc.storageNow ?? []) as S[], end);
    type O = { sum: { requests: number }; dimensions: { actionType: string } };
    const ops = (acc.ops ?? []) as O[];
    const requests = days.reduce((s, d) => s + d.requests, 0);
    return {
      ok: true,
      data: {
        plan,
        days,
        requests,
        errors: days.reduce((s, d) => s + d.errors, 0),
        subrequests: days.reduce((s, d) => s + d.subrequests, 0),
        account: {
          requests: accRequests,
          cpuMs: cpuUs == null ? null : cpuUs / 1000,
          doRequests,
          doActiveSeconds: doActiveUs == null ? null : doActiveUs / 1e6,
          doStoredBytes: doStored,
          queueOps,
        },
        r2,
        r2Ops: {
          classA: ops.filter((o) => R2_CLASS_A.has(o.dimensions.actionType)).reduce((s, o) => s + o.sum.requests, 0),
          classB: ops.filter((o) => !R2_CLASS_A.has(o.dimensions.actionType)).reduce((s, o) => s + o.sum.requests, 0),
        },
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Traffic in the last `minutes` (default 15), per minute: this site's Worker requests and Durable
 * Object requests (live-exam saves). For the database autopilot. Analytics lag a minute or two.
 */
export async function cloudflareRecent(minutes = 15): Promise<{ rpm: number | null; doRpm: number | null }> {
  const token = env("CF_ANALYTICS_TOKEN");
  const account = env("CLOUDFLARE_ACCOUNT_ID");
  if (!token || !account) return { rpm: null, doRpm: null };
  const end = new Date();
  const start = new Date(end.getTime() - minutes * 60_000);
  // Only the production Worker: the load test's staging Worker (nirdeshona-staging) shares the account,
  // and counting its exam saves once sized the real database up for an exam nobody was taking (24 Dec).
  const q = `query($a: string!, $s: Time!, $e: Time!) { viewer { accounts(filter: { accountTag: $a }) {
    w: workersInvocationsAdaptive(limit: 100, filter: { scriptName: "nirdeshona", datetime_geq: $s, datetime_leq: $e }) { sum { requests } }
    d: durableObjectsInvocationsAdaptiveGroups(limit: 100, filter: { scriptName: "nirdeshona", datetime_geq: $s, datetime_leq: $e }) { sum { requests } }
  } } }`;
  try {
    const acc = (await cfGraphql(token, q, { a: account, s: start.toISOString(), e: end.toISOString() })) as Record<string, { sum: { requests: number } }[]>;
    const sum = (rows?: { sum: { requests: number } }[]) => (rows ?? []).reduce((t, r) => t + (r.sum?.requests ?? 0), 0);
    return { rpm: sum(acc.w) / minutes, doRpm: acc.d ? sum(acc.d) / minutes : null };
  } catch (err) {
    console.warn("[usage] cloudflare recent:", err instanceof Error ? err.message : err);
    return { rpm: null, doRpm: null };
  }
}

/* ------------------------------------------------------------------ Neon */

export type NeonUsage = {
  plan: { id: PlanId; raw: string };
  /** Current billing / quota period (a plan change starts a new one). */
  period: { start: string; end: string };
  cuHours: number;
  activeHours: number;
  transferBytes: number;
  storageBytes: number;
  /** Paid plans: billed metrics for this period, per day, and the last 24 hours' compute pace. */
  billed: (NeonMetrics & { days: { date: string; cuHours: number }[]; hours: { at: string; cuHours: number }[]; cuHoursLast24h: number; hoursCovered: number; prodHours: { at: string; cuHours: number }[] | null }) | null;
  /** Why the billed metrics couldn't be read (the bill is then estimated from the project counters). */
  billedError: string | null;
  defaults: { minCu: number; maxCu: number };
  computes: { id: string; branch: string; state: string; minCu: number; maxCu: number; suspendSeconds: number; lastActive: string | null }[];
};

const METRICS = ["compute_unit_seconds", "root_branch_bytes_month", "child_branch_bytes_month", "instant_restore_bytes_month", "public_network_transfer_bytes"];
type Consumption = { projects?: { periods?: { period_start: string; consumption: { timeframe_start: string; metrics: { metric_name: string; value: number }[] }[] }[] }[] };

async function neonBilled(key: string, org: string, project: string, periodStart: string, prodBranch?: string): Promise<NeonUsage["billed"]> {
  const init = { headers: { authorization: `Bearer ${key}`, accept: "application/json" } };
  const q = (from: Date, to: Date, granularity: "daily" | "hourly") =>
    getJson(
      `https://console.neon.tech/api/v2/consumption_history/v2/projects?${new URLSearchParams({ org_id: org, project_ids: project, granularity, metrics: METRICS.join(","), from: from.toISOString().replace(/\.\d+Z$/, "Z"), to: to.toISOString().replace(/\.\d+Z$/, "Z") })}`,
      init,
    ) as Promise<Consumption>;
  const now = new Date();
  const dayStart = new Date(Date.UTC(new Date(periodStart).getUTCFullYear(), new Date(periodStart).getUTCMonth(), new Date(periodStart).getUTCDate()));
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const hourEnd = new Date(Math.ceil(now.getTime() / 3_600_000) * 3_600_000);
  const iso = (x: Date) => x.toISOString().replace(/\.\d+Z$/, "Z");
  // The production branch alone (the bill counts every branch, but a load-test branch must not
  // look like production being busy to the autopilot). Null when the branch endpoint can't answer.
  const prodHourly = prodBranch
    ? (getJson(
        `https://console.neon.tech/api/v2/consumption_history/v2/branches?${new URLSearchParams({ org_id: org, project_ids: project, branch_ids: prodBranch, granularity: "hourly", metrics: "compute_unit_seconds", from: iso(new Date(hourEnd.getTime() - 24 * 3_600_000)), to: iso(hourEnd) })}`,
        init,
      ).catch(() => null) as Promise<{ branches?: { branch_id: string; periods?: { consumption: { timeframe_start: string; metrics: { metric_name: string; value: number }[] }[] }[] }[] } | null>)
    : Promise.resolve(null);
  const [daily, hourly, prodRaw] = await Promise.all([q(dayStart, tomorrow, "daily"), q(new Date(hourEnd.getTime() - 24 * 3_600_000), hourEnd, "hourly"), prodHourly]);
  // Only the current period counts (an earlier free period on the same days is not billed).
  const frames = (c: Consumption) => (c.projects?.[0]?.periods ?? []).filter((p) => p.period_start === periodStart).flatMap((p) => p.consumption);
  const val = (f: { metrics: { metric_name: string; value: number }[] }, name: string) => f.metrics.find((m) => m.metric_name === name)?.value ?? 0;
  const d = frames(daily);
  const sum = (name: string) => d.reduce((s, f) => s + val(f, name), 0);
  const h = frames(hourly);
  return {
    cuSeconds: sum("compute_unit_seconds"),
    rootByteMonths: sum("root_branch_bytes_month"),
    childByteMonths: sum("child_branch_bytes_month"),
    restoreByteMonths: sum("instant_restore_bytes_month"),
    transferBytes: sum("public_network_transfer_bytes"),
    days: d.map((f) => ({ date: f.timeframe_start.slice(0, 10), cuHours: val(f, "compute_unit_seconds") / 3600 })),
    hours: h.map((f) => ({ at: f.timeframe_start, cuHours: val(f, "compute_unit_seconds") / 3600 })).sort((a, b) => a.at.localeCompare(b.at)),
    cuHoursLast24h: h.reduce((s, f) => s + val(f, "compute_unit_seconds"), 0) / 3600,
    prodHours: prodRaw?.branches
      ? prodRaw.branches
          .filter((x) => x.branch_id === prodBranch)
          .flatMap((x) => (x.periods ?? []).flatMap((p) => p.consumption))
          .map((f) => ({ at: f.timeframe_start, cuHours: val(f, "compute_unit_seconds") / 3600 }))
          .sort((a, b) => a.at.localeCompare(b.at))
      : null,
    hoursCovered: Math.min(24, Math.max(1, (now.getTime() - new Date(periodStart).getTime()) / 3_600_000)),
  };
}

export async function neonUsage(opts: { billed?: boolean } = {}): Promise<Source<NeonUsage>> {
  const key = env("NEON_API_KEY");
  const project = env("NEON_PROJECT_ID");
  const missing = [!key && "NEON_API_KEY", !project && "NEON_PROJECT_ID"].filter(Boolean) as string[];
  if (missing.length) return { ok: false, missing };
  const base = `https://console.neon.tech/api/v2/projects/${project}`;
  const init = { headers: { authorization: `Bearer ${key}`, accept: "application/json" } };
  try {
    const [p, e, b] = (await Promise.all([getJson(base, init), getJson(`${base}/endpoints`, init), getJson(`${base}/branches`, init)])) as [
      { project: Record<string, unknown> & { owner?: { subscription_type?: string }; default_endpoint_settings?: Record<string, number> } },
      { endpoints: Record<string, unknown>[] },
      { branches: { name: string; logical_size?: number; id: string }[] },
    ];
    const pr = p.project;
    const raw = pr.owner?.subscription_type ?? "";
    const plan = neonPlan(raw);
    const now = new Date();
    const period = {
      start: (pr.consumption_period_start as string) ?? monthStart().toISOString(),
      end: (pr.consumption_period_end as string) ?? (pr.quota_reset_at as string) ?? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString(),
    };
    // Billed metrics exist on paid plans only; the free plan answers 403.
    let billedError: string | null = null;
    const billed =
      plan !== "free" && pr.org_id && opts.billed !== false
        ? await neonBilled(key!, String(pr.org_id), project!, period.start, (b.branches.find((x) => (x as { default?: boolean }).default) ?? b.branches.find((x) => x.name === "production"))?.id).catch((err) => {
            billedError = err instanceof Error ? err.message : String(err);
            console.warn("[usage] neon consumption:", billedError);
            return null;
          })
        : null;
    const settings = pr.default_endpoint_settings ?? {};
    return {
      ok: true,
      data: {
        plan: { id: plan, raw },
        period,
        cuHours: billed ? billed.cuSeconds / 3600 : Number(pr.compute_time_seconds ?? 0) / 3600,
        activeHours: Number(pr.active_time ?? pr.active_time_seconds ?? 0) / 3600,
        transferBytes: billed ? billed.transferBytes : Number(pr.data_transfer_bytes ?? 0),
        storageBytes: b.branches.reduce((s, x) => s + Number(x.logical_size ?? 0), 0),
        billed,
        billedError,
        defaults: { minCu: Number(settings.autoscaling_limit_min_cu ?? 0.25), maxCu: Number(settings.autoscaling_limit_max_cu ?? 0) },
        computes: e.endpoints.map((x) => ({
          id: String(x.id),
          branch: b.branches.find((br) => br.id === x.branch_id)?.name ?? String(x.branch_id),
          state: String(x.current_state),
          minCu: Number(x.autoscaling_limit_min_cu),
          maxCu: Number(x.autoscaling_limit_max_cu),
          suspendSeconds: Number(x.suspend_timeout_seconds ?? 0),
          lastActive: (x.last_active as string) ?? null,
        })),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/* ------------------------------------------------------------------ Resend */

/** Resend has no plan API: the plan is a setting (RESEND_PLAN = free | pro | scale, default free). */
export function resendPlan(): { id: "free" | "pro" | "scale"; detected: false } {
  return { id: emailPlan(), detected: false };
}

/* ------------------------------------------------------------------ our own database */

export type AppUsage = {
  email: { today: number; month: number; failedMonth: number; skippedMonth: number; last24h: number; byTemplate: { template: string; n: number }[] };
  ai: { provider: string; calls: number; inputTokens: number; outputTokens: number }[];
  translations: { provider: string; n: number }[];
  dbBytes: number;
  media: { files: number; bytes: number };
  users: { total: number; month: number; activeWeek: number };
  biggestTables: { name: string; bytes: number }[];
};

export async function appUsage(): Promise<Source<AppUsage>> {
  const m = monthStart().toISOString();
  const today = new Date(Date.now() + 6 * 3_600_000).toISOString().slice(0, 10);
  try {
    const q = async <T>(s: ReturnType<typeof sql>) => [...(await db.execute(s))] as T[];
    const [email, templates, ai, tr, size, med, us, tables] = await Promise.all([
      q<{ today: number; month: number; failed: number; skipped: number; day24: number }>(sql`
        select count(*) filter (where (created_at at time zone 'Asia/Dhaka')::date = ${today}::date and sent_at is not null)::int as today,
               count(*) filter (where sent_at is not null)::int as month,
               count(*) filter (where status in ('failed', 'bounced', 'complained'))::int as failed,
               count(*) filter (where status = 'skipped')::int as skipped,
               count(*) filter (where sent_at > now() - interval '24 hours')::int as day24
        from email_log where created_at >= ${m}::timestamptz`),
      q<{ template: string; n: number }>(sql`select template, count(*)::int as n from email_log where created_at >= ${m}::timestamptz group by 1 order by 2 desc limit 8`),
      q<{ provider: string; calls: number; input: number; output: number }>(sql`
        select provider, count(*)::int as calls, coalesce(sum(input_tokens), 0)::int as input, coalesce(sum(output_tokens), 0)::int as output
        from grading_results where created_at >= ${m}::timestamptz and provider <> 'rule' group by 1 order by 2 desc`),
      q<{ provider: string; n: number }>(sql`select provider, count(*)::int as n from comment_translations where created_at >= ${m}::timestamptz group by 1 order by 2 desc`),
      q<{ bytes: number }>(sql`select pg_database_size(current_database())::bigint as bytes`),
      q<{ files: number; bytes: number }>(sql`select count(*)::int as files, coalesce(sum(size), 0)::bigint as bytes from media`),
      q<{ total: number; month: number; week: number }>(sql`
        select count(*)::int as total,
               count(*) filter (where created_at >= ${m}::timestamptz)::int as month,
               (select count(distinct user_id)::int from sessions where updated_at > now() - interval '7 days') as week
        from users`),
      q<{ name: string; bytes: number }>(sql`
        select relname as name, pg_total_relation_size(c.oid)::bigint as bytes
        from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' order by 2 desc limit 6`),
    ]);
    return {
      ok: true,
      data: {
        email: { today: email[0]?.today ?? 0, month: email[0]?.month ?? 0, failedMonth: email[0]?.failed ?? 0, skippedMonth: email[0]?.skipped ?? 0, last24h: email[0]?.day24 ?? 0, byTemplate: templates },
        ai: ai.map((a) => ({ provider: a.provider, calls: a.calls, inputTokens: Number(a.input), outputTokens: Number(a.output) })),
        translations: tr,
        dbBytes: Number(size[0]?.bytes ?? 0),
        media: { files: med[0]?.files ?? 0, bytes: Number(med[0]?.bytes ?? 0) },
        users: { total: us[0]?.total ?? 0, month: us[0]?.month ?? 0, activeWeek: us[0]?.week ?? 0 },
        biggestTables: tables.map((t) => ({ name: t.name, bytes: Number(t.bytes) })),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/* ------------------------------------------------------------------ owner controls (Neon) */

/** Compute sizes offered on /admin/usage. */
export const CU_STEPS = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12, 16] as const;
/** Scale-to-zero delays offered (seconds; 0 = Neon's default of 5 minutes). */
export const SUSPEND_STEPS = [0, 900, 3600] as const;
/** Sleep delay: 0 = Neon's default (5 min), else 1 minute to 7 days (Neon's range). */
export const isValidSuspend = (v: number) => Number.isInteger(v) && (v === 0 || (v >= 60 && v <= 604_800));

/**
 * Change a compute's autoscaling range and sleep delay. Only computes of this site's Neon project
 * can be changed. Neon validates the range itself; its message is passed back.
 */
/*
 * Hyperdrive's pool (connections to the database). Neon allows connections by the compute's minimum
 * size, so the autopilot sets the pool with the size (decide.ts → poolFor). Needs CF_HYPERDRIVE_TOKEN
 * (Account → Hyperdrive → Edit); without it nothing changes and the autopilot says so.
 */
const HYPERDRIVE_NAME = () => env("HYPERDRIVE_NAME") ?? "nirdeshona-db";

async function hyperdriveConfig(): Promise<{ base: string; headers: Record<string, string>; id: string; limit: number | null } | { error: string }> {
  const token = env("CF_HYPERDRIVE_TOKEN");
  const account = env("CLOUDFLARE_ACCOUNT_ID");
  if (!token || !account) return { error: "CF_HYPERDRIVE_TOKEN / CLOUDFLARE_ACCOUNT_ID not set" };
  const base = `https://api.cloudflare.com/client/v4/accounts/${account}/hyperdrive/configs`;
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  try {
    const list = (await getJson(base, { headers })) as { result: { id: string; name: string; origin_connection_limit?: number }[] };
    const c = list.result.find((x) => x.name === HYPERDRIVE_NAME());
    if (!c) return { error: `Hyperdrive config ${HYPERDRIVE_NAME()} not found` };
    return { base, headers, id: c.id, limit: c.origin_connection_limit ?? null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/** The pool size now (null: not readable, e.g. no token). */
export async function hyperdrivePool(): Promise<number | null> {
  const c = await hyperdriveConfig();
  return "error" in c ? null : (c.limit ?? 60);
}

/** Set the pool size; a no-op when it already matches. */
export async function setHyperdrivePool(limit: number): Promise<{ ok: true; from: number | null; changed: boolean } | { error: string }> {
  const c = await hyperdriveConfig();
  if ("error" in c) return c;
  if (c.limit === limit) return { ok: true, from: c.limit, changed: false };
  try {
    await getJson(`${c.base}/${c.id}`, { method: "PATCH", headers: c.headers, body: JSON.stringify({ origin_connection_limit: limit }) });
    return { ok: true, from: c.limit, changed: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

export async function updateNeonCompute(endpointId: string, s: { minCu: number; maxCu: number; suspendSeconds: number }): Promise<{ ok: true } | { error: string }> {
  const key = env("NEON_API_KEY");
  const project = env("NEON_PROJECT_ID");
  if (!key || !project) return { error: "NEON_API_KEY / NEON_PROJECT_ID not set" };
  const base = `https://console.neon.tech/api/v2/projects/${project}`;
  const headers = { authorization: `Bearer ${key}`, accept: "application/json", "content-type": "application/json" };
  try {
    const list = (await getJson(`${base}/endpoints`, { headers })) as { endpoints: { id: string }[] };
    if (!list.endpoints.some((e) => e.id === endpointId)) return { error: "That compute isn't part of this project." };
    await getJson(`${base}/endpoints/${endpointId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ endpoint: { autoscaling_limit_min_cu: s.minCu, autoscaling_limit_max_cu: s.maxCu, suspend_timeout_seconds: s.suspendSeconds } }),
    });
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Wake a suspended compute (Neon API; no Postgres query from here). Used by the autopilot before and during
 * a scheduled live exam, so the first students and the result burst don't wait for a cold start.
 */
export async function startNeonCompute(endpointId: string): Promise<{ ok: true } | { error: string }> {
  const key = env("NEON_API_KEY");
  const project = env("NEON_PROJECT_ID");
  if (!key || !project) return { error: "NEON_API_KEY / NEON_PROJECT_ID not set" };
  try {
    await getJson(`https://console.neon.tech/api/v2/projects/${project}/endpoints/${endpointId}/start`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, accept: "application/json" },
    });
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/* ------------------------------------------------------------------ request analytics (Analytics Engine) */

export type Traffic = {
  kinds: { kind: string; n: number; hits: number; avgMs: number; p95Ms: number; errors: number }[];
  pages: { path: string; n: number; hitRate: number; avgMs: number }[];
  slowApi: { path: string; n: number; p95Ms: number; errors: number }[];
  countries: { country: string; n: number }[];
  hours: { at: string; n: number; errors: number }[];
  signedIn: number;
  total: number;
};

/** One Analytics Engine SQL query (read-only token CF_ANALYTICS_TOKEN), 8 s timeout. */
function aeSql(token: string, account: string) {
  return async <T>(q: string) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        body: q,
        signal: ctrl.signal,
        cache: "no-store",
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 160)}`);
      return (JSON.parse(text) as { data: T[] }).data;
    } finally {
      clearTimeout(t);
    }
  };
}

/** Last 24 hours from the nirdeshona_events dataset (cf-worker-entry.mjs → record). */
export async function trafficInsights(): Promise<Source<Traffic>> {
  const token = env("CF_ANALYTICS_TOKEN");
  const account = env("CLOUDFLARE_ACCOUNT_ID");
  const missing = [!token && "CF_ANALYTICS_TOKEN", !account && "CLOUDFLARE_ACCOUNT_ID"].filter(Boolean) as string[];
  if (missing.length) return { ok: false, missing };
  const run = aeSql(token!, account!);
  // Real-user speed points (blob2 = 'vital') are a separate kind: see webVitals().
  const W = "FROM nirdeshona_events WHERE timestamp > NOW() - INTERVAL '1' DAY AND blob2 != 'vital'";
  const num = (v: unknown) => Number(v) || 0;
  try {
    type R = Record<string, string | number>;
    const [kinds, pages, slow, countries, hours, who] = await Promise.all([
      run<R>(`SELECT blob2 AS kind, SUM(_sample_interval) AS n, sumIf(_sample_interval, blob3 IN ('HIT', 'STALE')) AS hits,
        SUM(_sample_interval * double2) / SUM(_sample_interval) AS avg_ms, quantileExactWeighted(0.95)(double2, _sample_interval) AS p95,
        sumIf(_sample_interval, double1 >= 500) AS errors ${W} GROUP BY kind ORDER BY n DESC`),
      run<R>(`SELECT blob1 AS path, SUM(_sample_interval) AS n, sumIf(_sample_interval, blob3 IN ('HIT', 'STALE')) AS hits,
        SUM(_sample_interval * double2) / SUM(_sample_interval) AS avg_ms ${W} AND blob2 = 'page' GROUP BY path ORDER BY n DESC LIMIT 10`),
      run<R>(`SELECT blob1 AS path, SUM(_sample_interval) AS n, quantileExactWeighted(0.95)(double2, _sample_interval) AS p95,
        sumIf(_sample_interval, double1 >= 500) AS errors ${W} AND blob2 = 'api' GROUP BY path HAVING n >= 5 ORDER BY p95 DESC LIMIT 8`),
      run<R>(`SELECT blob4 AS country, SUM(_sample_interval) AS n ${W} GROUP BY country ORDER BY n DESC LIMIT 6`),
      run<R>(`SELECT toStartOfHour(timestamp) AS h, SUM(_sample_interval) AS n, sumIf(_sample_interval, double1 >= 500) AS errors ${W} GROUP BY h ORDER BY h`),
      run<R>(`SELECT blob6 AS who, SUM(_sample_interval) AS n ${W} AND blob2 = 'page' GROUP BY who`),
    ]);
    const pageTotal = who.reduce((s, r) => s + num(r.n), 0);
    return {
      ok: true,
      data: {
        kinds: kinds.map((r) => ({ kind: String(r.kind), n: num(r.n), hits: num(r.hits), avgMs: num(r.avg_ms), p95Ms: num(r.p95), errors: num(r.errors) })),
        pages: pages.map((r) => ({ path: String(r.path), n: num(r.n), hitRate: num(r.n) ? num(r.hits) / num(r.n) : 0, avgMs: num(r.avg_ms) })),
        slowApi: slow.map((r) => ({ path: String(r.path), n: num(r.n), p95Ms: num(r.p95), errors: num(r.errors) })),
        countries: countries.map((r) => ({ country: String(r.country), n: num(r.n) })),
        hours: hours.map((r) => ({ at: String(r.h), n: num(r.n), errors: num(r.errors) })),
        signedIn: pageTotal ? num(who.find((r) => r.who === "in")?.n) / pageTotal : 0,
        total: kinds.reduce((s, r) => s + num(r.n), 0),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export type VitalName = "LCP" | "INP" | "CLS" | "FCP" | "TTFB";
export type WebVitals = {
  /** p75 per metric and device, with the share rated good / poor and the sample count. */
  metrics: { name: VitalName; device: string; p75: number; good: number; poor: number; n: number }[];
  /** Slowest pages on phones by LCP p75 (at least 5 visits). */
  pages: { path: string; p75: number; n: number }[];
  /** LCP p75 on phones by connection type. */
  connections: { conn: string; p75: number; n: number }[];
};

/** Real-user Core Web Vitals, last 7 days (cf-worker-entry.mjs → vitals). */
export async function webVitals(): Promise<Source<WebVitals>> {
  const token = env("CF_ANALYTICS_TOKEN");
  const account = env("CLOUDFLARE_ACCOUNT_ID");
  const missing = [!token && "CF_ANALYTICS_TOKEN", !account && "CLOUDFLARE_ACCOUNT_ID"].filter(Boolean) as string[];
  if (missing.length) return { ok: false, missing };
  const run = aeSql(token!, account!);
  const W = "FROM nirdeshona_events WHERE timestamp > NOW() - INTERVAL '7' DAY AND blob2 = 'vital'";
  const num = (v: unknown) => Number(v) || 0;
  try {
    type R = Record<string, string | number>;
    const [metrics, pages, conns] = await Promise.all([
      run<R>(`SELECT blob3 AS name, blob6 AS device, quantileExactWeighted(0.75)(double2, _sample_interval) AS p75,
        SUM(_sample_interval) AS n, sumIf(_sample_interval, blob4 = 'good') AS good, sumIf(_sample_interval, blob4 = 'poor') AS poor
        ${W} GROUP BY name, device ORDER BY name, device`),
      run<R>(`SELECT blob1 AS path, quantileExactWeighted(0.75)(double2, _sample_interval) AS p75, SUM(_sample_interval) AS n
        ${W} AND blob3 = 'LCP' AND blob6 = 'phone' GROUP BY path HAVING n >= 5 ORDER BY p75 DESC LIMIT 8`),
      run<R>(`SELECT blob5 AS conn, quantileExactWeighted(0.75)(double2, _sample_interval) AS p75, SUM(_sample_interval) AS n
        ${W} AND blob3 = 'LCP' AND blob6 = 'phone' GROUP BY conn ORDER BY n DESC`),
    ]);
    return {
      ok: true,
      data: {
        metrics: metrics.map((r) => {
          const n = num(r.n);
          return { name: String(r.name) as VitalName, device: String(r.device), p75: num(r.p75), n, good: n ? num(r.good) / n : 0, poor: n ? num(r.poor) / n : 0 };
        }),
        pages: pages.map((r) => ({ path: String(r.path), p75: num(r.p75), n: num(r.n) })),
        connections: conns.map((r) => ({ conn: String(r.conn), p75: num(r.p75), n: num(r.n) })),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
