import type { Metadata } from "next";
import { AlertTriangle, Bot, CheckCircle2, Cloud, Database, HardDrive, Info, Layers, Mail, Receipt, RefreshCw, SlidersHorizontal, Users } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ComputeControls, RefreshPagesButton } from "@/components/admin/compute-controls";
import { AdminHeader } from "@/components/admin/ui";
import { CLOUDFLARE, cloudflareCost, type CostLine, NEON, neonCost, neonProjection, type PlanId, RESEND, scaleTotals, total } from "@/lib/admin/pricing";
import { appUsage, type CloudflareUsage, cloudflareUsage, type NeonUsage, neonUsage, resendPlan, type Source } from "@/lib/admin/usage";
import { requireRole } from "@/lib/auth/session";
import { EMAIL_RESERVE } from "@/lib/email";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Usage & billing" };

const nf = new Intl.NumberFormat("en");
const usd = (n: number) => `$${n.toFixed(2)}`;
function bytes(n: number) {
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
function when(iso: string | null, time = true) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) });
}
const PLAN_LABEL: Record<PlanId, string> = { free: "Free", paid: "Workers Paid", launch: "Launch", scale: "Scale", business: "Business", pro: "Pro", unknown: "Unknown plan" };

type Alert = { tone: "danger" | "warn" | "info" | "ok"; text: string };

