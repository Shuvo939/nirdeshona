import "server-only";

import { and, eq, inArray, lt, sql } from "drizzle-orm";

import type { Person } from "@/lib/ai/free-use";
import { db } from "@/lib/db";
import { feedPriority, feedUses } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { forget, memo } from "@/lib/memo";
import { isLook } from "@/lib/quotes/studio/catalog";

import { clamp, moved, tally, USE_KEPT_DAYS, type Use, type UseKind } from "./priority-rules";

/*
 * Priorities of any section (rules: lib/feed/priority-rules.ts). Uses arrive in batches from the browser
 * (lib/feed/use.ts → /api/feed/use); the sums are made once a night, so no list ever counts anything.
 */

export type Section = "quote";
/** The feed's own names: "s:<id>" is a quote. */
const PREFIX: Record<Section, string> = { quote: "s:" };

export type Priority = { score: number; people: number; pin: "top" | "bottom" | null };

/** Every priority of a section by item id; the same for everyone, kept a few minutes. */
export const priorities = (section: Section): Promise<Map<string, Priority>> =>
  memo(`priority:${section}`, 5 * 60_000, async () => {
    const rows = await db.select({ id: feedPriority.itemId, score: feedPriority.score, people: feedPriority.people, pin: feedPriority.pin }).from(feedPriority).where(eq(feedPriority.section, section));
    return new Map(rows.map(({ id, ...p }) => [id, p]));
  });

const enc = new TextEncoder();
/** One person on one item: the same every time, and of no use for finding their other items. */
async function whoOn(items: string[], p: Person): Promise<Map<string, string>> {
  const key = await crypto.subtle.importKey("raw", enc.encode(`${env("AUTH_SECRET") ?? "nd"}:uses`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const me = "guest" in p ? p.guest : `u:${p.userId}`;
  return new Map(await Promise.all(items.map(async (id) => [id, btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${id}\n${me}`))).slice(0, 12)))] as const)));
}

export type UseIn = { item: string; kind: UseKind; n?: number };

/** Stores a batch: one row per person, item and kind, whatever the number of taps. Items without a priority are skipped. */
export async function recordUses(p: Person, uses: UseIn[]): Promise<number> {
  const ids = [...new Set(uses.map((u) => u.item))];
  if (!ids.length) return 0;
  const known = new Set((await db.select({ id: feedPriority.itemId }).from(feedPriority).where(inArray(feedPriority.itemId, ids))).map((r) => r.id));
  // Looks of quote pictures are counted too, for the admin; they have no priority of their own.
  for (const id of ids) if (isLook(id)) known.add(id);
  const who = await whoOn([...known], p);
  const rows = new Map<string, typeof feedUses.$inferInsert>();
  for (const u of uses) {
    if (!known.has(u.item)) continue;
    const k = `${u.item}|${u.kind}`;
    const n = Math.min(20, (rows.get(k)?.n ?? 0) + Math.max(1, u.n ?? 1));
    rows.set(k, { itemId: u.item, who: who.get(u.item)!, kind: u.kind, n });
  }
  if (!rows.size) return 0;
  await db
    .insert(feedUses)
    .values([...rows.values()])
    .onConflictDoUpdate({ target: [feedUses.itemId, feedUses.who, feedUses.kind], set: { n: sql`least(1000, ${feedUses.n} + excluded.n)`, at: sql`now()` } });
  return rows.size;
}

/** The nightly sum: every score of a section from its start and what people did since. */
export async function refreshPriorities(section: Section): Promise<{ items: number; moved: number }> {
  await db.delete(feedUses).where(lt(feedUses.at, sql`now() - ${`${USE_KEPT_DAYS} days`}::interval`));
  const items = await db.select().from(feedPriority).where(eq(feedPriority.section, section));
  const sums = new Map<string, ReturnType<typeof tally>>();
  for (let i = 0; i < items.length; i += 200) {
    const rows = await db
      .select({ id: feedUses.itemId, who: feedUses.who, kind: feedUses.kind, n: feedUses.n, days: sql<number>`(extract(epoch from (now() - ${feedUses.at})) / 86400)::float8` })
      .from(feedUses)
      .where(inArray(feedUses.itemId, items.slice(i, i + 200).map((x) => x.itemId)));
    const by = new Map<string, Map<string, Use[]>>();
    for (const r of rows) {
      const people = by.get(r.id) ?? by.set(r.id, new Map()).get(r.id)!;
      const mine = people.get(r.who) ?? people.set(r.who, []).get(r.who)!;
      mine.push({ kind: r.kind as UseKind, n: r.n, days: Number(r.days) });
    }
    for (const [id, people] of by) sums.set(id, tally([...people.values()]));
  }
  let [people, worth] = [0, 0];
  for (const t of sums.values()) [people, worth] = [people + t.people, worth + Math.max(0, t.worth)];
  const usual = people > 0 ? worth / people : 0;
  const changed: { id: string; score: number; people: number; used: Record<string, number> }[] = [];
  for (const x of items) {
    const t = sums.get(x.itemId) ?? { people: 0, worth: 0, acts: {} };
    const score = moved(x.start, t, usual);
    if (score !== x.score || Math.abs(t.people - x.people) > 0.05) changed.push({ id: x.itemId, score, people: Math.round(t.people * 10) / 10, used: t.acts });
  }
  for (let i = 0; i < changed.length; i += 300) {
    const part = JSON.stringify(changed.slice(i, i + 300));
    await db.execute(sql`
      update ${feedPriority} set score = c.score, people = c.people, used = c.used, updated_at = now()
      from jsonb_to_recordset(${part}::jsonb) as c(id text, score real, people real, used jsonb)
      where ${feedPriority.itemId} = c.id`);
  }
  forget("priority:");
  forget("quotes:candidates");
  return { items: items.length, moved: changed.length };
}

/** Staff: another start (the rules then leave it alone), or always first / always last. */
export async function setPriority(section: Section, id: string, c: { start: number } | { pin: "top" | "bottom" | null }): Promise<boolean> {
  const itemId = PREFIX[section] + id;
  const set = "pin" in c ? { pin: c.pin } : { start: clamp(Math.round(c.start)), byStaff: true, reasons: { "Chosen by staff": Math.round(c.start) }, score: sql`least(100, greatest(1, ${feedPriority.score} + ${clamp(Math.round(c.start))} - ${feedPriority.start}))` };
  const done = await db.update(feedPriority).set({ ...set, updatedAt: new Date() }).where(and(eq(feedPriority.itemId, itemId), eq(feedPriority.section, section))).returning({ id: feedPriority.itemId });
  forget("priority:");
  forget("quotes:candidates");
  return done.length > 0;
}
