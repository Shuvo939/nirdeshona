import { Mail } from "@/components/icons";

import { RESEND } from "@/lib/admin/pricing";
import { appUsage, resendPlan } from "@/lib/admin/usage";
import { EMAIL_RESERVE } from "@/lib/email";

import { Card, Meter, nf, PLAN_LABEL } from "./parts";

/** E-mail: Resend allowance, held-back and failed mail, templates. */
export async function EmailTab() {
  const app = await appUsage();
  const resend = resendPlan();
  const now = new Date();
  const day = now.getUTCDate();
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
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

    </div>
  );
}
