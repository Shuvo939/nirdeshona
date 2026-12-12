import "server-only";

import { env } from "@/lib/env";

/*
 * Ticket for the live WebSocket (/api/live, handled in cf-worker-entry.mjs, which checks it the
 * same way): "<exp>.<sig>.<userId>", sig = base64url HMAC-SHA256("live-ticket:" + AUTH_SECRET, "<exp>.<userId>").
 * The key is derived per purpose, like the captcha's and the unsubscribe links', so a ticket can never
 * be confused with another signature made from AUTH_SECRET.
 */
const TTL_MS = 5 * 60_000;
const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export async function liveTicket(userId: string, now = Date.now()): Promise<string | null> {
  const secret = env("AUTH_SECRET");
  if (!secret) return null;
  const exp = String(now + TTL_MS);
  const key = await crypto.subtle.importKey("raw", enc.encode(`live-ticket:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = b64url(await crypto.subtle.sign("HMAC", key, enc.encode(`${exp}.${userId}`)));
  return `${exp}.${sig}.${userId}`;
}
