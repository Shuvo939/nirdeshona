import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { json, sameOrigin } from "@/lib/http";
import { removeSubscription, saveSubscription, vapidKeys } from "@/lib/push";
import { isPushEndpoint } from "@/lib/push/endpoint";

/*
 * Browser push: GET the public key, POST a subscription, DELETE it (turned off in this browser).
 */

const Sub = z.object({
  endpoint: z.url().max(1000).refine(isPushEndpoint, "not a browser push service"),
  keys: z.object({ p256dh: z.string().min(40).max(200), auth: z.string().min(8).max(100) }),
});

export async function GET() {
  const keys = await vapidKeys().catch(() => null);
  const res = json({ key: keys?.publicKey ?? null });
  res.headers.set("cache-control", "public, max-age=3600");
  return res;
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const me = await getSessionUserId();
  if (!me) return json({ error: "login" }, 401);
  const p = Sub.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  await saveSubscription(me, { endpoint: p.data.endpoint, p256dh: p.data.keys.p256dh, auth: p.data.keys.auth });
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const me = await getSessionUserId();
  if (!me) return json({ error: "login" }, 401);
  const p = z.object({ endpoint: z.string().max(1000) }).safeParse(await req.json().catch(() => null));
  if (p.success) await removeSubscription(me, p.data.endpoint);
  return json({ ok: true });
}
