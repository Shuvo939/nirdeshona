import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { emailLog } from "@/lib/db/schema";
import { bindings, env } from "@/lib/env";

import { renderEmail } from "./template";
import { resendProvider } from "./resend";
import type { EmailMessage, EmailProvider } from "./types";

export type { EmailMessage } from "./types";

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

/** Send now (used by the email queue consumer and for critical mail when no queue exists). */
export async function sendEmail(msg: EmailMessage): Promise<{ ok: boolean; provider?: string; error?: string }> {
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

  const { html, text } = renderEmail(msg, env("NEXT_PUBLIC_SITE_URL") ?? undefined);
  let lastError = "";
  for (const p of list) {
    try {
      await p.send({ to: msg.to, subject: msg.subject, html, text, idempotencyKey: key });
      await db.update(emailLog).set({ status: "sent", provider: p.name, sentAt: new Date(), error: null }).where(eq(emailLog.idempotencyKey, key));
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
