import "server-only";

import { count, eq, gte } from "drizzle-orm";

import { db } from "@/lib/db";
import { emailLog, emailSuppressions } from "@/lib/db/schema";
import { bindings, env } from "@/lib/env";

import { budgetBlock } from "./budget";
import { renderEmail } from "./template";
import { resendProvider } from "./resend";
import type { EmailMessage, EmailProvider } from "./types";

export type { EmailMessage } from "./types";
export { budgetBlock, EMAIL_RESERVE } from "./budget";

/*
 * Email service. Business code calls sendEmail() / queueEmail() only — never a provider directly.
 * Providers are tried in order (EMAIL_PROVIDERS, default "resend"); the first that is
 * configured and succeeds wins. email_log.idempotency_key stops a failover from sending twice.
 */

// One provider for now; another (e.g. AWS SES) is added here as one more file.
const ALL: Record<string, EmailProvider> = { resend: resendProvider };

function providers(): EmailProvider[] {
  const order = (env("EMAIL_PROVIDERS") ?? "resend").split(",").map((s) => s.trim());
  return order.map((n) => ALL[n]).filter((p): p is EmailProvider => !!p && p.configured());
}

/** At least one e-mail provider has its key (codes and links can actually be delivered). */
export const emailConfigured = () => providers().length > 0;

/** RESEND_PLAN = free | pro | scale (Resend has no plan API). */
export function emailPlan(): "free" | "pro" | "scale" {
  const v = (env("RESEND_PLAN") ?? "free").toLowerCase();
  return v === "pro" || v === "scale" ? v : "free";
}

/** Mails sent (sentAt is set; later delivered / bounced too) in the last 24 hours and since the 1st of the month (UTC). */
export async function emailsSent() {
  const now = Date.now();
  const day = new Date(now - 24 * 3_600_000);
  const month = new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), 1));
  const [[d], [m]] = await Promise.all([
    db.select({ n: count() }).from(emailLog).where(gte(emailLog.sentAt, day)),
    db.select({ n: count() }).from(emailLog).where(gte(emailLog.sentAt, month)),
  ]);
  return { day: d?.n ?? 0, month: m?.n ?? 0 };
}

/** Send now (used by the email queue consumer and for critical mail when no queue exists). */
export async function sendEmail(msg: EmailMessage): Promise<{ ok: boolean; provider?: string; error?: string; skipped?: boolean }> {
  const key = msg.idempotencyKey ?? crypto.randomUUID();
  const inserted = await db
    .insert(emailLog)
    .values({ idempotencyKey: key, to: msg.to, template: msg.template ?? "generic" })
    .onConflictDoNothing()
    .returning({ id: emailLog.id });
  if (inserted.length === 0) {
    const [row] = await db.select({ status: emailLog.status }).from(emailLog).where(eq(emailLog.idempotencyKey, key));
    if (row?.status === "sent") return { ok: true };
  }

  const list = providers();
  if (list.length === 0) {
    console.warn(`[email] no provider configured; would send "${msg.subject}" to ${msg.to}`);
    await db.update(emailLog).set({ status: "failed", error: "no provider configured" }).where(eq(emailLog.idempotencyKey, key));
    return { ok: false, error: "no provider configured" };
  }

  // Bounced or complained addresses: only sign-in mail is still tried (it is the only way back in).
  if (msg.priority !== "critical") {
    const [sup] = await db.select({ reason: emailSuppressions.reason }).from(emailSuppressions).where(eq(emailSuppressions.email, msg.to.toLowerCase())).catch(() => []);
    if (sup) {
      await db.update(emailLog).set({ status: "skipped", error: `suppressed: ${sup.reason}` }).where(eq(emailLog.idempotencyKey, key));
      return { ok: false, skipped: true, error: `suppressed: ${sup.reason}` };
    }
  }

  const blocked = budgetBlock(msg.priority, await emailsSent().catch(() => ({ day: 0, month: 0 })), emailPlan());
  if (blocked) {
    console.warn(`[email] skipped ${msg.template ?? "generic"}: ${blocked}`);
    await db.update(emailLog).set({ status: "skipped", error: blocked }).where(eq(emailLog.idempotencyKey, key));
    return { ok: false, skipped: true, error: blocked };
  }

  const { html, text } = renderEmail(msg, env("NEXT_PUBLIC_SITE_URL") ?? undefined);
  // RFC 8058 one-click unsubscribe (Gmail and Yahoo require it for bulk mail).
  const headers = msg.unsubscribeUrl ? { "List-Unsubscribe": `<${msg.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined;
  let lastError = "";
  for (const p of list) {
    try {
      const id = await p.send({ to: msg.to, subject: msg.subject, html, text, idempotencyKey: key, headers });
      await db
        .update(emailLog)
        .set({ status: "sent", provider: p.name, providerId: id || null, sentAt: new Date(), error: null })
        .where(eq(emailLog.idempotencyKey, key));
      return { ok: true, provider: p.name };
    } catch (err) {
      lastError = `${p.name}: ${err instanceof Error ? err.message : String(err)}`;
      console.warn(`[email] ${lastError}`);
    }
  }
  await db.update(emailLog).set({ status: "failed", error: lastError.slice(0, 500) }).where(eq(emailLog.idempotencyKey, key));
  return { ok: false, error: lastError };
}

/**
 * Queue for background delivery. Critical mail (verification, password reset) is sent
 * right away so a slow queue never blocks sign-in.
 */
export async function queueEmail(msg: EmailMessage): Promise<void> {
  const withKey = { ...msg, idempotencyKey: msg.idempotencyKey ?? crypto.randomUUID() };
  const queue = bindings().EMAIL_QUEUE;
  if (msg.priority === "critical" || !queue) {
    await sendEmail(withKey);
    return;
  }
  await queue.send(withKey);
}
