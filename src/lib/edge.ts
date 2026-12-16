import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

import { hasSessionCookie } from "@/lib/auth/cookies";

/*
 * Cloudflare-only helpers (Workers Paid). Each one degrades to "do nothing" outside Workers
 * (next dev, next start, tests), so the app behaves the same — just without the edge savings.
 *
 * - Rate limits: stop floods before they reach the database (Neon wakes up for every query).
 * - Guest cache: logged-out readers share one cached copy of public JSON for a short time.
 */

type Limiter = { limit(opts: { key: string }): Promise<{ success: boolean }> };
type EdgeEnv = { RL_STRICT?: Limiter; RL_NORMAL?: Limiter; RL_BULK?: Limiter };

function cfEnv(): EdgeEnv {
  try {
    return getCloudflareContext().env as unknown as EdgeEnv;
  } catch {
    return {};
  }
}

/** The visitor's IP as Cloudflare saw it. */
export function ipOf(req: Request | Headers): string {
  const h = req instanceof Headers ? req : req.headers;
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * true = over the limit (answer 429). "strict" is 20 per minute (per account or per address+email:
 * sign-in, codes, reports), "normal" 60 per minute (uploads, comments, username checks), "bulk"
 * 300 per minute per IP — for keys many real people share (Bangladeshi mobile carriers put many
 * phones behind one IP; a school lab is one IP). Counted per Cloudflare location and approximate:
 * a guard against floods, not exact accounting.
 */
export async function rateLimited(kind: "strict" | "normal" | "bulk", key: string): Promise<boolean> {
  const e = cfEnv();
  const limiter = kind === "strict" ? e.RL_STRICT : kind === "normal" ? e.RL_NORMAL : e.RL_BULK;
  if (!limiter) return false;
  try {
    const { success } = await limiter.limit({ key });
    return !success;
  } catch {
    return false; // never lock people out because the limiter itself failed
  }
}

export function tooMany(): Response {
  return Response.json({ error: "rate_limited", message: "Too many requests — please wait a minute." }, { status: 429, headers: { "retry-after": "60" } });
}

type EdgeCache = { match(req: Request): Promise<Response | undefined>; put(req: Request, res: Response): Promise<void>; delete(req: Request): Promise<boolean> };

function edgeCache(): EdgeCache | null {
  const c = (globalThis as { caches?: { default?: EdgeCache } }).caches?.default;
  return c ?? null;
}

function signedIn(req: Request): boolean {
  const cookie = req.headers.get("cookie") ?? "";
  const jar = new Map(cookie.split(/;\s*/).map((p) => [p.slice(0, p.indexOf("=")), p.slice(p.indexOf("=") + 1)] as const));
  return hasSessionCookie((n) => jar.get(n));
}

/**
 * Serve a logged-out request from Cloudflare's cache for `ttl` seconds. Signed-in readers
 * always get a fresh answer (it contains their own reactions). The browser itself never caches.
 */
export async function guestCached(req: Request, ttl: number, make: () => Promise<Response>): Promise<Response> {
  if (req.method !== "GET" || signedIn(req)) return make();
  return sharedCached(req, ttl, make);
}

/** In-flight and fresh answers of `sharedCached`, per isolate: a burst of identical requests runs `make` once. */
const recent = new Map<string, { at: number; res: Promise<Response> }>();

/**
 * Like guestCached, but for answers that are the same for EVERY visitor, signed in or not (nothing about
 * the viewer in them): one copy per Cloudflare location for `ttl` seconds, and one in-flight request per
 * isolate. Use it for hot shared reads, such as a live exam's counters, that would otherwise send every
 * open tab to one Durable Object.
 */
export async function sharedCached(req: Request, ttl: number, make: () => Promise<Response>): Promise<Response> {
  if (req.method !== "GET") return make();
  const url = new URL(req.url).toString();
  const now = Date.now();
  const mine = recent.get(url);
  if (mine && now - mine.at < Math.min(ttl, 5) * 1000) return (await mine.res).clone();
  const run = (async () => {
    const cache = edgeCache();
    const key = new Request(url, { method: "GET" });
    const hit = cache ? await cache.match(key).catch(() => undefined) : undefined;
    if (hit) {
      const out = new Response(hit.body, hit);
      out.headers.set("cache-control", "private, no-store");
      out.headers.set("x-edge-cache", "hit");
      return out;
    }
    const res = await make();
    if (cache && res.ok) {
      const stored = new Response(res.clone().body, res);
      stored.headers.set("cache-control", `public, max-age=${ttl}`);
      const put = cache.put(key, stored).catch(() => {});
      try {
        getCloudflareContext().ctx.waitUntil(put);
      } catch {
        await put;
      }
    }
    return res;
  })();
  recent.set(url, { at: now, res: run });
  if (recent.size > 500) for (const [k, v] of recent) if (now - v.at > 60_000) recent.delete(k);
  try {
    return (await run).clone();
  } catch (err) {
    recent.delete(url);
    throw err;
  }
}

/** Drop cached guest copies (this Cloudflare location; others expire within the TTL). */
export async function forgetGuestCache(urls: string[]): Promise<void> {
  const cache = edgeCache();
  if (!cache) return;
  await Promise.all(urls.map((u) => cache.delete(new Request(u, { method: "GET" })).catch(() => false)));
}
