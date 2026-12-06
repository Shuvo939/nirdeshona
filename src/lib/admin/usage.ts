import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { env } from "@/lib/env";

/*
 * One page for every service bill: Cloudflare (Workers, R2), Neon, Resend, AI providers.
 * Each source is fetched independently; a missing key or a failing API only greys out its own card.
 * Keys (read-only, set by the owner — never in code):
 *   CF_ANALYTICS_TOKEN   Cloudflare API token with "Account Analytics: Read"
 *   CLOUDFLARE_ACCOUNT_ID (set by CI)
 *   NEON_API_KEY         Neon personal or org API key
 *   NEON_PROJECT_ID      (wrangler vars)
 */

export type Source<T> = { ok: true; data: T } | { ok: false; missing?: string[]; error?: string };

/** Free / included allowances shown next to the numbers (Dec 2026 plans). */
export const LIMITS = {
  workersRequests: 10_000_000, // Workers Paid, per month
  workersCpuMs: 30_000_000, // Workers Paid, CPU-ms per month
  r2StorageBytes: 10 * 1024 ** 3, // R2 free 10 GB-month
  neonCuHours: 100, // Neon Free, per project per month
  neonStorageBytes: 1024 ** 3, // Neon Free, 1 GB per project
  neonTransferBytes: 5 * 1024 ** 3, // Neon Free, 5 GB public transfer
  resendMonth: 3000, // Resend Free
  resendDay: 100,
};

async function getJson(url: string, init: RequestInit, ms = 8000): Promise<unknown> {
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
  days: { date: string; requests: number; errors: number; subrequests: number; cpuP50: number; cpuP99: number }[];
  requests: number;
  errors: number;
  subrequests: number;
  r2: { bucket: string; bytes: number; objects: number }[];
  r2Ops: { classA: number; classB: number };
};

// R2 "class A" are writes and lists; everything else counted here is class B (reads).
const R2_CLASS_A = new Set(["ListBuckets", "PutBucket", "ListObjects", "PutObject", "CopyObject", "CompleteMultipartUpload", "CreateMultipartUpload", "UploadPart", "UploadPartCopy", "PutBucketEncryption", "ListMultipartUploads", "PutBucketCors", "PutBucketLifecycleConfiguration", "ListParts"]);

