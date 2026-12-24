import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, eq, inArray, lt, or, sql } from "drizzle-orm";

import { isBotAgent } from "@/lib/bots";
import { adBuffer, writeAdCounts } from "@/lib/ads";
import { db } from "@/lib/db";
import { articleAuthors, articles, forumThreads, tuitionPosts, viewHits } from "@/lib/db/schema";
import { env } from "@/lib/env";

/*
 * Honest view counts: one view per visitor per item per day, no cookies, bots excluded.
 * Called from POST /api/view, which the page fires from the browser — most crawlers never run it.
 * Every kind of item uses this one path (blog posts, posts and questions, tuition posts, tutor
 * profiles, help articles): never a +1 on the server when a page renders.
 */

export const VIEW_TYPES = ["article", "thread", "tuition", "tutor", "help"] as const;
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

/** Where each kind keeps its count, and its key (tutor profiles are keyed by the user id, a text). */
const COUNTER: Record<ViewType, { table: string; column: string; key: string; cast: "uuid" | "text" }> = {
  article: { table: "articles", column: "views", key: "id", cast: "uuid" },
  thread: { table: "forum_threads", column: "view_count", key: "id", cast: "uuid" },
  tuition: { table: "tuition_posts", column: "views", key: "id", cast: "uuid" },
  tutor: { table: "tutor_profiles", column: "views", key: "user_id", cast: "text" },
  help: { table: "help_articles", column: "views", key: "id", cast: "uuid" },
};

type ViewBufferStub = {
  hit(day: string, type: string, id: string, visitor: string): Promise<boolean>;
  take(): Promise<{ type: string; id: string; n: number }[]>;
  giveBack(rows: { type: string; id: string; n: number }[]): Promise<void>;
  purge(beforeDay: string): Promise<void>;
};

/**
 * Views are spread over VIEW_SHARDS buffer objects so a busy day never queues every reader behind one
 * object. The shard comes from the visitor hash, so one (day, item, visitor) always lands on the same
 * shard and the once-a-day rule still holds. Shard 0 keeps the old name ("global"), so counts buffered
 * before sharding are still flushed.
 */
export const VIEW_SHARDS = 16;

export function viewShardName(shard: number): string {
  return shard === 0 ? "global" : `global-${shard}`;
}

/** Which shard a visitor hash (hex) goes to. */
export function viewShardOf(visitor: string): number {
  const n = Number.parseInt(visitor.slice(0, 2), 16);
  return Number.isFinite(n) ? n % VIEW_SHARDS : 0;
}

