import "server-only";

import { lt, sql } from "drizzle-orm";

import { isBotAgent } from "@/lib/bots";
import { db } from "@/lib/db";
import { viewHits } from "@/lib/db/schema";
import { env } from "@/lib/env";

/*
 * Honest view counts: one view per visitor per item per day, no cookies, bots excluded.
 * Called from POST /api/view, which the page fires from the browser — most crawlers never run it.
 */

export const VIEW_TYPES = ["article"] as const;
export type ViewType = (typeof VIEW_TYPES)[number];

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/** Calendar day in Bangladesh, e.g. "2026-12-04". */
export function viewDay(now = Date.now()): string {
  return new Date(now + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Salted, per-day hash of IP + user agent. The day in the salt stops linking a visitor across days. */
export async function visitorHash(ip: string, ua: string, day: string, secret = env("AUTH_SECRET") ?? "nd-dev"): Promise<string> {
  const data = new TextEncoder().encode(`${secret}|views|${day}|${ip}|${ua}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function clientIp(req: Request): string | null {
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

const COUNTER: Record<ViewType, string> = { article: "articles" };

/** Returns true when this counted as a new view. One database round trip. */
export async function recordView(type: ViewType, id: string, req: Request): Promise<boolean> {
  const ua = req.headers.get("user-agent");
  const ip = clientIp(req);
  if (!ip || isBotAgent(ua)) return false;
  const day = viewDay();
  const visitor = await visitorHash(ip, ua ?? "", day);
  const table = sql.identifier(COUNTER[type]);
  const rows = await db.execute(sql`
    with hit as (
      insert into view_hits (item_type, item_id, visitor, day)
      values (${type}, ${id}, ${visitor}, ${day})
      on conflict do nothing
      returning 1
    )
    update ${table} set views = views + 1
    where id = ${id} and exists (select 1 from hit)
    returning 1
  `);
  return rows.length > 0;
}

/** Keeps the table small: yesterday's rows are still needed for the 24-hour rule around midnight. */
export async function purgeViewHits(): Promise<void> {
  await db.delete(viewHits).where(lt(viewHits.day, viewDay(Date.now() - 2 * 24 * 60 * 60 * 1000)));
}
