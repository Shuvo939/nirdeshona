/*
 * Plan allowances and list prices used by /admin/usage (checked Dec 2026 — update here when a vendor
 * changes its price list). Pure functions, so the cost estimate is unit-tested.
 * Figures are estimates: the vendor's own invoice is the truth (taxes, credits and rounding differ).
 */

export type PlanId = "free" | "paid" | "launch" | "scale" | "business" | "pro" | "unknown";

export const NEON = {
  free: { cuHours: 100, storageBytes: 1024 ** 3, transferBytes: 5 * 1024 ** 3, maxCu: 2 },
  launch: { cuHour: 0.106, storageGbMonth: 0.35, restoreGbMonth: 0.2, transferIncludedBytes: 500 * 1e9, transferPerGb: 0.09, maxCu: 16 },
  scale: { cuHour: 0.222, storageGbMonth: 0.35, restoreGbMonth: 0.2, transferIncludedBytes: 1000 * 1e9, transferPerGb: 0.09, maxCu: 56 },
} as const;

export const CLOUDFLARE = {
  free: { requestsPerDay: 100_000, cpuMsPerRequest: 10 },
  paid: {
    base: 5,
    requests: { included: 10_000_000, perMillion: 0.3 },
    cpuMs: { included: 30_000_000, perMillion: 0.02 },
    doRequests: { included: 1_000_000, perMillion: 0.15 },
    doGbSeconds: { included: 400_000, perMillion: 12.5 },
    doStorageGb: { included: 5, perGbMonth: 0.2 },
    queueOps: { included: 1_000_000, perMillion: 0.4 },
  },
  r2: { storageGb: { included: 10, perGbMonth: 0.015 }, classA: { included: 1_000_000, perMillion: 4.5 }, classB: { included: 10_000_000, perMillion: 0.36 } },
} as const;

export const RESEND = {
  free: { month: 3000, day: 100, price: 0 },
  pro: { month: 50_000, day: Infinity, price: 20 },
  scale: { month: 100_000, day: Infinity, price: 90 },
} as const;

export type CostLine = { label: string; usage: string; amount: number };

const GB = 1e9;
const over = (used: number, included: number) => Math.max(0, used - included);
const round = (n: number) => Math.round(n * 100) / 100;

/** "launch_v3" → "launch", "free_v2" → "free", … */
export function neonPlan(subscription: string | null | undefined): PlanId {
  const s = (subscription ?? "").toLowerCase();
  if (s.startsWith("free")) return "free";
  if (s.startsWith("launch")) return "launch";
  if (s.startsWith("scale")) return "scale";
  if (s.startsWith("business") || s.startsWith("enterprise")) return "business";
  return s ? "unknown" : "unknown";
}

export type NeonMetrics = {
  cuSeconds: number;
  rootByteMonths: number;
  childByteMonths: number;
  restoreByteMonths: number;
  transferBytes: number;
};

export function neonCost(plan: PlanId, m: NeonMetrics): CostLine[] {
  if (plan !== "launch" && plan !== "scale") return [];
  const p = NEON[plan];
  const cuHours = m.cuSeconds / 3600;
  return [
    { label: "Compute", usage: `${cuHours.toFixed(2)} CU-h × $${p.cuHour}`, amount: round(cuHours * p.cuHour) },
    { label: "Storage", usage: `${(m.rootByteMonths / GB + m.childByteMonths / GB).toFixed(4)} GB-month × $${p.storageGbMonth}`, amount: round(((m.rootByteMonths + m.childByteMonths) / GB) * p.storageGbMonth) },
    { label: "Instant restore", usage: `${(m.restoreByteMonths / GB).toFixed(4)} GB-month × $${p.restoreGbMonth}`, amount: round((m.restoreByteMonths / GB) * p.restoreGbMonth) },
    {
      label: "Data transfer",
      usage: `${(m.transferBytes / GB).toFixed(2)} GB (${p.transferIncludedBytes / GB} GB included)`,
      amount: round((over(m.transferBytes, p.transferIncludedBytes) / GB) * p.transferPerGb),
    },
  ];
}

export type CloudflareTotals = {
  requests: number;
  cpuMs: number | null;
  doRequests: number | null;
  doActiveSeconds: number | null;
  doStoredBytes: number | null;
  queueOps: number | null;
  r2Bytes: number;
  r2ClassA: number;
  r2ClassB: number;
};

/** Month-to-date Cloudflare bill. Unknown (null) metrics are shown but not charged. */
export function cloudflareCost(plan: PlanId, t: CloudflareTotals): CostLine[] {
  const nf = new Intl.NumberFormat("en");
  const r2 = CLOUDFLARE.r2;
  const r2Lines: CostLine[] = [
    { label: "R2 storage", usage: `${(t.r2Bytes / GB).toFixed(2)} GB-month (${r2.storageGb.included} GB free)`, amount: round((over(t.r2Bytes / GB, r2.storageGb.included)) * r2.storageGb.perGbMonth) },
    { label: "R2 writes", usage: `${nf.format(t.r2ClassA)} (1M free)`, amount: round((over(t.r2ClassA, r2.classA.included) / 1e6) * r2.classA.perMillion) },
    { label: "R2 reads", usage: `${nf.format(t.r2ClassB)} (10M free)`, amount: round((over(t.r2ClassB, r2.classB.included) / 1e6) * r2.classB.perMillion) },
  ];
  if (plan !== "paid") return [{ label: "Workers Free", usage: `${nf.format(t.requests)} requests`, amount: 0 }, ...r2Lines];
  const p = CLOUDFLARE.paid;
  const line = (label: string, used: number | null, inc: { included: number; perMillion: number }, unit: string): CostLine => ({
    label,
    usage: used == null ? "not available" : `${nf.format(Math.round(used))} ${unit} (${nf.format(inc.included)} included)`,
    amount: used == null ? 0 : round((over(used, inc.included) / 1e6) * inc.perMillion),
  });
  const gbSeconds = t.doActiveSeconds == null ? null : t.doActiveSeconds * 0.128;
  return [
    { label: "Workers Paid", usage: "monthly base", amount: p.base },
    line("Requests", t.requests, p.requests, "req"),
    line("CPU time", t.cpuMs, p.cpuMs, "ms"),
    line("Durable Objects requests", t.doRequests, p.doRequests, "req"),
    line("Durable Objects duration", gbSeconds, p.doGbSeconds, "GB-s"),
    {
      label: "Durable Objects storage",
      usage: t.doStoredBytes == null ? "not available" : `${(t.doStoredBytes / GB).toFixed(3)} GB (5 GB included)`,
      amount: t.doStoredBytes == null ? 0 : round(over(t.doStoredBytes / GB, p.doStorageGb.included) * p.doStorageGb.perGbMonth),
    },
    line("Queues operations", t.queueOps, p.queueOps, "ops"),
    ...r2Lines,
  ];
}

