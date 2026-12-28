import { AlertTriangle, Ban, CheckCircle2, Mail, MailX, PauseCircle, Search, Send } from "@/components/icons";
import { notFound } from "next/navigation";

import { UnsuppressButton } from "@/components/admin/unsuppress-button";
import { AdminHeader, btnPrimary, input } from "@/components/admin/ui";
import { Badge, Kpi, nf, Panel, when } from "@/components/admin/usage/parts";
import { deliveryRate, handedOver, normalEmail, problemRate, type StatusCounts } from "@/lib/admin/email-core";
import { emailReport, emailsTo, type EmailRow } from "@/lib/admin/email-report";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "E-mail" };

const pct = (v: number | null, digits = 0) => (v === null ? "—" : `${(v * 100).toFixed(digits)}%`);
const TONE: Record<string, "ok" | "warn" | "danger" | "muted"> = { delivered: "ok", sent: "muted", queued: "muted", skipped: "warn", bounced: "danger", complained: "danger", failed: "danger" };
const problems = (c: StatusCounts) => c.bounced + c.complained + c.failed;

function MailList({ rows }: { rows: EmailRow[] }) {
  return (
    <ul className="divide-y divide-border text-sm">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{r.to}</p>
            <p className="text-xs text-muted-foreground">
              {r.template} · {when(r.createdAt)}
            </p>
            {r.error && <p className="mt-0.5 break-words text-xs text-danger">{r.error.slice(0, 200)}</p>}
          </div>
          <span className="shrink-0">
            <Badge tone={TONE[r.status] ?? "muted"}>{r.status}</Badge>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function EmailAdmin({ params, searchParams }: PageProps<"/[lang]/admin/email">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const raw = sp(await searchParams, "to");
  const address = normalEmail(raw);
  const [r, lookup] = await Promise.all([emailReport(30), address ? emailsTo(address) : Promise.resolve(null)]);
  const t = r.totals;
  const rate = deliveryRate(t);
  const bad = problemRate(t);
  const maxDay = Math.max(1, ...r.daily.map((d) => Object.values(d.counts).reduce((s, v) => s + v, 0)));

  return (
    <>
      <AdminHeader title="E-mail delivery" text="What happened to the mail this site sent in the last 30 days, from the e-mail log and Resend's delivery reports." />

      {!r.webhook && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          Delivery reports are off: set RESEND_WEBHOOK_SECRET and add a Resend webhook to /api/webhooks/resend (delivered, bounced, complained). Until then mail shows as “sent”, not “delivered”.
        </p>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5 [&>*:last-child]:max-sm:col-span-2">
        <Kpi icon={<Send className="size-3.5" />} label="Handed to Resend" value={nf.format(handedOver(t))} sub={`${nf.format(t.queued)} still queued`} />
        <Kpi icon={<CheckCircle2 className="size-3.5" />} label="Delivered" value={pct(rate)} tone={rate !== null && rate < 0.95 ? "warn" : rate !== null ? "ok" : undefined} sub={`${nf.format(t.delivered)} of ${nf.format(t.delivered + t.bounced + t.complained)} with a delivery report`} />
        <Kpi icon={<MailX className="size-3.5" />} label="Bounced or complaint" value={pct(bad, 1)} tone={bad !== null && bad > 0.04 ? "danger" : bad ? "warn" : undefined} sub={`${nf.format(t.bounced)} bounced · ${nf.format(t.complained)} complaints`} />
        <Kpi icon={<AlertTriangle className="size-3.5" />} label="Failed to send" value={nf.format(t.failed)} tone={t.failed ? "danger" : undefined} sub="the provider refused or errored" />
        <Kpi icon={<PauseCircle className="size-3.5" />} label="Held back" value={nf.format(t.skipped)} tone={t.skipped ? "warn" : undefined} sub="plan allowance or suppressed address" />
      </div>

      <div className="grid gap-4 items-start lg:grid-cols-2">
        <Panel title="Last 14 days" icon={<Mail className="size-4" />}>
          {r.daily.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mail in the last 14 days.</p>
          ) : (
            <figure>
              <div className="flex h-32 items-end gap-1">
                {r.daily.map((d) => {
                  const c = d.counts;
                  const ok = handedOver(c) - c.bounced - c.complained + c.queued;
                  return (
                    <span key={d.date} title={`${d.date}: ${ok} sent, ${c.skipped} held back, ${problems(c)} problems`} className="flex h-full max-w-10 flex-1 flex-col justify-end">
                      {problems(c) > 0 && <span className="block rounded-t-md bg-danger/70" style={{ height: `${(problems(c) / maxDay) * 100}%` }} />}
                      {c.skipped > 0 && <span className={cn("block bg-warning/60", problems(c) ? "" : "rounded-t-md")} style={{ height: `${(c.skipped / maxDay) * 100}%` }} />}
                      <span className={cn("block bg-foreground/75", problems(c) || c.skipped ? "" : "rounded-t-md")} style={{ height: `${Math.max(2, (ok / maxDay) * 100)}%` }} />
                    </span>
                  );
                })}
              </div>
              <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
                {r.daily.map((d) => (
                  <span key={d.date} className="max-w-10 flex-1 text-center">
                    {d.date.slice(8)}
                  </span>
                ))}
              </div>
              <figcaption className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-foreground/75" /> sent</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning/60" /> held back</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-danger/70" /> bounced, complaint or failed</span>
              </figcaption>
            </figure>
          )}
        </Panel>

        <Panel title="By kind of mail" icon={<Mail className="size-4" />}>
          {r.templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mail in the last 30 days.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1.5 pr-3 font-medium">Template</th>
                    <th className="py-1.5 pr-3 text-right font-medium">Sent</th>
                    <th className="py-1.5 pr-3 text-right font-medium">Delivered</th>
                    <th className="py-1.5 pr-3 text-right font-medium">Held</th>
                    <th className="py-1.5 text-right font-medium">Problems</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {r.templates.map(({ template, counts: c }) => (
                    <tr key={template}>
                      <td className="py-1.5 pr-3 font-medium">{template}</td>
                      <td className="py-1.5 pr-3 text-right">{nf.format(handedOver(c))}</td>
                      <td className="py-1.5 pr-3 text-right">{pct(deliveryRate(c))}</td>
                      <td className="py-1.5 pr-3 text-right">{c.skipped ? nf.format(c.skipped) : "—"}</td>
                      <td className={cn("py-1.5 text-right", problems(c) && "font-semibold text-danger")}>{problems(c) ? nf.format(problems(c)) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Look up an address" icon={<Search className="size-4" />} className="lg:col-span-2">
          <form className="flex flex-wrap gap-2" action="">
            <input name="to" type="email" defaultValue={raw ?? ""} placeholder="member@example.com" className={cn(input, "max-w-sm flex-1")} />
            <button className={btnPrimary}>Look up</button>
          </form>
          {raw && !address && <p className="text-sm text-danger">That doesn&apos;t look like an e-mail address.</p>}
          {lookup && (
            <>
              {lookup.suppressed && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                  <span>
                    Suppressed ({lookup.suppressed.reason}): only sign-in mail is still tried.{lookup.suppressed.detail ? ` ${lookup.suppressed.detail}` : ""}
                  </span>
                  <UnsuppressButton email={address!} />
                </div>
              )}
              {lookup.rows.length === 0 ? <p className="text-sm text-muted-foreground">No mail to this address.</p> : <MailList rows={lookup.rows} />}
            </>
          )}
        </Panel>

        <Panel title="Recent problems" icon={<AlertTriangle className="size-4" />}>
          {r.problems.length === 0 ? <p className="text-sm text-muted-foreground">No failed, bounced or complained mail in 30 days.</p> : <MailList rows={r.problems} />}
        </Panel>

        <Panel title={`Suppressed addresses · ${nf.format(r.suppressedTotal)}`} icon={<Ban className="size-4" />}>
          <p className="text-xs text-muted-foreground">A permanent bounce or a spam complaint stops all but sign-in mail to the address. Allow it again only when the member says their inbox works.</p>
          {r.suppressed.length === 0 ? (
            <p className="text-sm text-muted-foreground">None.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {r.suppressed.map((s) => (
                <li key={s.email} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.reason} · {when(s.createdAt)}
                      {s.detail ? ` · ${s.detail.slice(0, 120)}` : ""}
                    </p>
                  </div>
                  <UnsuppressButton email={s.email} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
