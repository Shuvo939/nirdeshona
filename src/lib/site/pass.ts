/*
 * The cookie that gets a chosen account through a closed site, checked by cf-worker-entry.mjs
 * without the database: "<userId>.<role>.<expires unix s>.<HMAC-SHA256 base64url>", keyed with
 * AUTH_SECRET over "site-pass.<userId>.<role>.<expires>". The Worker then checks the role or id
 * against the current allow list, so removing someone takes effect at once.
 */
import type { Role } from "@/lib/auth/roles";

export const PASS_DAYS = 30;

const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function sign(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`site-pass.${payload}`)));
}

export async function makePass(secret: string, user: { id: string; role: Role }, now = Date.now()): Promise<string> {
  const payload = `${user.id}.${user.role}.${Math.floor(now / 1000) + PASS_DAYS * 86_400}`;
  return `${payload}.${await sign(secret, payload)}`;
}

/** The account in a pass, or null when it is forged, malformed or expired. */
export async function readPass(secret: string, value: string, now = Date.now()): Promise<{ id: string; role: string } | null> {
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [id, role, exp, sig] = parts;
  if (!id || !role || !(Number(exp) * 1000 > now)) return null;
  return (await sign(secret, `${id}.${role}.${exp}`)) === sig ? { id, role } : null;
}