export async function cloudflareUsage(): Promise<Source<CloudflareUsage>> {
  const token = env("CF_ANALYTICS_TOKEN");
  const account = env("CLOUDFLARE_ACCOUNT_ID");
  const missing = [!token && "CF_ANALYTICS_TOKEN", !account && "CLOUDFLARE_ACCOUNT_ID"].filter(Boolean) as string[];
  if (missing.length) return { ok: false, missing };
  const start = monthStart();
  const end = new Date();
  const query = `query($a: string!, $s: Time!, $e: Time!, $sd: Date!, $ed: Date!) {
    viewer { accounts(filter: { accountTag: $a }) {
      workers: workersInvocationsAdaptive(limit: 100, filter: { scriptName: "nirdeshona", datetime_geq: $s, datetime_leq: $e }) {
        sum { requests errors subrequests }
        quantiles { cpuTimeP50 cpuTimeP99 }
        dimensions { date }
      }
      storage: r2StorageAdaptiveGroups(limit: 20, filter: { date_geq: $sd, date_leq: $ed }) {
        max { payloadSize metadataSize objectCount }
        dimensions { bucketName }
      }
      ops: r2OperationsAdaptiveGroups(limit: 100, filter: { datetime_geq: $s, datetime_leq: $e }) {
        sum { requests }
        dimensions { actionType }
      }
    } }
  }`;
  try {
    const body = (await getJson("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        query,
        variables: { a: account, s: start.toISOString(), e: end.toISOString(), sd: start.toISOString().slice(0, 10), ed: end.toISOString().slice(0, 10) },
      }),
    })) as {
      data?: { viewer?: { accounts?: Record<string, unknown[]>[] } };
      errors?: { message: string }[];
    };
    if (body.errors?.length) return { ok: false, error: body.errors.map((e) => e.message).join("; ") };
    const acc = body.data?.viewer?.accounts?.[0] ?? {};
    type W = { sum: { requests: number; errors: number; subrequests: number }; quantiles: { cpuTimeP50: number; cpuTimeP99: number }; dimensions: { date: string } };
    const days = ((acc.workers ?? []) as W[])
      .map((w) => ({ date: w.dimensions.date, requests: w.sum.requests, errors: w.sum.errors, subrequests: w.sum.subrequests, cpuP50: w.quantiles.cpuTimeP50 / 1000, cpuP99: w.quantiles.cpuTimeP99 / 1000 }))
      .sort((a, b) => a.date.localeCompare(b.date));
    type S = { max: { payloadSize: number; metadataSize: number; objectCount: number }; dimensions: { bucketName: string } };
    type O = { sum: { requests: number }; dimensions: { actionType: string } };
    const ops = (acc.ops ?? []) as O[];
    return {
      ok: true,
      data: {
        days,
        requests: days.reduce((s, d) => s + d.requests, 0),
        errors: days.reduce((s, d) => s + d.errors, 0),
        subrequests: days.reduce((s, d) => s + d.subrequests, 0),
        r2: ((acc.storage ?? []) as S[]).map((s) => ({ bucket: s.dimensions.bucketName, bytes: s.max.payloadSize + s.max.metadataSize, objects: s.max.objectCount })),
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

/* ------------------------------------------------------------------ Neon */

export type NeonUsage = {
  cuHours: number;
  activeHours: number;
  transferBytes: number;
  storageBytes: number;
  resetAt: string | null;
  computes: { id: string; branch: string; state: string; minCu: number; maxCu: number; lastActive: string | null }[];
};

export async function neonUsage(): Promise<Source<NeonUsage>> {
  const key = env("NEON_API_KEY");
  const project = env("NEON_PROJECT_ID");
  const missing = [!key && "NEON_API_KEY", !project && "NEON_PROJECT_ID"].filter(Boolean) as string[];
  if (missing.length) return { ok: false, missing };
  const base = `https://console.neon.tech/api/v2/projects/${project}`;
  const init = { headers: { authorization: `Bearer ${key}`, accept: "application/json" } };
  try {
    const [p, e, b] = (await Promise.all([getJson(base, init), getJson(`${base}/endpoints`, init), getJson(`${base}/branches`, init)])) as [
      { project: Record<string, unknown> },
      { endpoints: Record<string, unknown>[] },
      { branches: { name: string; logical_size?: number; id: string }[] },
    ];
    const pr = p.project;
    return {
      ok: true,
      data: {
        cuHours: Number(pr.compute_time_seconds ?? 0) / 3600,
        activeHours: Number(pr.active_time ?? pr.active_time_seconds ?? 0) / 3600,
        transferBytes: Number(pr.data_transfer_bytes ?? 0),
        storageBytes: b.branches.reduce((s, x) => s + Number(x.logical_size ?? 0), 0),
        // Free-plan quotas reset on the 1st (UTC); the API omits the field on some plans.
        resetAt: (pr.quota_reset_at as string) ?? new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1)).toISOString(),
        computes: e.endpoints.map((x) => ({
          id: String(x.id),
          branch: b.branches.find((br) => br.id === x.branch_id)?.name ?? String(x.branch_id),
          state: String(x.current_state),
          minCu: Number(x.autoscaling_limit_min_cu),
          maxCu: Number(x.autoscaling_limit_max_cu),
          lastActive: (x.last_active as string) ?? null,
        })),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/* ------------------------------------------------------------------ our own database */

export type AppUsage = {
  email: { today: number; month: number; failedMonth: number; byTemplate: { template: string; n: number }[] };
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
      q<{ today: number; month: number; failed: number }>(sql`
        select count(*) filter (where (created_at at time zone 'Asia/Dhaka')::date = ${today}::date and status = 'sent')::int as today,
               count(*) filter (where status = 'sent')::int as month,
               count(*) filter (where status = 'failed')::int as failed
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
        email: { today: email[0]?.today ?? 0, month: email[0]?.month ?? 0, failedMonth: email[0]?.failed ?? 0, byTemplate: templates },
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
