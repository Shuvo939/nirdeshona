import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { adCampaigns, adConfig, adStats } from "@/lib/db/schema";
import type { AdSettings } from "@/lib/db/schema/ads";
import { viewDay } from "@/lib/views";

import { normalizeAdSettings, sumAdRows, type Inventory } from "./core";

/*
 * Ads, the server part: settings, the live inventory (cached a minute per isolate and per
 * Cloudflare location, so serving ads doesn't query Postgres per page view), and counts.
 * Impressions and clicks go to the ViewBuffer Durable Object and reach Postgres with the hourly
 * view flush (flushViews → writeAdCounts); without the object they are written at once.
 */

export async function getAdSettings(): Promise<AdSettings> {
  const [row] = await db.select({ value: adConfig.value }).from(adConfig).where(eq(adConfig.id, "ads"));
  return normalizeAdSettings(row?.value);
}

export async function saveAdSettings(value: AdSettings, by: string): Promise<void> {
  await db
    .insert(adConfig)
    .values({ id: "ads", value, updatedBy: by, updatedAt: new Date() })
    .onConflictDoUpdate({ target: adConfig.id, set: { value, updatedBy: by, updatedAt: new Date() } });
  forgetInventory();
}

type Snapshot = { settings: AdSettings; inventory: Inventory[] };

async function load(): Promise<Snapshot> {
  const day = viewDay();
  const [settings, rows] = await Promise.all([
    getAdSettings(),
    db
      .select({
        c: adCampaigns,
        today: sql<number>`coalesce((select sum(s.impressions)::int from ad_stats s where s.campaign_id = ${adCampaigns.id} and s.day = ${day}), 0)`,
      })
      .from(adCampaigns)
      .where(eq(adCampaigns.status, "active")),
  ]);
  const inventory: Inventory[] = rows.map(({ c, today }) => ({
    id: c.id,
    kind: c.kind,
    slots: c.slots,
    priority: c.priority,
    weight: c.weight,
    startsAt: c.startsAt?.getTime() ?? null,
    endsAt: c.endsAt?.getTime() ?? null,
    targeting: c.targeting,
    creative: c.creative,
    capPerDay: c.capPerDay,
    dailyLimit: c.dailyLimit,
    totalLimit: c.totalLimit,
    impressions: c.impressions,
    today: Number(today) || 0,
  }));
  return { settings, inventory };
}

const TTL = 60_000;
const CACHE_URL = "https://ads.cache.nirdeshona.internal/inventory/v1";
let mem: { at: number; p: Promise<Snapshot> } | null = null;

type EdgeCache = { match(r: Request): Promise<Response | undefined>; put(r: Request, res: Response): Promise<void>; delete(r: Request): Promise<boolean> };
const edge = () => (globalThis as { caches?: { default?: EdgeCache } }).caches?.default ?? null;

/** Settings + active campaigns, at most a minute old. */
export async function adSnapshot(): Promise<Snapshot> {
  const now = Date.now();
  if (mem && now - mem.at < TTL) return mem.p;
  const p = (async () => {
    const cache = edge();
    const key = new Request(CACHE_URL);
    const hit = cache ? await cache.match(key).catch(() => undefined) : undefined;
    if (hit) return (await hit.json()) as Snapshot;
    const snap = await load();
    if (cache) {
      const put = cache.put(key, new Response(JSON.stringify(snap), { headers: { "content-type": "application/json", "cache-control": `public, max-age=${TTL / 1000}` } })).catch(() => {});
      try {
        getCloudflareContext().ctx.waitUntil(put);
      } catch {
        await put;
      }
    }
    return snap;
  })();
  mem = { at: now, p };
  p.catch(() => (mem = null));
  return p;
}

/** After an admin change: this isolate and this location at once; others within a minute. */
export function forgetInventory(): void {
  mem = null;
  const cache = edge();
  if (cache) void cache.delete(new Request(CACHE_URL)).catch(() => false);
}

