/*
 * Unsubscribe links carry the user id and an HMAC of it, so one click works without signing in
 * and nobody can unsubscribe someone else. `scope` is a notification kind, "digest", "reminders" or "all".
 */

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export async function unsubToken(userId: string, scope: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(`unsub:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(`${userId}|${scope}`))).slice(0, 32);
}

export async function checkUnsubToken(userId: string, scope: string, token: string, secret: string): Promise<boolean> {
  const want = await unsubToken(userId, scope, secret);
  if (want.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}

export const UNSUB_SCOPES = ["comment_reply", "result_ready", "message", "system", "digest", "reminders", "all"] as const;
export type UnsubScope = (typeof UNSUB_SCOPES)[number];
export const isUnsubScope = (s: string): s is UnsubScope => (UNSUB_SCOPES as readonly string[]).includes(s);
