import "server-only";

import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

import { and, eq, inArray, like, ne, or } from "drizzle-orm";

import { db } from "@/lib/db";
import { contentChanges, contentIndex, dishaShards, helpArticles, sathiAnswers } from "@/lib/db/schema";
import { bindings } from "@/lib/env";
import { deleteObject, putText } from "@/lib/storage/r2";

import { liveConfig } from "./config";
import { answerItem, cardItem, docItem, pack, type Manifest, type ShardAnswer, type ShardFile } from "./shard-rules";

/*
 * Writes the public files Disha answers from in the browser (docs/DISHA_DATA.md, "On the CDN"). When something
 * changes, only the files of its group are made again, under new names, and the list of files with them. They lie
 * in the media bucket; the Worker's first lines (cf-worker-entry.mjs) hand them out from Cloudflare's cache, so
 * reading them wakes neither the site nor the database.
 */

const LANGS = ["bn", "en"] as const;
export const fileKey = (hash: string) => `disha/${hash}.json`;
export const listKey = (lang: string) => `disha/list-${lang}.json`;
const inBucket = () => !!bindings().MEDIA_BUCKET;

type AnswerRow = typeof sathiAnswers.$inferSelect;
/** An answer as it travels: what it says and how it is found, never who wrote it or how often it is used. */
export const answerOf = (r: AnswerRow): ShardAnswer => ({
  i: r.id, q: r.question, k: r.keys, v: r.answers,
  ...(Object.keys(r.forms).length && { f: r.forms }), ...(r.rule && { r: r.rule }), ...(r.sources.length && { s: r.sources }),
  ...(r.checked && { c: 1 as const }), ...(r.first && { w: 1 as const }), ...(r.human && { h: 1 as const }),
  ...(r.source === "admin" && r.keywords.length && { a: r.aliases, y: r.keywords }),
  ...(r.expiresAt && { x: r.expiresAt.getTime() }), ...(r.chapter && { p: r.chapter }),
});

async function itemsOf(grp: string) {
  const rows = await db.select().from(contentIndex).where(and(eq(contentIndex.shard, grp), eq(contentIndex.access, "all")));
  const refs = (kind: string) => rows.filter((r) => r.kind === kind).map((r) => r.ref);
  const [answers, helps] = [refs("learned"), refs("help")];
  const chapters = new Map(rows.map((r) => [`${r.kind}:${r.ref}`, r.chapter]));
  const [kept, help] = await Promise.all([
    answers.length ? db.select().from(sathiAnswers).where(inArray(sathiAnswers.id, answers)) : [],
    helps.length ? db.select().from(helpArticles).where(and(inArray(helpArticles.id, helps), eq(helpArticles.status, "published"))) : [],
  ]);
  return [
    // Read again at the source: hidden or paid a moment ago, it doesn't go out.
    ...kept.filter((r) => r.status === "live" && !r.access && !r.trashedAt).map((r) => answerItem({ ...answerOf(r), p: chapters.get(`learned:${r.id}`) ?? undefined })),
    ...help.map((h) => docItem({ id: `help:${h.slug}`, title: h.title, summary: h.summary, body: h.body, keywords: h.keywords, slug: h.slug })),
    ...rows
      .filter((r) => r.kind !== "learned" && r.kind !== "help")
      .map((r) => cardItem({ k: r.kind, t: r.title, ...(r.sub && { s: r.sub.slice(0, 120) }), p: r.path, ...(r.startsAt && { b: r.startsAt.getTime() }), ...(r.endsAt && { x: r.endsAt.getTime() }) }, `${r.ref}`, r.chapter)),
  ];
}

