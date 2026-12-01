import "server-only";

import { lt } from "drizzle-orm";

import { db } from "@/lib/db";
import { usedTokens } from "@/lib/db/schema";
import { env } from "@/lib/env";

/*
 * Our own captcha: an easy sum drawn as SVG. The token carries a nonce, issue time and
 * expiry, signed (HMAC-SHA256) together with the answer — so the server stores nothing
 * until a token is used, and each token works once (used_tokens).
 * Rules: valid 10 minutes, not before 1.5 seconds (bots answer instantly).
 */

const TTL_MS = 10 * 60_000;
const MIN_AGE_MS = 1500;

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function sign(payload: string, answer: number): Promise<string> {
  const secret = env("AUTH_SECRET") ?? "dev-only-secret";
  const key = await crypto.subtle.importKey("raw", enc.encode(`captcha:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(`${payload}|${answer}`)));
}

function randInt(min: number, max: number) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return min + (a[0] % (max - min + 1));
}

function svgFor(text: string): string {
  const chars = [...text];
  const glyphs = chars
    .map((ch, i) => {
      const x = 14 + i * 17;
      const y = 30 + randInt(-3, 3);
      const r = randInt(-12, 12);
      return `<text x="${x}" y="${y}" transform="rotate(${r} ${x} ${y})" font-size="24" font-family="monospace" font-weight="700" fill="#0a3f3c">${ch}</text>`;
    })
    .join("");
  const lines = Array.from({ length: 4 }, () => {
    const c = ["#c8922f", "#2f8f87", "#9ca3af"][randInt(0, 2)];
    return `<line x1="${randInt(0, 40)}" y1="${randInt(5, 40)}" x2="${randInt(80, 140)}" y2="${randInt(5, 40)}" stroke="${c}" stroke-width="1.5" opacity="0.6"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${24 + chars.length * 17}" height="44" viewBox="0 0 ${24 + chars.length * 17} 44"><rect width="100%" height="100%" rx="10" fill="#f6ead2"/>${lines}${glyphs}</svg>`;
}

export async function createCaptcha(): Promise<{ token: string; svg: string }> {
  let a = randInt(2, 12);
  let b = randInt(1, 9);
  const minus = randInt(0, 2) === 0 && a > b;
  if (!minus && a + b > 20) [a, b] = [a - 3, b];
  const answer = minus ? a - b : a + b;
  const now = Date.now();
  const payload = b64url(enc.encode(JSON.stringify({ n: crypto.randomUUID(), i: now, e: now + TTL_MS })));
  const token = `${payload}.${await sign(payload, answer)}`;
  return { token, svg: svgFor(`${a}${minus ? "−" : "+"}${b}=?`) };
}

export async function verifyCaptcha(token: string | null | undefined, answerRaw: string | null | undefined): Promise<boolean> {
  if (!token || !answerRaw) return false;
  const answer = Number(String(answerRaw).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).trim());
  if (!Number.isInteger(answer)) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  if ((await sign(payload, answer)) !== sig) return false;
  let data: { n: string; i: number; e: number };
  try {
    data = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return false;
  }
  const now = Date.now();
  if (now > data.e || now - data.i < MIN_AGE_MS) return false;
  const inserted = await db.insert(usedTokens).values({ nonce: data.n, expiresAt: new Date(data.e) }).onConflictDoNothing().returning();
  return inserted.length === 1;
}

export async function purgeUsedTokens() {
  await db.delete(usedTokens).where(lt(usedTokens.expiresAt, new Date()));
}
