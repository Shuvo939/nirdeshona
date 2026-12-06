import { RESEND } from "@/lib/admin/pricing";

import type { EmailMessage } from "./types";

/*
 * Plan budget. Resend's free plan stops at 100 mails a day and 3,000 a month; after that every
 * mail fails — including the verification and code mails people need to sign in. So the last part
 * of each allowance is kept for "critical" mail: other mail (security notices, contact copies,
 * results) is skipped, logged as "skipped", once the reserve is reached. The plan comes from RESEND_PLAN (lib/email → emailPlan).
 */
export const EMAIL_RESERVE = { day: 20, month: 300 };

/** null = may send; otherwise why a non-critical mail is held back. */
export function budgetBlock(priority: EmailMessage["priority"], sent: { day: number; month: number }, plan: keyof typeof RESEND): string | null {
  if (priority === "critical") return null; // always tried: sign-in depends on it
  const limits = RESEND[plan];
  if (Number.isFinite(limits.day) && sent.day >= limits.day - EMAIL_RESERVE.day) return `daily e-mail budget kept for sign-in mail (${sent.day}/${limits.day})`;
  if (sent.month >= limits.month - EMAIL_RESERVE.month) return `monthly e-mail budget kept for sign-in mail (${sent.month}/${limits.month})`;
  return null;
}

