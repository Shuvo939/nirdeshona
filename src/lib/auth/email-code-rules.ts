/* E-mailed codes: how often one may be sent (used on the server; the browser only counts down what the server says). */

export const CODE_RESEND_SEC = 60;
export const CODES_PER_HOUR = 6;

export function waitLeft(sentAt: Date | null | undefined, now: number): number {
  if (!sentAt) return 0;
  return Math.min(CODE_RESEND_SEC, Math.max(0, Math.ceil(CODE_RESEND_SEC - (now - sentAt.getTime()) / 1000)));
}
