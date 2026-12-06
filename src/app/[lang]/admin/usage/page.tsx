import type { Metadata } from "next";
import { Bot, Cloud, Database, HardDrive, Mail, RefreshCw, Users } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AdminHeader } from "@/components/admin/ui";
import { appUsage, cloudflareUsage, LIMITS, neonUsage, type Source } from "@/lib/admin/usage";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Usage & limits" };

const nf = new Intl.NumberFormat("en");
function bytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
function since(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Super admin: every service's usage against its free / included allowance, on one page. */
export default async function UsagePage({ params }: PageProps<"/[lang]/admin/usage">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [cf, neon, app] = await Promise.all([cloudflareUsage(), neonUsage(), appUsage()]);

  const now = new Date();
  const day = now.getUTCDate();
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  // Straight-line projection to the end of the month.
  const project = (used: number) => (used / Math.max(day, 1)) * daysInMonth;

  return (
    <>
      <AdminHeader
        title="Usage & limits"
        text="Cloudflare, Neon, Resend and AI usage this month against each plan's allowance, with an end-of-month projection. Read-only keys; nothing here changes a service."
        action={
          <a href="" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold">
            <RefreshCw className="size-4" /> Refresh
          </a>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card icon={<Database className="size-5" />} title="Neon (database)" plan="Free plan" link="https://console.neon.tech" source={neon}>
          {(n) => (
            <>
              <Meter label="Compute (CU-hours)" used={n.cuHours} limit={LIMITS.neonCuHours} format={(v) => v.toFixed(1)} projected={project(n.cuHours)} note={`Resets ${since(n.resetAt)}.`} />
              <p className="rounded-xl bg-muted px-3 py-2 text-xs">
                {n.cuHours >= LIMITS.neonCuHours
                  ? "The free allowance is used up: the database is paused until the reset (no data is lost). Upgrade to Launch to resume now."
                  : `To stay free: at most ${((LIMITS.neonCuHours - n.cuHours) / Math.max(1, daysInMonth - day + 1)).toFixed(1)} CU-hours a day for the rest of the month. The projection above is a straight line from the 1st, so it overstates usage after a settings change.`}
              </p>
              <Meter label="Storage" used={n.storageBytes} limit={LIMITS.neonStorageBytes} format={bytes} />
              <Meter label="Data transfer" used={n.transferBytes} limit={LIMITS.neonTransferBytes} format={bytes} projected={project(n.transferBytes)} />
              <p className="text-xs text-muted-foreground">Active {n.activeHours.toFixed(1)} h this month · compute sleeps after 5 idle minutes.</p>
              <ul className="flex flex-col gap-1 text-xs">
                {n.computes.map((c) => (
                  <li key={c.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-muted px-3 py-2">
                    <span className="font-medium">{c.branch}</span>
                    <span>
                      <State s={c.state} /> · {c.minCu}–{c.maxCu} CU · last active {since(c.lastActive)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card icon={<Cloud className="size-5" />} title="Cloudflare Workers" plan="Workers Paid" link="https://dash.cloudflare.com" source={cf}>
          {(c) => {
            const max = Math.max(1, ...c.days.map((d) => d.requests));
            const p99 = Math.max(0, ...c.days.map((d) => d.cpuP99));
            const today = c.days[c.days.length - 1];
            return (
              <>
                <Meter label="Requests" used={c.requests} limit={LIMITS.workersRequests} format={(v) => nf.format(Math.round(v))} projected={project(c.requests)} />
                <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                  <Stat k="Errors" v={`${nf.format(c.errors)} (${c.requests ? ((c.errors / c.requests) * 100).toFixed(2) : "0"}%)`} warn={c.requests > 0 && c.errors / c.requests > 0.01} />
                  <Stat k="Subrequests" v={nf.format(c.subrequests)} />
                  <Stat k="Worst CPU p99" v={`${p99.toFixed(0)} ms`} warn={p99 > 200} />
                </dl>
                {today && (
                  <p className="text-xs text-muted-foreground">
                    Today ({today.date}): {nf.format(today.requests)} requests · {nf.format(today.errors)} errors ({today.requests ? ((today.errors / today.requests) * 100).toFixed(2) : "0"}%) · CPU p50 {today.cpuP50.toFixed(1)} ms, p99 {today.cpuP99.toFixed(0)} ms. Month totals include days before Workers Paid.
                  </p>
                )}
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Requests per day (tap a bar for errors and CPU)</p>
                  <div className="flex h-20 items-end gap-0.5">
                    {c.days.map((d) => (
                      <span key={d.date} title={`${d.date}: ${nf.format(d.requests)} requests, ${nf.format(d.errors)} errors, CPU p50 ${d.cpuP50.toFixed(1)} ms`} className="flex-1 rounded-t bg-foreground/70" style={{ height: `${Math.max(4, (d.requests / max) * 100)}%` }} />
                    ))}
                  </div>
                </div>
                <p className="text-sm font-semibold">R2 storage</p>
                {c.r2.map((b) => (
                  <Meter key={b.bucket} label={`${b.bucket} · ${nf.format(b.objects)} files`} used={b.bytes} limit={LIMITS.r2StorageBytes} format={bytes} />
                ))}
                <p className="text-xs text-muted-foreground">
                  R2 operations this month: {nf.format(c.r2Ops.classA)} writes (1M free) · {nf.format(c.r2Ops.classB)} reads (10M free).
                </p>
              </>
            );
          }}
        </Card>

        <Card icon={<Mail className="size-5" />} title="Resend (e-mail)" plan="Free plan" link="https://resend.com/emails" source={app}>
          {(a) => (
            <>
              <Meter label="Sent this month" used={a.email.month} limit={LIMITS.resendMonth} format={(v) => nf.format(Math.round(v))} projected={project(a.email.month)} />
              <Meter label="Sent today (Dhaka)" used={a.email.today} limit={LIMITS.resendDay} format={(v) => nf.format(v)} />
              {a.email.failedMonth > 0 && <p className="text-sm text-danger">{nf.format(a.email.failedMonth)} failed this month — see the Resend dashboard.</p>}
              <ul className="flex flex-wrap gap-1.5 text-xs">
                {a.email.byTemplate.map((t) => (
                  <li key={t.template} className="rounded-full bg-muted px-2.5 py-1">
                    {t.template} · {nf.format(t.n)}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">Counted from this site&apos;s own e-mail log.</p>
            </>
          )}
        </Card>

        <Card icon={<Bot className="size-5" />} title="AI providers" plan="Pay per use / free tiers" source={app}>
          {(a) => (
            <>
              {a.ai.length === 0 && a.translations.length === 0 && <p className="text-sm text-muted-foreground">No AI calls this month — answers were graded by rules.</p>}
              {a.ai.map((p) => (
                <div key={p.provider} className="flex justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
                  <span className="font-medium capitalize">{p.provider} (grading)</span>
                  <span>
                    {nf.format(p.calls)} calls · {nf.format(p.inputTokens + p.outputTokens)} tokens
                  </span>
                </div>
              ))}
              {a.translations.map((t) => (
                <div key={t.provider} className="flex justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
                  <span className="font-medium capitalize">{t.provider} (translation)</span>
                  <span>{nf.format(t.n)} comments</span>
                </div>
              ))}
            </>
          )}
        </Card>

        <Card icon={<HardDrive className="size-5" />} title="Database contents" plan="Neon" source={app}>
          {(a) => (
            <>
              <Meter label="Database size" used={a.dbBytes} limit={LIMITS.neonStorageBytes} format={bytes} />
              <ul className="grid gap-1 text-sm">
                {a.biggestTables.map((t) => (
                  <li key={t.name} className="flex justify-between border-b border-border pb-1 last:border-0">
                    <span className="font-mono text-xs">{t.name}</span>
                    <span>{bytes(t.bytes)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                Uploaded files: {nf.format(a.media.files)} ({bytes(a.media.bytes)}) — stored in R2, not in the database.
              </p>
            </>
          )}
        </Card>

        <Card icon={<Users className="size-5" />} title="People" plan="This month" source={app}>
          {(a) => (
            <dl className="grid grid-cols-3 gap-2 text-center text-sm">
              <Stat k="Accounts" v={nf.format(a.users.total)} />
              <Stat k="New this month" v={nf.format(a.users.month)} />
              <Stat k="Active (7 days)" v={nf.format(a.users.activeWeek)} />
            </dl>
          )}
        </Card>
      </div>
    </>
  );
}

function Card<T>({ icon, title, plan, link, source, children }: { icon: ReactNode; title: string; plan: string; link?: string; source: Source<T>; children: (d: T) => ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <header className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          {icon} {title}
        </h2>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {plan}
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              open
            </a>
          )}
        </span>
      </header>
      {source.ok ? (
        children(source.data)
      ) : source.missing ? (
        <p className="rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
          Not connected. Set the secret{source.missing.length > 1 ? "s" : ""} <b className="font-mono text-foreground">{source.missing.join(", ")}</b> (read-only keys; see docs/SETUP.md → Usage page).
        </p>
      ) : (
        <p className="rounded-xl bg-danger-soft px-3 py-3 text-sm text-danger">Couldn&apos;t load: {source.error}</p>
      )}
    </section>
  );
}

function Meter({ label, used, limit, format, projected, note }: { label: string; used: number; limit: number; format: (v: number) => string; projected?: number; note?: string }) {
  const pct = Math.min(100, (used / limit) * 100);
  const over = projected !== undefined && projected > limit;
  const tone = pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-success";
  return (
    <div>
      <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          {format(used)} / {format(limit)} <span className="text-muted-foreground">({pct.toFixed(0)}%)</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
      </div>
      {(projected !== undefined || note) && (
        <p className={cn("mt-1 text-xs", over ? "font-semibold text-danger" : "text-muted-foreground")}>
          {projected !== undefined && `On track for ${format(projected)} by month end${over ? " — over the allowance" : ""}. `}
          {note}
        </p>
      )}
    </div>
  );
}

function Stat({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-muted px-2 py-2">
      <dd className={cn("font-semibold tabular-nums", warn && "text-danger")}>{v}</dd>
      <dt className="text-xs text-muted-foreground">{k}</dt>
    </div>
  );
}

function State({ s }: { s: string }) {
  return <span className={cn("font-semibold", s === "active" ? "text-success" : "text-muted-foreground")}>{s === "idle" ? "sleeping" : s}</span>;
}