type Row = { type: string; id: string; n: number };
type Buffer = { add(type: string, id: string, n: number): Promise<void>; take(): Promise<Row[]>; giveBack(rows: Row[]): Promise<void> };
function buffer(): Buffer | null {
  try {
    const ns = (getCloudflareContext().env as unknown as { VIEW_BUFFER?: { idFromName(n: string): unknown; get(id: unknown): Buffer } }).VIEW_BUFFER;
    // One object ("ads") holds every ad count: a single object takes ~1,000 small writes a second.
    return ns ? ns.get(ns.idFromName("ads")) : null;
  } catch {
    return null;
  }
}

export type AdEvent = "i" | "c" | "vs" | "vc";
/** Who saw it, for the report: m(obile)/d(esktop) and m(ember)/g(uest). Nothing else about the viewer. */
export type AdDims = { d: "m" | "d"; a: "m" | "g" };

/** One impression, click, video start or video end for a campaign in a slot, today (Dhaka). */
export async function countAd(type: AdEvent, campaignId: string, slot: string, dims: AdDims = { d: "m", a: "g" }): Promise<void> {
  const id = `${campaignId}|${slot}|${viewDay()}|${dims.d}${dims.a}`;
  const b = buffer();
  if (b) {
    try {
      await b.add(`ad-${type}`, id, 1);
      return;
    } catch (err) {
      console.warn("[ads] buffer unavailable, writing directly", err instanceof Error ? err.message : err);
    }
  }
  await writeAdCounts([{ type: `ad-${type}`, id, n: 1 }]);
}

/** Takes buffered ad counts (the ViewBuffer "ads" object), for the hourly flush. */
export function adBuffer(): Pick<Buffer, "take" | "giveBack"> | null {
  return buffer();
}

/** Writes ad counts to ad_stats and the campaign totals. */
export async function writeAdCounts(rows: Row[]): Promise<number> {
  const list = sumAdRows(rows);
  if (!list.length) return 0;
  // Campaigns deleted meanwhile are skipped (the foreign key would refuse the row).
  const alive = new Set((await db.select({ id: adCampaigns.id }).from(adCampaigns).where(inArray(adCampaigns.id, [...new Set(list.map((x) => x.campaignId))]))).map((r) => r.id));
  const ok = list.filter((x) => alive.has(x.campaignId));
  if (!ok.length) return 0;
  // excluded.<column> by its database (snake_case) name.
  const add = (col: { name: string }, dbName: string) => sql`${col} + excluded.${sql.identifier(dbName)}`;
  await db
    .insert(adStats)
    .values(ok.map((x) => ({ campaignId: x.campaignId, slot: x.slot, day: x.day, impressions: x.i, clicks: x.c, videoStarts: x.vs, videoCompletes: x.vc, mobile: x.mobile, desktop: x.desktop, members: x.members, guests: x.guests })))
    .onConflictDoUpdate({
      target: [adStats.campaignId, adStats.slot, adStats.day],
      set: {
        impressions: add(adStats.impressions, "impressions"),
        clicks: add(adStats.clicks, "clicks"),
        videoStarts: add(adStats.videoStarts, "video_starts"),
        videoCompletes: add(adStats.videoCompletes, "video_completes"),
        mobile: add(adStats.mobile, "mobile"),
        desktop: add(adStats.desktop, "desktop"),
        members: add(adStats.members, "members"),
        guests: add(adStats.guests, "guests"),
      },
    });
  const per = new Map<string, { i: number; c: number }>();
  for (const x of ok) {
    const p = per.get(x.campaignId) ?? { i: 0, c: 0 };
    p.i += x.i;
    p.c += x.c;
    per.set(x.campaignId, p);
  }
  const values = sql.join(
    [...per].map(([id, p]) => sql`(${id}::uuid, ${p.i}::int, ${p.c}::int)`),
    sql`, `,
  );
  await db.execute(sql`update ad_campaigns a set impressions = a.impressions + v.i, clicks = a.clicks + v.c from (values ${values}) as v(id, i, c) where a.id = v.id`);
  return ok.length;
}

