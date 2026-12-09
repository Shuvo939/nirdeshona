import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { emailLog, emailSuppressions } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { classify, verifySvix, type ResendEvent } from "@/lib/email/webhook";
import { json } from "@/lib/http";

/*
 * Resend → delivery tracking (Step 9). Set RESEND_WEBHOOK_SECRET (wrangler secret) and point a
 * Resend webhook at /api/webhooks/resend with email.delivered, email.bounced and email.complained.
 * Permanent bounces and complaints add the address to email_suppressions (lib/email skips it).
 */
export async function POST(req: Request) {
  const secret = env("RESEND_WEBHOOK_SECRET");
  if (!secret) return json({ error: "not configured" }, 503);
  const body = await req.text();
  const ok = await verifySvix(secret, { id: req.headers.get("svix-id"), timestamp: req.headers.get("svix-timestamp"), signature: req.headers.get("svix-signature") }, body);
  if (!ok) return json({ error: "bad signature" }, 401);

  let ev: ResendEvent;
  try {
    ev = JSON.parse(body) as ResendEvent;
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const { status, suppress } = classify(ev);
  const id = ev.data?.email_id;
  if (status && id) {
    const detail = ev.data?.bounce?.message?.slice(0, 300) ?? null;
    await db.update(emailLog).set(status === "delivered" ? { status } : { status, error: detail ?? status }).where(eq(emailLog.providerId, id));
  }
  if (suppress) {
    for (const to of ev.data?.to ?? []) {
      await db
        .insert(emailSuppressions)
        .values({ email: to.toLowerCase(), reason: status ?? "bounced", detail: ev.data?.bounce?.message?.slice(0, 300) ?? null })
        .onConflictDoNothing();
    }
  }
  return json({ ok: true });
}
