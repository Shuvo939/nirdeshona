import { cloudflareCost, type CostLine, neonCost, neonProjection, scaleTotals, total } from "./pricing";
import type { CloudflareUsage, NeonUsage } from "./usage";

/* Bill estimates from usage figures (used by /admin/usage and the database autopilot). */

export function neonBillOf(n: NeonUsage, now: Date) {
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
    hours: [],
    days: [],
    hoursCovered: Math.min(elapsed, 24 * 30),
  };
  const lines = neonCost(n.plan.id, m);
  return { soFar: total(lines), projected: neonProjection(n.plan.id, m, n.storageBytes, elapsed, remaining), lines, estimated: !n.billed };
}

export function cloudflareBillOf(c: CloudflareUsage, factor: number) {
  const totals = {
    requests: c.account.requests ?? c.requests,
    cpuMs: c.account.cpuMs,
    doRequests: c.account.doRequests,
    doActiveSeconds: c.account.doActiveSeconds,
    doStoredBytes: c.account.doStoredBytes,
    queueOps: c.account.queueOps,
    // R2 bills the month's average of daily peaks (GB-month), not today's size.
    r2Bytes: c.r2.reduce((s, b) => s + b.monthBytes, 0),
    r2ClassA: c.r2Ops.classA,
    r2ClassB: c.r2Ops.classB,
  };
  const lines = cloudflareCost(c.plan.id, totals);
  return { soFar: total(lines), projected: total(cloudflareCost(c.plan.id, scaleTotals(totals, factor))), lines };
}

