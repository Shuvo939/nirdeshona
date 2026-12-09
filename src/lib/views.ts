import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { lt, sql } from "drizzle-orm";

import { isBotAgent } from "@/lib/bots";
import { db } from "@/lib/db";
import { viewHits } from "@/lib/db/schema";
import { env } from "@/lib/env";

/*
 * Honest view counts: one view per visitor per item per day, no cookies, bots excluded.
 * Called from POST /api/view, which the page fires from the browser — most crawlers never run it.
 */

export const VIEW_TYPES = ["article", "thread"] as const;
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

const COUNTER: Record<ViewType, { table: string; column: string }> = { article: { table: "articles", column: "views" }, thread: { table: "forum_threads", column: "view_count" } };

type ViewBufferStub = {
  hit(day: string, type: string, id: string, visitor: string): Promise<boolean>;
  take(): Promise<{ type: string; id: string; n: number }[]>;
  giveBack(rows: { type: string; id: string; n: number }[]): Promise<void>;
  purge(beforeDay: string): Promise<void>;
};

/** The Durable Object that buffers views on Workers (cf-worker-entry.mjs); null elsewhere. */
function viewBuffer(): ViewBufferStub | null {
  try {
    const ns = (getCloudflareContext().env as unknown as { VIEW_BUFFER?: { idFromName(n: string): unknown; get(id: unknown): ViewBufferStub } }).VIEW_BUFFER;
    return ns ? ns.get(ns.idFromName("global")) : null;
  } catch {
    return null;
  }
}

/**
 * Returns true when this counted as a new view. On Workers the view goes to the ViewBuffer
 * Durable Object (no database work; written hourly by flushViews). Elsewhere: one round trip.
 */
export async function recordView(type: ViewType, id: string, req: Request): Promise<boolean> {
  const ua = req.headers.get("user-agent");
  const ip = clientIp(req);
  if (!ip || isBotAgent(ua)) return false;
  const day = viewDay();
  const visitor = await visitorHash(ip, ua ?? "", day);
  const buffer = viewBuffer();
  if (buffer) {
    try {
      return await buffer.hit(day, type, id, visitor);
    } catch (err) {
      console.warn("[views] buffer unavailable, writing directly", err instanceof Error ? err.message : err);
    }
  }
  const table = sql.identifier(COUNTER[type].table);
  const column = sql.identifier(COUNTER[type].column);
  const rows = await db.execute(sql`
    with hit as (
      insert into view_hits (item_type, item_id, visitor, day)
      values (${type}, ${id}, ${visitor}, ${day})
      on conflict do nothing
      returning 1
    )
    update ${table} set ${column} = ${column} + 1
    where id = ${id} and exists (select 1 from hit)
    returning 1
  `);
  return rows.length > 0;
}

/** Keeps the table small: yesterday's rows are still needed for the 24-hour rule around midnight. */
export async function purgeViewHits(): Promise<void> {
  await db.delete(viewHits).where(lt(viewHits.day, viewDay(Date.now() - 2 * 24 * 60 * 60 * 1000)));
}

/** Hourly (cron): write the buffered counts to Postgres in one statement. Returns how many items changed. */
export async function flushViews(): Promise<number> {
  const buffer = viewBuffer();
  if (!buffer) return 0;
  const rows = (await buffer.take()).filter((r) => (VIEW_TYPES as readonly string[]).includes(r.type) && r.n > 0);
  try {
    for (const type of VIEW_TYPES) {
      const mine = rows.filter((r) => r.type === type);
      if (!mine.length) continue;
      const values = sql.join(
        mine.map((r) => sql`(${r.id}::uuid, ${Number(r.n)}::int)`),
        sql`, `,
      );
      const table = sql.identifier(COUNTER[type].table);
      const column = sql.identifier(COUNTER[type].column);
      await db.execute(sql`update ${table} x set ${column} = x.${column} + v.n from (values ${values}) as v(id, n) where x.id = v.id`);
    }
  } catch (err) {
    await buffer.giveBack(rows);
    throw err;
  }
  await buffer.purge(viewDay(Date.now() - 2 * 24 * 60 * 60 * 1000));
  return rows.length;
}
