import "server-only";

import { desc, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { emailSuppressions } from "@/lib/db/schema";
import { env } from "@/lib/env";

import { toCounts, type StatusCounts } from "./email-core";

/* /admin/email: delivery health from email_log (written by lib/email and the Resend webhook). */

export type EmailRow = { id: string; to: string; template: string; status: string; error: string | null; createdAt: string };
export type EmailReport = {
  days: number;
  totals: StatusCounts;
  daily: { date: string; counts: StatusCounts }[];
  templates: { template: string; counts: StatusCounts }[];
  problems: EmailRow[];
  suppressed: { email: string; reason: string; detail: string | null; createdAt: string }[];
  suppressedTotal: number;
  webhook: boolean;
};

const q = async <T>(s: ReturnType<typeof sql>) => [...(await db.execute(s))] as T[];
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

export async function emailReport(days = 30): Promise<EmailReport> {
  const since = sql`now() - make_interval(days => ${days})`;
  const [byStatus, byDay, byTemplate, problems, suppressed, [{ n: suppressedTotal }]] = await Promise.all([
    q<{ status: string; n: number }>(sql`select status, count(*)::int as n from email_log where created_at > ${since} group by status`),
    q<{ d: string; status: string; n: number }>(
      sql`select to_char(created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as d, status, count(*)::int as n
          from email_log where created_at > now() - interval '14 days' group by 1, 2 order by 1`,
    ),
    q<{ template: string; status: string; n: number }>(sql`select template, status, count(*)::int as n from email_log where created_at > ${since} group by 1, 2`),
    q<{ id: string; to: string; template: string; status: string; error: string | null; created_at: Date }>(
      sql`select id, "to", template, status, error, created_at from email_log
          where status in ('failed', 'bounced', 'complained') and created_at > ${since} order by created_at desc limit 30`,
    ),
    db.select().from(emailSuppressions).orderBy(desc(emailSuppressions.createdAt)).limit(50),
    q<{ n: number }>(sql`select count(*)::int as n from email_suppressions`),
  ]);

  const dayMap = new Map<string, { status: string; n: number }[]>();
  for (const r of byDay) dayMap.set(r.d, [...(dayMap.get(r.d) ?? []), r]);
  const tplMap = new Map<string, { status: string; n: number }[]>();
  for (const r of byTemplate) tplMap.set(r.template, [...(tplMap.get(r.template) ?? []), r]);

  return {
    days,
    totals: toCounts(byStatus),
    daily: [...dayMap].map(([date, rows]) => ({ date, counts: toCounts(rows) })),
    templates: [...tplMap]
      .map(([template, rows]) => ({ template, counts: toCounts(rows) }))
      .sort((a, b) => Object.values(b.counts).reduce((s, v) => s + v, 0) - Object.values(a.counts).reduce((s, v) => s + v, 0)),
    problems: problems.map((p) => ({ id: p.id, to: p.to, template: p.template, status: p.status, error: p.error, createdAt: iso(p.created_at) })),
    suppressed: suppressed.map((s) => ({ email: s.email, reason: s.reason, detail: s.detail, createdAt: iso(s.createdAt) })),
    suppressedTotal,
    webhook: !!env("RESEND_WEBHOOK_SECRET"),
  };
}

/** The last 20 mails to one address (support: "did they get the code?"), and whether it is suppressed. */
export async function emailsTo(address: string): Promise<{ rows: EmailRow[]; suppressed: { reason: string; detail: string | null } | null }> {
  const [rows, sup] = await Promise.all([
    q<{ id: string; to: string; template: string; status: string; error: string | null; created_at: Date }>(
      sql`select id, "to", template, status, error, created_at from email_log where lower("to") = ${address} order by created_at desc limit 20`,
    ),
    q<{ reason: string; detail: string | null }>(sql`select reason, detail from email_suppressions where email = ${address}`),
  ]);
  return { rows: rows.map((p) => ({ id: p.id, to: p.to, template: p.template, status: p.status, error: p.error, createdAt: iso(p.created_at) })), suppressed: sup[0] ?? null };
}
