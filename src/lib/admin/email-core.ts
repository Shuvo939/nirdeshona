/* Pure helpers for the e-mail delivery page (tested). */

export const EMAIL_STATUSES = ["queued", "sent", "delivered", "bounced", "complained", "failed", "skipped"] as const;
export type EmailStatus = (typeof EMAIL_STATUSES)[number];
export type StatusCounts = Record<EmailStatus, number>;

export const emptyCounts = (): StatusCounts => Object.fromEntries(EMAIL_STATUSES.map((s) => [s, 0])) as StatusCounts;

/** Rows of { status, n } → counts per known status (unknown statuses are ignored). */
export function toCounts(rows: { status: string; n: number }[]): StatusCounts {
  const out = emptyCounts();
  for (const r of rows) if ((EMAIL_STATUSES as readonly string[]).includes(r.status)) out[r.status as EmailStatus] += Number(r.n) || 0;
  return out;
}

/** Mail handed to the provider (whatever happened after). */
export const handedOver = (c: StatusCounts) => c.sent + c.delivered + c.bounced + c.complained;

/**
 * Of the mail the provider reported on (delivered, bounced or complained), the share delivered.
 * Mail without a report yet (or sent before delivery reports were set up) is left out; null when none.
 */
export function deliveryRate(c: StatusCounts): number | null {
  const reported = c.delivered + c.bounced + c.complained;
  return reported ? c.delivered / reported : null;
}

/** Bounce + complaint share of handed-over mail; providers start to worry above ~4% and ~0.1%. */
export function problemRate(c: StatusCounts): number | null {
  const total = handedOver(c);
  return total ? (c.bounced + c.complained) / total : null;
}

/** A looks-like-an-address check for the lookup box (lower-cased, trimmed). */
export function normalEmail(s: string | undefined): string | null {
  const v = (s ?? "").trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/.test(v) ? v : null;
}
