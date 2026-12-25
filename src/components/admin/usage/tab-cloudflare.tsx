import { Cloud, Layers } from "@/components/icons";

import { cloudflareBillOf } from "@/lib/admin/bill";
import { CLOUDFLARE } from "@/lib/admin/pricing";
import { cloudflareUsage } from "@/lib/admin/usage";

import { TrafficPanel } from "./traffic";
import { VitalsPanel } from "./vitals";
import { Bars, bytes, Card, CostTable, Meter, nf, PLAN_LABEL, Stat } from "./parts";

/** Cloudflare: Worker requests, CPU, errors, Durable Objects, Queues and R2. */
export async function CloudflareTab() {
  const cf = await cloudflareUsage();
  const now = new Date();
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const monthEnd = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  const monthFactor = (monthEnd - monthStart) / Math.max(3_600_000, now.getTime() - monthStart);
  const cfBill = cf.ok ? cloudflareBillOf(cf.data, monthFactor) : null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <TrafficPanel />
      <VitalsPanel />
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
                <div key={b.bucket}>
                  <Meter label={`${b.bucket} · ${nf.format(b.objects)} files · now`} used={b.bytes} limit={CLOUDFLARE.r2.storageGb.included * 1e9} format={bytes} />
                  {b.peakBytes > b.bytes * 1.2 && b.peakBytes > 1e8 && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Peak this month {bytes(b.peakBytes)} · billed average {bytes(b.monthBytes)}
                    </p>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                R2 bills the month&apos;s average of each day&apos;s peak, so a clean-up lowers the bill gradually; the size now is what is stored today.
              </p>
              <p className="text-xs text-muted-foreground">
                R2 operations this month: {nf.format(c.r2Ops.classA)} writes (1M free) · {nf.format(c.r2Ops.classB)} reads (10M free). R2 has no egress fees.
              </p>
            </>
          )}
        </Card>

    </div>
  );
}