/** One campaign's report: totals, per day, per place, by screen and audience, video. `days` 0 = all time. */
export async function campaignReport(id: string, days = 30) {
  const since = days > 0 ? viewDay(Date.now() - (days - 1) * 86_400_000) : "1970-01-01";
  const where = and(eq(adStats.campaignId, id), gte(adStats.day, since));
  const sumOf = {
    i: sql<number>`coalesce(sum(${adStats.impressions}), 0)::int`,
    c: sql<number>`coalesce(sum(${adStats.clicks}), 0)::int`,
    vs: sql<number>`coalesce(sum(${adStats.videoStarts}), 0)::int`,
    vc: sql<number>`coalesce(sum(${adStats.videoCompletes}), 0)::int`,
    mobile: sql<number>`coalesce(sum(${adStats.mobile}), 0)::int`,
    desktop: sql<number>`coalesce(sum(${adStats.desktop}), 0)::int`,
    members: sql<number>`coalesce(sum(${adStats.members}), 0)::int`,
    guests: sql<number>`coalesce(sum(${adStats.guests}), 0)::int`,
  };
  const [[total], byDay, bySlot] = await Promise.all([
    db.select(sumOf).from(adStats).where(where),
    db.select({ day: adStats.day, ...sumOf }).from(adStats).where(where).groupBy(adStats.day).orderBy(adStats.day),
    db.select({ slot: adStats.slot, ...sumOf }).from(adStats).where(where).groupBy(adStats.slot),
  ]);
  const num = <T extends Record<string, unknown>>(r: T) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" && k !== "day" && k !== "slot" ? Number(v) : v])) as T;
  return { total: num(total ?? { i: 0, c: 0, vs: 0, vc: 0, mobile: 0, desktop: 0, members: 0, guests: 0 }), byDay: byDay.map(num), bySlot: bySlot.map(num) };
}

export async function campaignByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [row] = await db.select().from(adCampaigns).where(eq(adCampaigns.reportToken, token));
  return row ?? null;
}

/** Admin: every campaign, newest first, with the last 7 days' counts. */
export async function listAdCampaigns() {
  const since = viewDay(Date.now() - 6 * 86_400_000);
  const [rows, week] = await Promise.all([
    db.select().from(adCampaigns).orderBy(desc(adCampaigns.updatedAt)),
    db
      .select({ id: adStats.campaignId, i: sql<number>`sum(${adStats.impressions})::int`, c: sql<number>`sum(${adStats.clicks})::int` })
      .from(adStats)
      .where(gte(adStats.day, since))
      .groupBy(adStats.campaignId),
  ]);
  const w = new Map(week.map((r) => [r.id, r]));
  return rows.map((r) => ({ ...r, week: { i: Number(w.get(r.id)?.i ?? 0), c: Number(w.get(r.id)?.c ?? 0) } }));
}

export async function getAdCampaign(id: string) {
  const [row] = await db.select().from(adCampaigns).where(eq(adCampaigns.id, id));
  return row ?? null;
}

/** Admin: totals per day and per slot for the last `days` days. */
export async function adReport(days = 30) {
  const since = viewDay(Date.now() - (days - 1) * 86_400_000);
  const [byDay, bySlot] = await Promise.all([
    db
      .select({ day: adStats.day, i: sql<number>`sum(${adStats.impressions})::int`, c: sql<number>`sum(${adStats.clicks})::int` })
      .from(adStats)
      .where(gte(adStats.day, since))
      .groupBy(adStats.day)
      .orderBy(adStats.day),
    db
      .select({ slot: adStats.slot, i: sql<number>`sum(${adStats.impressions})::int`, c: sql<number>`sum(${adStats.clicks})::int` })
      .from(adStats)
      .where(and(gte(adStats.day, since)))
      .groupBy(adStats.slot),
  ]);
  return { byDay: byDay.map((r) => ({ day: r.day, i: Number(r.i), c: Number(r.c) })), bySlot: bySlot.map((r) => ({ slot: r.slot, i: Number(r.i), c: Number(r.c) })) };
}