/** The Durable Object that buffers views on Workers (cf-worker-entry.mjs); null elsewhere. */
function viewBuffer(shard = 0): ViewBufferStub | null {
  try {
    const ns = (getCloudflareContext().env as unknown as { VIEW_BUFFER?: { idFromName(n: string): unknown; get(id: unknown): ViewBufferStub } }).VIEW_BUFFER;
    return ns ? ns.get(ns.idFromName(viewShardName(shard))) : null;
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
  const buffer = viewBuffer(viewShardOf(visitor));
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
    where ${sql.identifier(COUNTER[type].key)} = ${id} and exists (select 1 from hit)
    returning 1
  `);
  return rows.length > 0;
}

/**
 * The items in this batch that the viewer wrote (lead author or co-author of a blog post, author of
 * a post or question). An author reading their own work is not a view, wherever it is shown.
 */
export async function ownItems(userId: string, items: { type: ViewType; id: string }[]): Promise<Set<string>> {
  const own = new Set<string>();
  const art = items.filter((i) => i.type === "article").map((i) => i.id);
  const thr = items.filter((i) => i.type === "thread").map((i) => i.id);
  const [a, t] = await Promise.all([
    art.length
      ? db
          .select({ id: articles.id })
          .from(articles)
          .where(
            and(
              inArray(articles.id, art),
              or(eq(articles.authorId, userId), sql`exists (select 1 from ${articleAuthors} aa where aa.article_id = ${articles.id} and aa.user_id = ${userId})`),
            ),
          )
      : [],
    thr.length ? db.select({ id: forumThreads.id }).from(forumThreads).where(and(inArray(forumThreads.id, thr), eq(forumThreads.authorId, userId))) : [],
  ]);
  for (const r of a) own.add(`article:${r.id}`);
  for (const r of t) own.add(`thread:${r.id}`);
  // A tutor on their own profile, and the writer of a tuition post, don't count either.
  for (const i of items) if (i.type === "tutor" && i.id === userId) own.add(`tutor:${i.id}`);
  const tui = items.filter((i) => i.type === "tuition").map((i) => i.id);
  if (tui.length) {
    const mine = await db.select({ id: tuitionPosts.id }).from(tuitionPosts).where(and(inArray(tuitionPosts.id, tui), eq(tuitionPosts.authorId, userId)));
    for (const r of mine) own.add(`tuition:${r.id}`);
  }
  return own;
}

/** Keeps the table small: yesterday's rows are still needed for the 24-hour rule around midnight. */
export async function purgeViewHits(): Promise<void> {
  await db.delete(viewHits).where(lt(viewHits.day, viewDay(Date.now() - 2 * 24 * 60 * 60 * 1000)));
}

/** Cron: write the buffered counts of every shard to Postgres, one statement per item type. Returns how many items changed. */
export async function flushViews(): Promise<number> {
  if (!viewBuffer(0)) return 0;
  const shards = Array.from({ length: VIEW_SHARDS }, (_, i) => viewBuffer(i)!);
  const taken = await Promise.all(shards.map((b) => b.take().catch(() => [] as { type: string; id: string; n: number }[])));
  // The same item can sit in several shards: add them up before writing.
  const totals = new Map<string, { type: string; id: string; n: number }>();
  for (const rows of taken)
    for (const r of rows) {
      if (!(VIEW_TYPES as readonly string[]).includes(r.type) || !(r.n > 0)) continue;
      const k = `${r.type}:${r.id}`;
      const cur = totals.get(k);
      if (cur) cur.n += Number(r.n);
      else totals.set(k, { type: r.type, id: r.id, n: Number(r.n) });
    }
  const rows = [...totals.values()];
  try {
    for (const type of VIEW_TYPES) {
      const mine = rows.filter((r) => r.type === type);
      if (!mine.length) continue;
      const values = sql.join(
        mine.map((r) => (COUNTER[type].cast === "uuid" ? sql`(${r.id}::uuid, ${Number(r.n)}::int)` : sql`(${r.id}::text, ${Number(r.n)}::int)`)),
        sql`, `,
      );
      const table = sql.identifier(COUNTER[type].table);
      const column = sql.identifier(COUNTER[type].column);
      const key = sql.identifier(COUNTER[type].key);
      await db.execute(sql`update ${table} x set ${column} = x.${column} + v.n from (values ${values}) as v(id, n) where x.${key} = v.id`);
    }
  } catch (err) {
    // Give every shard back exactly what it handed over.
    await Promise.all(shards.map((b, i) => (taken[i]!.length ? b.giveBack(taken[i]!).catch(() => {}) : null)));
    throw err;
  }
  const before = viewDay(Date.now() - 2 * 24 * 60 * 60 * 1000);
  await Promise.all(shards.map((b) => b.purge(before).catch(() => {})));
  // Ad impressions and clicks wait in their own object ("ads") and are written with the views.
  const ads = adBuffer();
  if (ads) {
    const adRows = await ads.take().catch(() => []);
    if (adRows.length) await writeAdCounts(adRows).catch(async (err) => {
      await ads.giveBack(adRows).catch(() => {});
      console.warn("[ads] flush failed; kept for next time", err instanceof Error ? err.message : err);
    });
  }
  return rows.length;
}