/** Super admin: every service's plan, usage and estimated bill, detected from the vendors' own APIs. */
export default async function UsagePage({ params }: PageProps<"/[lang]/admin/usage">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [cf, neon, app] = await Promise.all([cloudflareUsage(), neonUsage(), appUsage()]);
  const resend = resendPlan();

  const now = new Date();
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const monthEnd = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  const monthFactor = (monthEnd - monthStart) / Math.max(3_600_000, now.getTime() - monthStart);
  const day = now.getUTCDate();
  const daysInMonth = new Date(monthEnd - 1).getUTCDate();

  // ---- Neon bill
  const neonBill = neon.ok ? neonBillOf(neon.data, now) : null;
  // ---- Cloudflare bill (account-wide numbers when readable, else this site's Worker)
  const cfBill = cf.ok ? cloudflareBillOf(cf.data, monthFactor) : null;
  const resendCost = RESEND[resend.id].price;
  const soFar = (neonBill?.soFar ?? 0) + (cfBill?.soFar ?? 0) + resendCost;
  const projected = (neonBill?.projected ?? 0) + (cfBill?.projected ?? 0) + resendCost;

  const alerts = buildAlerts(cf, neon, app, resend.id);

  return (
    <>
      <AdminHeader
        title="Usage & billing"
        text="Plans are read from each vendor's API, usage is live, and the bill is estimated from list prices. Read-only keys; nothing here changes a service."
        action={
          <a href="" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold">
            <RefreshCw className="size-4" /> Refresh
          </a>
        }
      />

      {/* ---------------------------------------------------------------- bill summary */}
      <section className="relative mb-4 overflow-hidden rounded-3xl bg-foreground p-5 text-background sm:p-7">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="flex items-center gap-2 text-sm opacity-75">
              <Receipt className="size-4" /> Estimated bill · {now.toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Dhaka" })}
            </p>
            <p className="mt-2 text-4xl font-bold tabular-nums sm:text-5xl">{usd(soFar)}</p>
            <p className="mt-1 text-sm opacity-75">
              so far · on track for <b className="text-background opacity-100">{usd(projected)}</b> by the end of the period
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <BillChip name="Neon" plan={neon.ok ? PLAN_LABEL[neon.data.plan.id] : "—"} detected={neon.ok} amount={neonBill?.soFar} />
            <BillChip name="Cloudflare" plan={cf.ok ? PLAN_LABEL[cf.data.plan.id] : "—"} detected={cf.ok && cf.data.plan.detected} amount={cfBill?.soFar} />
            <BillChip name="Resend" plan={PLAN_LABEL[resend.id]} detected={false} amount={resendCost} />
            <BillChip name="AI" plan="Free tiers" detected={false} amount={0} />
          </ul>
        </div>
      </section>

      {/* ---------------------------------------------------------------- what needs attention */}
      <section className="mb-4 rounded-3xl border border-border bg-card p-4 sm:p-5">
        <h2 className="mb-3 text-base font-semibold">Health check</h2>
        <ul className="grid gap-2 md:grid-cols-2">
          {alerts.map((a, i) => (
            <li
              key={i}
              className={cn(
                "flex items-start gap-2 rounded-2xl px-3 py-2.5 text-sm",
                a.tone === "danger" && "bg-danger-soft text-danger",
                a.tone === "warn" && "bg-warning-soft text-warning",
                a.tone === "info" && "bg-muted",
                a.tone === "ok" && "bg-success-soft",
              )}
            >
              {a.tone === "ok" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : a.tone === "info" ? <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
              <span>{a.text}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------------------------------------------------------- owner controls */}
      <section className="mb-4 rounded-3xl border border-border bg-card p-4 sm:p-5">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <SlidersHorizontal className="size-4" /> Controls
            </h2>
            <p className="text-xs text-muted-foreground">Change service settings from here instead of the vendor&apos;s website. Every change is saved in the activity log.</p>
          </div>
          <RefreshPagesButton />
        </header>
        {neon.ok ? (
          <ComputeControls
            computes={neon.data.computes.map(({ id, branch, minCu, maxCu, suspendSeconds }) => ({ id, branch, minCu, maxCu, suspendSeconds }))}
            cuHourPrice={neon.data.plan.id === "scale" ? NEON.scale.cuHour : NEON.launch.cuHour}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Connect Neon (NEON_API_KEY) to change the database size here.</p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ---------------------------------------------------------------- Neon */}
        <Card icon={<Database className="size-5" />} title="Neon · database" plan={neon.ok ? PLAN_LABEL[neon.data.plan.id] : undefined} detected link="https://console.neon.tech" source={neon}>
          {(n) => (
            <>
              <p className="text-xs text-muted-foreground">
                Billing period {when(n.period.start, false)} → {when(n.period.end, false)}
                {n.plan.raw && <> · subscription <span className="font-mono">{n.plan.raw}</span></>}
              </p>
              {n.plan.id === "free" ? (
                <>
                  <Meter label="Compute (CU-hours)" used={n.cuHours} limit={NEON.free.cuHours} format={(v) => v.toFixed(1)} projected={(n.cuHours / Math.max(day, 1)) * daysInMonth} note={`Resets ${when(n.period.end)}.`} />
                  <Meter label="Storage" used={n.storageBytes} limit={NEON.free.storageBytes} format={bytes} />
                  <Meter label="Data transfer" used={n.transferBytes} limit={NEON.free.transferBytes} format={bytes} />
                </>
              ) : (
                <>
                  <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                    <Stat k="Compute" v={`${n.cuHours.toFixed(2)} CU-h`} />
                    <Stat k={neonBill?.estimated ? "Estimated so far" : "Billed so far"} v={neonBill ? usd(neonBill.soFar) : "—"} />
                    <Stat k="Projected" v={neonBill ? usd(neonBill.projected) : "—"} />
                  </dl>
                  <p className="text-xs text-muted-foreground">Projected at the last 24 hours&apos; pace until {when(n.period.end, false)}; a quiet or busy day moves it.</p>
                  {n.billed && n.billed.days.length > 0 && (
                    <Bars title="Compute per day (CU-hours)" items={n.billed.days.map((d) => ({ key: d.date, label: d.date.slice(5), value: d.cuHours, tip: `${d.date}: ${d.cuHours.toFixed(2)} CU-h ≈ ${usd(d.cuHours * NEON.launch.cuHour)}` }))} />
                  )}
                  {neonBill && <CostTable lines={neonBill.lines} />}
                  {!n.billed && (
                    <p className="rounded-xl bg-muted px-3 py-2 text-xs">
                      Estimated from the project counters — Neon&apos;s billing API didn&apos;t answer{n.billedError ? `: ${n.billedError.slice(0, 160)}` : "."} An organization API key (Neon → Organization settings → API keys) as NEON_API_KEY gives exact figures.
                    </p>
                  )}
                  <Meter label="Data transfer" used={n.transferBytes} limit={((n.plan.id === "scale" ? NEON.scale.transferIncludedBytes : NEON.launch.transferIncludedBytes) / 1e9) * 1024 ** 3} format={bytes} />
                  <p className="text-sm">
                    Stored now: <b>{bytes(n.storageBytes)}</b> <span className="text-muted-foreground">· $0.35 per GB-month</span>
                  </p>
                </>
              )}
              <ul className="flex flex-col gap-1.5 text-xs">
                {n.computes.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
                    <span className="font-semibold">{c.branch}</span>
                    <span className="flex flex-wrap items-center gap-x-1.5">
                      <State s={c.state} />
                      <span className="text-muted-foreground">
                        {c.minCu}–{c.maxCu} CU · sleeps after {c.suspendSeconds > 0 ? `${Math.round(c.suspendSeconds / 60)} min` : c.suspendSeconds < 0 ? "never" : "5 min"} · last active {when(c.lastActive)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        {/* ---------------------------------------------------------------- Cloudflare */}
        <Card icon={<Cloud className="size-5" />} title="Cloudflare · Workers & R2" plan={cf.ok ? PLAN_LABEL[cf.data.plan.id] : undefined} detected={cf.ok && cf.data.plan.detected} link="https://dash.cloudflare.com" source={cf}>
          {(c) => {
            const today = c.days[c.days.length - 1];
            const accReq = c.account.requests ?? c.requests;
            return (
              <>
                {c.plan.id === "paid" ? (
                  <>
                    <Meter label="Requests (all Workers)" used={accReq} limit={CLOUDFLARE.paid.requests.included} format={(v) => nf.format(Math.round(v))} projected={accReq * monthFactor} note="Included in the $5 plan." />
                    {c.account.cpuMs != null && <Meter label="CPU time (ms)" used={c.account.cpuMs} limit={CLOUDFLARE.paid.cpuMs.included} format={(v) => nf.format(Math.round(v))} projected={c.account.cpuMs * monthFactor} />}
                  </>
                ) : (
                  <Meter label="Requests today" used={today?.requests ?? 0} limit={CLOUDFLARE.free.requestsPerDay} format={(v) => nf.format(Math.round(v))} />
                )}
                <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                  <Stat k="Errors today" v={today ? `${today.requests ? ((today.errors / today.requests) * 100).toFixed(2) : "0"}%` : "—"} warn={!!today && today.requests > 0 && today.errors / today.requests > 0.01} />
                  <Stat k="CPU p50 today" v={today ? `${today.cpuP50.toFixed(1)} ms` : "—"} />
                  <Stat k="CPU p99 today" v={today ? `${today.cpuP99.toFixed(0)} ms` : "—"} warn={!!today && today.cpuP99 > 200} />
                </dl>
                <Bars
                  title="nirdeshona Worker · requests per day"
                  items={c.days.map((d) => ({
                    key: d.date,
                    label: d.date.slice(8),
                    value: d.requests,
                    tone: d.requests > 0 && d.errors / d.requests > 0.01 ? "danger" : undefined,
                    tip: `${d.date}: ${nf.format(d.requests)} requests · ${nf.format(d.errors)} errors · CPU p50 ${d.cpuP50.toFixed(1)} ms, p99 ${d.cpuP99.toFixed(0)} ms`,
                  }))}
                />
                <p className="text-xs text-muted-foreground">Red bars: more than 1% errors that day. Month errors: {nf.format(c.errors)} of {nf.format(c.requests)}.</p>
                {cfBill && <CostTable lines={cfBill.lines} />}
              </>
            );
          }}
        </Card>

        {/* ---------------------------------------------------------------- Durable Objects, Queues, R2 */}
        <Card icon={<Layers className="size-5" />} title="Live exams & storage" plan="Durable Objects · Queues · R2" detected source={cf}>
          {(c) => (
            <>
              <dl className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
                <Stat k="DO requests" v={c.account.doRequests == null ? "—" : nf.format(c.account.doRequests)} />
                <Stat k="DO active" v={c.account.doActiveSeconds == null ? "—" : `${nf.format(Math.round(c.account.doActiveSeconds))} s`} />
                <Stat k="DO storage" v={c.account.doStoredBytes == null ? "—" : bytes(c.account.doStoredBytes)} />
                <Stat k="Queue ops" v={c.account.queueOps == null ? "—" : nf.format(c.account.queueOps)} />
              </dl>
              <p className="text-xs text-muted-foreground">
                Live exams keep answers in Durable Objects and submit through Queues. Included each month: 1M DO requests, 400k GB-s, 1M queue operations.
              </p>
              <p className="text-sm font-semibold">R2 buckets</p>
              {c.r2.map((b) => (
                <Meter key={b.bucket} label={`${b.bucket} · ${nf.format(b.objects)} files`} used={b.bytes} limit={CLOUDFLARE.r2.storageGb.included * 1e9} format={bytes} />
              ))}
              <p className="text-xs text-muted-foreground">
                R2 operations this month: {nf.format(c.r2Ops.classA)} writes (1M free) · {nf.format(c.r2Ops.classB)} reads (10M free). R2 has no egress fees.
              </p>
            </>
          )}
        </Card>

        {/* ---------------------------------------------------------------- Resend */}
        <Card icon={<Mail className="size-5" />} title="Resend · e-mail" plan={PLAN_LABEL[resend.id]} detected={false} link="https://resend.com/emails" source={app}>
          {(a) => (
            <>
              <Meter label="Sent this month" used={a.email.month} limit={RESEND[resend.id].month} format={(v) => nf.format(Math.round(v))} projected={(a.email.month / Math.max(day, 1)) * daysInMonth} />
              {Number.isFinite(RESEND[resend.id].day) && (
                <Meter
                  label="Sent in the last 24 hours"
                  used={a.email.last24h}
                  limit={RESEND[resend.id].day}
                  format={(v) => nf.format(v)}
                  note={`The last ${EMAIL_RESERVE.day} are kept for sign-in mail (verification, codes, password reset); other mail waits until the next day.`}
                />
              )}
              {a.email.skippedMonth > 0 && (
                <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">
                  {nf.format(a.email.skippedMonth)} non-urgent e-mail(s) held back this month to keep the plan&apos;s allowance for sign-in mail.
                </p>
              )}
              {a.email.failedMonth > 0 && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{nf.format(a.email.failedMonth)} failed this month — open the Resend dashboard to see why.</p>}
              <ul className="flex flex-wrap gap-1.5 text-xs">
                {a.email.byTemplate.map((t) => (
                  <li key={t.template} className="rounded-full bg-muted px-2.5 py-1">
                    {t.template} · {nf.format(t.n)}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">Counted from this site&apos;s e-mail log. Resend has no plan API: set RESEND_PLAN (free, pro or scale) after upgrading.</p>
            </>
          )}
        </Card>

        <Card icon={<Bot className="size-5" />} title="AI providers" plan="Free tiers / pay per use" detected={false} source={app}>
          {(a) => (
            <>
              {a.ai.length === 0 && a.translations.length === 0 && <p className="text-sm text-muted-foreground">No AI calls this month — answers were graded by rules.</p>}
              {a.ai.map((p) => (
                <Row key={p.provider} left={`${p.provider} · grading`} right={`${nf.format(p.calls)} calls · ${nf.format(p.inputTokens + p.outputTokens)} tokens`} />
              ))}
              {a.translations.map((t) => (
                <Row key={t.provider} left={`${t.provider} · translation`} right={`${nf.format(t.n)} comments`} />
              ))}
            </>
          )}
        </Card>

        <Card icon={<HardDrive className="size-5" />} title="Database contents" plan="Postgres" detected source={app}>
          {(a) => (
            <>
              <p className="text-sm">
                Database size <b>{bytes(a.dbBytes)}</b> <span className="text-muted-foreground">(Neon bills the branch size, shown above)</span>
              </p>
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

        <Card icon={<Users className="size-5" />} title="People" plan="This month" detected source={app}>
          {(a) => (
            <dl className="grid grid-cols-3 gap-2 text-center text-sm">
              <Stat k="Accounts" v={nf.format(a.users.total)} />
              <Stat k="New this month" v={nf.format(a.users.month)} />
              <Stat k="Active (7 days)" v={nf.format(a.users.activeWeek)} />
            </dl>
          )}
        </Card>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Estimates use list prices (see src/lib/admin/pricing.ts) and exclude tax; each vendor&apos;s invoice is final. Neon&apos;s numbers lag about an hour.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ bill helpers */

function neonBillOf(n: NeonUsage, now: Date) {
  if (n.plan.id !== "launch" && n.plan.id !== "scale") return { soFar: 0, projected: 0, lines: [] as CostLine[], estimated: false };
  const elapsed = Math.max(1, (now.getTime() - new Date(n.period.start).getTime()) / 3_600_000);
  const remaining = Math.max(0, (new Date(n.period.end).getTime() - now.getTime()) / 3_600_000);
  // Without the billing API, estimate from the project counters: compute so far, storage held for the elapsed hours.
  const m = n.billed ?? {
    cuSeconds: n.cuHours * 3600,
    rootByteMonths: (n.storageBytes * elapsed) / 730,
    childByteMonths: 0,
    restoreByteMonths: 0,
    transferBytes: n.transferBytes,
    cuHoursLast24h: n.cuHours,
    hoursCovered: Math.min(elapsed, 24 * 30),
  };
  const lines = neonCost(n.plan.id, m);
  return { soFar: total(lines), projected: neonProjection(n.plan.id, m, n.storageBytes, elapsed, remaining), lines, estimated: !n.billed };
}

function cloudflareBillOf(c: CloudflareUsage, factor: number) {
  const totals = {
    requests: c.account.requests ?? c.requests,
    cpuMs: c.account.cpuMs,
    doRequests: c.account.doRequests,
    doActiveSeconds: c.account.doActiveSeconds,
    doStoredBytes: c.account.doStoredBytes,
    queueOps: c.account.queueOps,
    r2Bytes: c.r2.reduce((s, b) => s + b.bytes, 0),
    r2ClassA: c.r2Ops.classA,
    r2ClassB: c.r2Ops.classB,
  };
  const lines = cloudflareCost(c.plan.id, totals);
  return { soFar: total(lines), projected: total(cloudflareCost(c.plan.id, scaleTotals(totals, factor))), lines };
}

function buildAlerts(cf: Source<CloudflareUsage>, neon: Source<NeonUsage>, app: Awaited<ReturnType<typeof appUsage>>, resend: "free" | "pro" | "scale"): Alert[] {
  const out: Alert[] = [];
  if (!neon.ok) out.push({ tone: "danger", text: `Neon: ${neon.missing ? `not connected (${neon.missing.join(", ")})` : neon.error}` });
  else {
    const n = neon.data;
    const prod = n.computes.find((c) => c.branch === "production") ?? n.computes[0];
    if (n.plan.id === "free" && n.cuHours >= NEON.free.cuHours * 0.8) out.push({ tone: "danger", text: `Neon free compute ${((n.cuHours / NEON.free.cuHours) * 100).toFixed(0)}% used — the database pauses at 100%.` });
    if (n.plan.id !== "free" && prod && prod.maxCu > 2)
      out.push({
        tone: "warn",
        text: `Neon production can scale to ${prod.maxCu} CU: a traffic spike may cost up to ${usd(prod.maxCu * NEON.launch.cuHour)} an hour. 0.25–1 CU is plenty day to day; pick “Live exam” under Controls on a big exam day.`,
      });
    if (n.plan.id !== "free" && prod && prod.suspendSeconds < 0) out.push({ tone: "warn", text: "Neon production never sleeps: you pay for at least 0.25 CU around the clock (≈ $19/month)." });
    if (n.plan.id !== "free" && n.billed) out.push({ tone: "ok", text: `Neon ${PLAN_LABEL[n.plan.id]} detected — no compute cap, billed per use from ${when(n.period.start)}.` });
  }
  if (!cf.ok) out.push({ tone: "danger", text: `Cloudflare: ${cf.missing ? `not connected (${cf.missing.join(", ")})` : cf.error}` });
  else {
    const c = cf.data;
    const today = c.days[c.days.length - 1];
    if (today && today.requests > 50 && today.errors / today.requests > 0.01) out.push({ tone: "danger", text: `Cloudflare: ${((today.errors / today.requests) * 100).toFixed(1)}% of today's requests failed.` });
    else if (today) out.push({ tone: "ok", text: `Cloudflare: ${nf.format(today.requests)} requests today, ${nf.format(today.errors)} errors.` });
    if (today && today.cpuP99 > 200) out.push({ tone: "warn", text: `Slowest requests today use ${today.cpuP99.toFixed(0)} ms CPU (p99). Target: under 200 ms.` });
    if (!c.plan.detected && c.plan.note) out.push({ tone: "info", text: `Cloudflare plan assumed (${PLAN_LABEL[c.plan.id]}). ${c.plan.note}` });
    if (c.account.doRequests == null || c.account.queueOps == null) out.push({ tone: "info", text: "Some Durable Object / Queue metrics couldn't be read; they're left out of the estimate." });
  }
  if (app.ok) {
    if (app.data.email.failedMonth > 0) out.push({ tone: "warn", text: `${app.data.email.failedMonth} e-mail(s) failed this month.` });
    if (app.data.email.month > RESEND[resend].month * 0.8) out.push({ tone: "danger", text: `Resend: ${app.data.email.month} of ${RESEND[resend].month} e-mails used this month.` });
    const day = RESEND[resend].day;
    if (Number.isFinite(day) && app.data.email.last24h >= day * 0.7)
      out.push({
        tone: app.data.email.last24h >= day - EMAIL_RESERVE.day ? "danger" : "warn",
        text: `Resend: ${app.data.email.last24h} of ${day} daily e-mails used. Past ${day - EMAIL_RESERVE.day} only sign-in mail is sent; at ${day} new sign-ups can't get their code — move to Resend Pro ($20/month) and set RESEND_PLAN=pro.`,
      });
  }
  return out;
}

/* ------------------------------------------------------------------ pieces */

function BillChip({ name, plan, detected, amount }: { name: string; plan: string; detected: boolean; amount: number | undefined }) {
  return (
    <li className="min-w-0 rounded-2xl bg-background/10 px-3 py-2.5">
      <p className="text-xs opacity-70">{name}</p>
      <p className="text-lg font-semibold tabular-nums">{amount == null ? "—" : usd(amount)}</p>
      <p className="truncate text-xs opacity-70" title={detected ? "Detected from the vendor's API" : "Set in configuration"}>
        {plan}
        {detected ? " · auto" : ""}
      </p>
    </li>
  );
}

function Card<T>({ icon, title, plan, detected, link, source, children }: { icon: ReactNode; title: string; plan?: string; detected: boolean; link?: string; source: Source<T>; children: (d: T) => ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-muted">{icon}</span> {title}
        </h2>
        <span className="flex items-center gap-2 text-xs">
          {plan && (
            <span className={cn("rounded-full px-2.5 py-1 font-semibold", detected ? "bg-foreground text-background" : "bg-muted text-muted-foreground")} title={detected ? "Detected automatically" : "From configuration"}>
              {plan}
            </span>
          )}
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className="text-muted-foreground underline underline-offset-2">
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

function CostTable({ lines }: { lines: CostLine[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <table className="w-full text-sm">
        <tbody>
          {lines.map((l) => (
            <tr key={l.label} className="border-b border-border last:border-0">
              <td className="px-3 py-1.5">
                <span className="font-medium">{l.label}</span>
                <span className="block text-xs text-muted-foreground">{l.usage}</span>
              </td>
              <td className={cn("px-3 py-1.5 text-right tabular-nums", l.amount > 0 ? "font-semibold" : "text-muted-foreground")}>{usd(l.amount)}</td>
            </tr>
          ))}
          <tr className="bg-muted">
            <td className="px-3 py-1.5 font-semibold">Total so far</td>
            <td className="px-3 py-1.5 text-right font-semibold tabular-nums">{usd(total(lines))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Bars({ title, items }: { title: string; items: { key: string; label: string; value: number; tip: string; tone?: "danger" }[] }) {
  const max = Math.max(1e-9, ...items.map((i) => i.value));
  return (
    <figure>
      <figcaption className="mb-1 text-xs text-muted-foreground">{title}</figcaption>
      <div className="flex h-24 items-end gap-1">
        {items.map((i) => (
          <span key={i.key} title={i.tip} className="flex h-full max-w-12 flex-1 flex-col justify-end">
            <span className={cn("block rounded-t-md", i.tone === "danger" ? "bg-danger/70" : "bg-foreground/75")} style={{ height: `${Math.max(3, (i.value / max) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
        {items.map((i, n) => (
          <span key={i.key} className="max-w-12 flex-1 text-center">
            {items.length <= 12 || n % Math.ceil(items.length / 8) === 0 ? i.label : ""}
          </span>
        ))}
      </div>
    </figure>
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
          {format(used)} / {format(limit)} <span className="text-muted-foreground">({pct < 1 && used > 0 ? "<1" : pct.toFixed(0)}%)</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.max(used > 0 ? 1 : 0, pct)}%` }} />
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
    <div className="rounded-2xl bg-muted px-2 py-2.5">
      <dd className={cn("font-semibold tabular-nums", warn && "text-danger")}>{v}</dd>
      <dt className="text-xs text-muted-foreground">{k}</dt>
    </div>
  );
}

function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 rounded-2xl bg-muted px-3 py-2 text-sm">
      <span className="font-medium capitalize">{left}</span>
      <span>{right}</span>
    </div>
  );
}

function State({ s }: { s: string }) {
  return <span className={cn("font-semibold", s === "active" ? "text-success" : "text-muted-foreground")}>{s === "idle" ? "sleeping" : s}</span>;
}
