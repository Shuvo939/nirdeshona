import { AlertTriangle, ArrowRight, Bot, CheckCircle2, Cloud, Database, Info, Mail, Receipt, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { aiUsage } from "@/lib/admin/ai-usage";
import { cloudflareBillOf, neonBillOf } from "@/lib/admin/bill";
import { BUDGET, budgetAlert } from "@/lib/admin/budget";
import { NEON, RESEND } from "@/lib/admin/pricing";
import { appUsage, type CloudflareUsage, cloudflareUsage, type NeonUsage, neonUsage, resendPlan, type Source } from "@/lib/admin/usage";
import { getAutopilot } from "@/lib/autopilot/run";
import { EMAIL_RESERVE } from "@/lib/email";
import { cn } from "@/lib/utils";

import { ago, Badge, BillChip, nf, PLAN_LABEL, usd, when } from "./parts";

type Alert = { tone: "danger" | "warn" | "info" | "ok"; text: string };

/** Overview: the month's bill, what needs attention, and one tile per service. */
export async function OverviewTab({ base }: { base: string }) {
  const [cf, neon, app, ap, ai] = await Promise.all([cloudflareUsage(), neonUsage(), appUsage(), getAutopilot().catch(() => null), aiUsage(30)]);
  const resend = resendPlan();
  const now = new Date();
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const monthEnd = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  const monthFactor = (monthEnd - monthStart) / Math.max(3_600_000, now.getTime() - monthStart);
  const neonBill = neon.ok ? neonBillOf(neon.data, now) : null;
  const cfBill = cf.ok ? cloudflareBillOf(cf.data, monthFactor) : null;
  const resendCost = RESEND[resend.id].price;
  const soFar = (neonBill?.soFar ?? 0) + (cfBill?.soFar ?? 0) + resendCost;
  const projected = (neonBill?.projected ?? 0) + (cfBill?.projected ?? 0) + resendCost;
  const overBudget = neon.ok || cf.ok ? budgetAlert(projected) : null;
  const alerts = [...(overBudget ? [overBudget] : []), ...buildAlerts(cf, neon, app, resend.id)];
  const prod = neon.ok ? (neon.data.computes.find((c) => c.branch === "production" || c.branch === "main") ?? neon.data.computes[0]) : null;
  const today = cf.ok ? cf.data.days[cf.data.days.length - 1] : undefined;
  const aiCalls = ai.ok ? ai.data.providers.reduce((s, p) => s + p.calls, 0) : 0;
  const aiOk = ai.ok ? ai.data.providers.reduce((s, p) => s + p.ok, 0) : 0;
  const dangers = alerts.filter((a) => a.tone === "danger" || a.tone === "warn");

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-3xl bg-foreground p-5 text-background sm:p-7">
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
            <p className="mt-1 text-xs opacity-60">
              Budget: warning at {usd(BUDGET.alertUsd)}, review at {usd(BUDGET.reviewUsd)} (AI, domain and payments not included)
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile href={`${base}?tab=autopilot`} icon={<Sparkles className="size-4" />} title="Autopilot">
          {ap ? (
            <>
              <p className="text-lg font-semibold capitalize">{ap.settings.mode === "auto" ? "On — automatic" : ap.settings.mode === "suggest" ? "Suggesting" : "Off"}</p>
              <p className="text-xs text-muted-foreground">
                {ap.state.lastSummary ?? "Not run yet"} · {ago(ap.state.lastRunAt)}
              </p>
              {ap.state.pending && <Badge tone="warn">A change is waiting for you</Badge>}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Unavailable</p>
          )}
        </Tile>
        <Tile href={`${base}?tab=database`} icon={<Database className="size-4" />} title="Database">
          {prod ? (
            <>
              <p className="text-lg font-semibold tabular-nums">
                {prod.minCu}–{prod.maxCu} CU
              </p>
              <p className="text-xs text-muted-foreground">
                {prod.state === "active" ? "Awake" : "Sleeping"} · last active {when(prod.lastActive)}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Not connected</p>
          )}
        </Tile>
        <Tile href={`${base}?tab=cloudflare`} icon={<Cloud className="size-4" />} title="Cloudflare">
          {today ? (
            <>
              <p className="text-lg font-semibold tabular-nums">{nf.format(today.requests)} requests</p>
              <p className="text-xs text-muted-foreground">
                today · CPU p99 {today.cpuP99.toFixed(0)} ms · {today.requests ? ((today.errors / today.requests) * 100).toFixed(2) : "0"}% errors
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Not connected</p>
          )}
        </Tile>
        <Tile href={`${base}?tab=ai`} icon={<Bot className="size-4" />} title="AI · 30 days">
          <p className="text-lg font-semibold tabular-nums">{nf.format(aiCalls)} calls</p>
          <p className="text-xs text-muted-foreground">{aiCalls ? `${Math.round((aiOk / aiCalls) * 100)}% answered first time or by a backup` : "No calls logged yet"}</p>
        </Tile>
      </div>

      <section className="rounded-3xl border border-border bg-card p-4 sm:p-5">
        <h2 className="mb-3 flex items-center justify-between gap-2 text-base font-semibold">
          Health check
          {dangers.length === 0 ? <Badge tone="ok">All good</Badge> : <Badge tone="warn">{dangers.length} to look at</Badge>}
        </h2>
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
      <p className="text-xs text-muted-foreground">
        <Mail className="mr-1 inline size-3.5" />
        E-mail today: {app.ok ? nf.format(app.data.email.today) : "—"} sent. Estimates use list prices (src/lib/admin/pricing.ts) and exclude tax; each vendor&apos;s invoice is final.
      </p>
    </div>
  );
}

function Tile({ href, icon, title, children }: { href: string; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Link href={href} scroll={false} className="group flex flex-col gap-1 rounded-3xl border border-border bg-card p-4 transition hover:border-foreground/30">
      <p className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="flex items-center gap-1.5">
          {icon} {title}
        </span>
        <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
      </p>
      {children}
    </Link>
  );
}

export function buildAlerts(cf: Source<CloudflareUsage>, neon: Source<NeonUsage>, app: Awaited<ReturnType<typeof appUsage>>, resend: "free" | "pro" | "scale"): Alert[] {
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

