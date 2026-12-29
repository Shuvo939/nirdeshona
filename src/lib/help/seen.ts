import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { dishaReplies, helpSearches, sathiAnswers } from "@/lib/db/schema";

import { stripPersonal } from "./agent-core";
import { rateChat, rateReply, voter } from "./replies";
import { pageOf } from "./report-rules";
import { normalize } from "./search";
import { topicOf } from "./topics";

/*
 * What Disha answered in readers' browsers (lib/help/local.ts), told in batches: which answer, for the counts, and
 * whether it helped. A Durable Object keeps it; the 3-hourly run writes it. So a guest's plain question
 * never wakes the database. Who asked is not kept, as for every other answer (replies.ts).
 */
const SOURCES = ["smalltalk", "chat", "handoff", "kb", "help", "learned", "site", "data"] as const;
export const SeenItem = z.object({
  id: z.uuid(),
  lang: z.enum(["bn", "en"]).optional(),
  source: z.enum(SOURCES).optional(),
  of: z.string().max(120).regex(/^(kb:[\w-]+|help:[\w-]+|learned:[0-9a-f-]{36})$/).optional(),
  /** The question, not for small talk. */
  q: z.string().max(300).optional(),
  path: z.string().max(200).optional(),
  /** How many results it had. */
  n: z.number().int().min(0).max(50).optional(),
  ms: z.number().int().min(0).max(60_000).optional(),
  /** Said later: the answer helped, the conversation helped. */
  rate: z.boolean().optional(),
  chat: z.boolean().optional(),
});
export type SeenItem = z.infer<typeof SeenItem>;
/** As it waits: with when, whether a member, and a mark that tells two people apart for a day. */
type Kept = SeenItem & { at: number; member: boolean; by: string };

type Stub = { keepNotes(list: string[]): Promise<boolean>; readNotes(limit: number): Promise<{ upTo: number; list: string[] }>; dropNotes(upTo: number): Promise<void> };
function buffer(): Stub | null {
  try {
    const ns = (getCloudflareContext().env as unknown as { VIEW_BUFFER?: { idFromName(n: string): unknown; get(id: unknown): Stub } }).VIEW_BUFFER;
    return ns ? ns.get(ns.idFromName("disha")) : null;
  } catch {
    return null;
  }
}

/** `now`: a report follows and needs the answer on record. */
export async function noteSeen(items: SeenItem[], who: string, member: boolean, now = false): Promise<void> {
  const by = await voter(who);
  const list: Kept[] = items.map((i) => ({ ...i, q: i.q && stripPersonal(i.q).slice(0, 200), at: Date.now(), member, by }));
  const box = now ? null : buffer();
  if (box) return void (await box.keepNotes(list.map((i) => JSON.stringify(i))));
  await writeSeen(list);
}

export async function writeSeen(list: Kept[]): Promise<void> {
  const said = list.filter((i) => i.source && i.lang);
  const talk = (i: Kept) => i.source === "smalltalk" || i.source === "chat";
  const page = (i: Kept) => pageOf(i.path);
  const query = (i: Kept) => (talk(i) || !i.q ? null : normalize(i.q).slice(0, 200) || null);
  if (said.length) {
    await db
      .insert(dishaReplies)
      .values(said.map((i) => ({ id: i.id, locale: i.lang!, query: query(i), source: i.source!, sourceId: i.of ?? null, topic: topicOf(i.q ?? "", i.source!, page(i)), page: page(i), member: i.member, ms: i.ms ?? 0, error: null, model: null, version: null, createdAt: new Date(i.at) })))
      .onConflictDoNothing();
    const asked = said.filter((i) => i.n !== undefined && query(i));
    if (asked.length) await db.insert(helpSearches).values(asked.map((i) => ({ locale: i.lang!, query: query(i)!, results: i.n!, source: "assistant", createdAt: new Date(i.at) })));
    // One person asking the same thing again and again is one use.
    const uses = new Map<string, number>();
    for (const k of new Set(said.filter((i) => i.of?.startsWith("learned:")).map((i) => `${i.of!.slice(8)} ${i.by}`))) uses.set(k.slice(0, 36), (uses.get(k.slice(0, 36)) ?? 0) + 1);
    for (const n of new Set(uses.values()))
      await db
        .update(sathiAnswers)
        .set({ uses: sql`${sathiAnswers.uses} + ${n}`, checking: sql`case when ${sathiAnswers.checked} = 0 and ${sathiAnswers.checking} is null then 'want' else ${sathiAnswers.checking} end` })
        .where(inArray(sathiAnswers.id, [...uses].filter(([, x]) => x === n).map(([id]) => id)));
  }
  for (const i of list) {
    if (i.rate !== undefined) await rateReply(i.id, i.rate, { by: i.by });
    if (i.chat !== undefined) await rateChat(i.id, i.chat);
  }
}

/** Cron: what waited goes into the database. */
export async function flushSeen(): Promise<number> {
  const box = buffer();
  if (!box) return 0;
  let done = 0;
  for (let round = 0; round < 40; round++) {
    const { upTo, list } = await box.readNotes(250);
    if (!list.length) break;
    const items = list.map((v) => JSON.parse(v) as Kept);
    await writeSeen(items).catch(async (err: unknown) => {
      // One bad row must not hold up the rest; if none can be written the database is away, and they wait.
      const each = await Promise.allSettled(items.map((i) => writeSeen([i])));
      if (each.every((r) => r.status === "rejected")) throw err;
    });
    await box.dropNotes(upTo);
    done += list.length;
  }
  return done;
}
