/** Pure price helpers shared by the pricing page, "My plan" and admin. */

export type PricedPlan = { priceBdt: number; compareBdt: number | null; interval: "free" | "month" | "year" | "lifetime"; intervalCount: number };

/** Months one purchase covers (null for free and lifetime plans). */
export function planMonths(p: Pick<PricedPlan, "interval" | "intervalCount">): number | null {
  if (p.interval === "month") return p.intervalCount;
  if (p.interval === "year") return p.intervalCount * 12;
  return null;
}

/** Days one purchase covers (null = no end). */
export function planDays(p: Pick<PricedPlan, "interval" | "intervalCount">): number | null {
  if (p.interval === "month") return p.intervalCount * 30;
  if (p.interval === "year") return p.intervalCount * 365;
  return null;
}

/** Price per month, rounded down to whole taka. */
export function perMonth(p: PricedPlan): number | null {
  const m = planMonths(p);
  return m && p.priceBdt ? Math.floor(p.priceBdt / m) : null;
}

/** The longest a plan may run: one year. Longer (and lifetime) plans can't be made or switched on. */
export const MAX_MONTHS = 12;
export const tooLong = (p: Pick<PricedPlan, "interval" | "intervalCount">): boolean => p.interval !== "free" && (planMonths(p) ?? Infinity) > MAX_MONTHS;

/**
 * Days added to a new plan for what is left of the old one: by what they are worth, not by count,
 * so a cheap long plan can't be turned into many days of a dearer one. A trial or a gift is worth nothing.
 */
export function carriedDays(left: { days: number; paidBdt: number; termDays: number }, next: PricedPlan): number {
  const nextDays = planDays(next);
  if (!nextDays || !next.priceBdt || left.days <= 0 || left.termDays <= 0 || left.paidBdt <= 0) return 0;
  const worth = (Math.min(left.days, left.termDays) / left.termDays) * left.paidBdt;
  return Math.floor(worth / (next.priceBdt / nextDays));
}

/** Percent saved against the struck-through price (0 when there is none). */
export function savedPercent(p: PricedPlan): number {
  if (!p.compareBdt || p.compareBdt <= p.priceBdt) return 0;
  return Math.round(((p.compareBdt - p.priceBdt) / p.compareBdt) * 100);
}

/** "/month", "/3 months", "/year", "/2 years" in the given labels. */
export function termLabel(p: Pick<PricedPlan, "interval" | "intervalCount">, L: { perMonth: string; perYear: string; perMonths: string; perYears: string; once: string }, n: (v: number) => string): string {
  if (p.interval === "month") return p.intervalCount === 1 ? L.perMonth : L.perMonths.replace("{n}", n(p.intervalCount));
  if (p.interval === "year") return p.intervalCount === 1 ? L.perYear : L.perYears.replace("{n}", n(p.intervalCount));
  if (p.interval === "lifetime") return ` ${L.once}`;
  return "";
}
