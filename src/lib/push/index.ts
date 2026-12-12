import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { pushSubscriptions, users } from "@/lib/db/schema";
import { opsStore } from "@/lib/ops/store";

import { isPushEndpoint } from "./endpoint";
import { generateVapidKeys, pushRequest, type Subscription, type VapidKeys } from "./webpush";

/*
 * Browser push notifications. The VAPID key pair is made once and kept in the OpsStore Durable
 * Object (never in code or logs). Sending costs one outbound request per browser and is skipped
 * when the person has the site open (the live socket shows it instead; see lib/community/notify.ts).
 */

const SUBJECT = "https://nirdeshona.com";
const MAX_PER_USER = 10;
let cached: VapidKeys | null = null;

export async function vapidKeys(): Promise<VapidKeys> {
  if (cached) return cached;
  const store = opsStore();
  const have = await store.get<VapidKeys>("push.vapid");
  cached = have ?? (await store.putIfAbsent<VapidKeys>("push.vapid", await generateVapidKeys()));
  return cached;
}

export async function saveSubscription(userId: string, s: Subscription) {
  await db
    .insert(pushSubscriptions)
    .values({ userId, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId, p256dh: s.p256dh, auth: s.auth } });
  // Keep the newest few browsers per person.
  const rows = await db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId)).orderBy(desc(pushSubscriptions.createdAt));
  const extra = rows.slice(MAX_PER_USER).map((r) => r.id);
  if (extra.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, extra));
}

export async function removeSubscription(userId: string, endpoint: string) {
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

export type PushMessage = { title: string; body?: string | null; url?: string | null; tag?: string | null };

/** Send to every browser the person turned notifications on in. Best-effort; never throws. */
export async function sendPush(userId: string, m: PushMessage, opts: { urgency?: "high" | "normal" | "low" } = {}): Promise<number> {
  try {
    const subs = await db
      .select({ id: pushSubscriptions.id, endpoint: pushSubscriptions.endpoint, p256dh: pushSubscriptions.p256dh, auth: pushSubscriptions.auth, locale: users.locale })
      .from(pushSubscriptions)
      .innerJoin(users, eq(users.id, pushSubscriptions.userId))
      .where(eq(pushSubscriptions.userId, userId))
      .limit(MAX_PER_USER);
    if (!subs.length) return 0;
    const keys = await vapidKeys();
    // Links are locale-free ("/messages/…"); open them in the person's language.
    const lang = subs[0].locale === "en" ? "en" : "bn";
    const url = m.url && /^\/(?!bn\/|en\/)/.test(m.url) ? `/${lang}${m.url}` : (m.url ?? `/${lang}`);
    const payload = JSON.stringify({ title: m.title.slice(0, 120), body: (m.body ?? "").slice(0, 240), url, tag: m.tag ?? undefined });
    let sent = 0;
    const gone: string[] = [];
    await Promise.all(
      subs.map(async (s) => {
        // Rows saved before the allowlist existed are dropped instead of contacted.
        if (!isPushEndpoint(s.endpoint)) return void gone.push(s.id);
        try {
          const r = await pushRequest(s, payload, keys, SUBJECT, { urgency: opts.urgency, topic: m.tag ?? undefined });
          const res = await fetch(r.url, r.init);
          if (res.status === 404 || res.status === 410) gone.push(s.id);
          else if (res.ok) sent++;
          else console.warn("[push]", res.status, (await res.text()).slice(0, 120));
        } catch (err) {
          console.warn("[push]", err instanceof Error ? err.message : err);
        }
      }),
    );
    if (gone.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone));
    return sent;
  } catch (err) {
    console.warn("[push]", err instanceof Error ? err.message : err);
    return 0;
  }
}