/** Makes the files of the groups that changed. Returns how many files are new. */
export async function publishShards(): Promise<number> {
  const waiting = await db.select().from(contentChanges).where(eq(contentChanges.kind, "shard")).limit(2000);
  if (!waiting.length) return 0;
  const bucket = inBucket();
  let made = 0;
  const old: string[] = [];
  for (const { ref: grp } of waiting) {
    const files = pack(grp, await itemsOf(grp)).map(({ chapter, shard, n }) => {
      const body = JSON.stringify(shard);
      return { hash: createHash("sha256").update(body).digest("base64url").slice(0, 22), grp, chapter, n, body, bytes: gzipSync(body).length };
    });
    const had = await db.select({ hash: dishaShards.hash }).from(dishaShards).where(eq(dishaShards.grp, grp));
    const fresh = files.filter((f) => !had.some((h) => h.hash === f.hash));
    for (const f of fresh) {
      if (bucket) await putText("public", fileKey(f.hash), f.body, "application/json; charset=utf-8");
      await db.insert(dishaShards).values({ ...f, body: bucket ? null : f.body }).onConflictDoNothing();
    }
    made += fresh.length;
    old.push(...had.filter((h) => !files.some((f) => f.hash === h.hash)).map((h) => h.hash));
  }
  if (old.length) await db.delete(dishaShards).where(inArray(dishaShards.hash, old));
  await publishLists();
  // Only when no list names them any more.
  if (bucket) for (const h of old) await deleteObject("public", fileKey(h)).catch(() => {});
  await db.delete(contentChanges).where(or(...waiting.map((w) => and(eq(contentChanges.kind, "shard"), eq(contentChanges.ref, w.ref), eq(contentChanges.n, w.n)))));
  return made;
}

export async function manifest(lang: string): Promise<Manifest> {
  // Loaded here: agent.ts is large and only the lists need it.
  const agent = await import("./agent");
  const l = lang === "en" ? "en" : "bn";
  const [prices, compare, live] = await Promise.all([agent.pricesAnswer(l), agent.compareAnswer(l), agent.comingExams()]);
  const [rows, { behaviour: b, settings: s }] = await Promise.all([db.select({ hash: dishaShards.hash, grp: dishaShards.grp, chapter: dishaShards.chapter, bytes: dishaShards.bytes }).from(dishaShards).where(like(dishaShards.grp, `${lang}/%`)).orderBy(dishaShards.grp, dishaShards.hash), liveConfig()]);
  const groups: Record<string, ShardFile[]> = {};
  for (const r of rows) (groups[r.grp.slice(lang.length + 1)] ??= []).push(r.chapter ? [r.hash, r.bytes, r.chapter] : [r.hash, r.bytes]);
  return { v: 1, groups, say: { prices: prices.text, compare: compare.text, live: live.map((e) => ({ slug: e.slug, title: e.title, at: e.startsAt?.getTime() ?? null, end: e.endsAt!.getTime() })) }, rules: { on: s.on, offMessage: s.offMessage, guests: s.guests, hidden: s.hidden, notice: s.notice, banned: b.banned, bannedReply: b.bannedReply, handoff: b.handoff, greeting: b.greeting, starters: b.starters } };
}

/** The lists of files and the owner's rules for the browser: after new files, and at once when a setting changes. */
export async function publishLists(): Promise<void> {
  if (!inBucket()) return;
  for (const lang of LANGS) await putText("public", listKey(lang), JSON.stringify(await manifest(lang)), "application/json; charset=utf-8");
}

/** Without a bucket: the file's text from the database. */
export async function shardText(hash: string): Promise<string | null> {
  const [row] = await db.select({ body: dishaShards.body }).from(dishaShards).where(eq(dishaShards.hash, hash));
  return row?.body ?? null;
}

export const shardStats = async () => {
  const rows = await db.select({ grp: dishaShards.grp, n: dishaShards.n, bytes: dishaShards.bytes }).from(dishaShards).where(ne(dishaShards.grp, ""));
  return { files: rows.length, things: rows.reduce((a, r) => a + r.n, 0), bytes: rows.reduce((a, r) => a + r.bytes, 0) };
};