export const total = (lines: CostLine[]) => round(lines.reduce((s, l) => s + l.amount, 0));

/**
 * Neon bill at the end of the period: what is billed so far, plus the remaining hours at the last
 * 24 hours' compute pace, today's storage size, and transfer/history at their pace so far.
 */
export function neonProjection(
  plan: PlanId,
  m: NeonMetrics & { cuHoursLast24h: number; hoursCovered: number },
  storageBytes: number,
  elapsedHours: number,
  remainingHours: number,
): number {
  if (plan !== "launch" && plan !== "scale") return 0;
  const cuPerHour = m.cuHoursLast24h / Math.max(1, m.hoursCovered);
  const grow = remainingHours / Math.max(1, elapsedHours);
  return total(
    neonCost(plan, {
      cuSeconds: m.cuSeconds + cuPerHour * remainingHours * 3600,
      rootByteMonths: m.rootByteMonths + (storageBytes * remainingHours) / 730,
      childByteMonths: m.childByteMonths * (1 + grow),
      restoreByteMonths: m.restoreByteMonths * (1 + grow),
      transferBytes: m.transferBytes * (1 + grow),
    }),
  );
}

/** Month-to-date Cloudflare usage scaled to the whole month (the $5 base is not scaled). */
export function scaleTotals(t: CloudflareTotals, factor: number): CloudflareTotals {
  const s = (v: number | null) => (v == null ? null : v * factor);
  return {
    requests: t.requests * factor,
    cpuMs: s(t.cpuMs),
    doRequests: s(t.doRequests),
    doActiveSeconds: s(t.doActiveSeconds),
    doStoredBytes: t.doStoredBytes,
    queueOps: s(t.queueOps),
    r2Bytes: t.r2Bytes,
    r2ClassA: t.r2ClassA * factor,
    r2ClassB: t.r2ClassB * factor,
  };
}

/*
 * AI list prices per million tokens (paid tiers, Dec 2026). The free tiers in use cost nothing until
 * their limits; these show what the same traffic would cost on a paid key.
 */
export const AI_PRICES: Record<string, { input: number; output: number; free: string }> = {
  gemini: { input: 0.1, output: 0.4, free: "Free tier: daily request limit per model" },
  deepseek: { input: 0.28, output: 0.42, free: "Pay as you go (prepaid balance)" },
  groq: { input: 0.15, output: 0.6, free: "Free tier: per-minute and daily limits" },
  "workers-ai": { input: 0, output: 0, free: "10,000 neurons a day free" },
};

export function aiCost(provider: string, inputTokens: number, outputTokens: number): number {
  const p = AI_PRICES[provider];
  if (!p) return 0;
  return (inputTokens / 1e6) * p.input + (outputTokens / 1e6) * p.output;
}

/** bytes = size now; peakBytes = this month's highest; monthBytes = the billed GB-month average (each day's peak, today's size for the rest of the month). */
export type R2Bucket = { bucket: string; bytes: number; peakBytes: number; monthBytes: number; objects: number };

export type R2Sample = { max: { payloadSize: number; metadataSize: number; objectCount: number }; dimensions: { bucketName: string; date?: string } };

/**
 * Per bucket: the size now (newest sample, newest first in `latest`), this month's peak, and the
 * GB-month R2 bills: the average of each day's peak, with today's size assumed for the days left.
 */
export function r2Buckets(daily: R2Sample[], latest: R2Sample[], now: Date): R2Bucket[] {
  const size = (s: R2Sample) => s.max.payloadSize + s.max.metadataSize;
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  const names = [...new Set([...daily, ...latest].map((s) => s.dimensions.bucketName))];
  return names.map((bucket) => {
    const days = daily.filter((s) => s.dimensions.bucketName === bucket);
    const last = latest.find((s) => s.dimensions.bucketName === bucket);
    const today = now.toISOString().slice(0, 10);
    const lastDay = days.find((d) => d.dimensions.date === today) ?? days.sort((a, b) => (b.dimensions.date ?? "").localeCompare(a.dimensions.date ?? ""))[0];
    const bytes = last ? size(last) : lastDay ? size(lastDay) : 0;
    const peakBytes = Math.max(bytes, ...days.map(size));
    const left = Math.max(0, daysInMonth - days.length);
    const monthBytes = (days.reduce((t, d) => t + size(d), 0) + bytes * left) / daysInMonth;
    return { bucket, bytes, peakBytes, monthBytes, objects: last?.max.objectCount ?? lastDay?.max.objectCount ?? 0 };
  });
}
