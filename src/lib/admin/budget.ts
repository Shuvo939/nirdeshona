/*
 * Monthly infrastructure budget (decision of 8 Dec 2026): Neon, Cloudflare and Resend together.
 * A warning at $75 and a review at $100 — never a hard cap, which would slow the site on an exam day.
 * AI APIs, the domain and the payment gateway are outside this budget.
 */
export const BUDGET = { alertUsd: 75, reviewUsd: 100 } as const;

export type BudgetAlert = { tone: "danger" | "warn"; text: string };

/** An alert for the projected monthly bill, or null while it's under the warning line. */
export function budgetAlert(projectedUsd: number, b: { alertUsd: number; reviewUsd: number } = BUDGET): BudgetAlert | null {
  if (!Number.isFinite(projectedUsd)) return null;
  const p = `$${projectedUsd.toFixed(2)}`;
  if (projectedUsd >= b.reviewUsd) return { tone: "danger", text: `This month is heading for ${p}, past the $${b.reviewUsd} review line: check the Database and Cloudflare tabs for what grew.` };
  if (projectedUsd >= b.alertUsd) return { tone: "warn", text: `This month is heading for ${p}, past the $${b.alertUsd} warning line (review at $${b.reviewUsd}).` };
  return null;
}
