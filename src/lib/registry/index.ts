import "server-only";

import { createHash } from "node:crypto";

import { and, eq, inArray, isNull, notInArray, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { contentChanges, contentIndex, contentSync, sathiAnswers } from "@/lib/db/schema";
import { plainText } from "@/lib/docs/plain-text";
import { autoTopics } from "@/lib/feed/auto-topics";
import { keywordsOf } from "@/lib/feed/keywords";
import { levelCategory } from "@/lib/feed/learn-rules";
import { topicVocab } from "@/lib/feed/topics";
import { shardOf } from "@/lib/help/shard-rules";

import { CODE_CONNECTORS } from "./code";
import { DB_CONNECTORS } from "./connectors";
import type { Connector, Doc } from "./types";

/*
 * Keeps `content_index` in step with the site (docs/DISHA_DATA.md). The database notes every change itself
 * (triggers); a message on the queue has it matched within a minute or two; once a day everything is compared
 * with its source, and what was missed is put right.
 */
export const CONNECTORS: Connector[] = [...DB_CONNECTORS, ...CODE_CONNECTORS];
const BODY_MAX = 20_000;
const SAID = new Set(["plan", "package", "credit-pack", "course", "exam"]);

type Row = typeof contentIndex.$inferInsert;
type Vocab = Awaited<ReturnType<typeof topicVocab>>;

/** A thing as it is kept, with what it is about and the mark of its content. */
export function rowOf(kind: string, d: Doc, vocab: Vocab): Row {
  const body = plainText(d.body ?? "").normalize("NFC").trim().slice(0, BODY_MAX);
  const title = plainText(d.title).normalize("NFC").trim().slice(0, 500);
  const sub = d.sub ? plainText(d.sub).normalize("NFC").trim().slice(0, 300) || null : null;
  const level = levelCategory(d.level);
  const named = [d.subject && `sub:${d.subject.replace(/\d+$/, "")}`, level && `lvl:${level}`].filter((x): x is string => !!x);
  const text = `${sub ?? ""} ${body}`;
  const topics = [...new Set([...named, ...autoTopics(text.slice(0, 6000), vocab, title), ...keywordsOf(title, text.slice(0, 6000)).map((w) => `w:${w}`)])];
  const row = {
    kind, ref: d.ref, locale: d.locale, alone: !!d.alone, access: d.access, title, sub, body, path: d.path, level: d.level ?? null, subject: d.subject ?? null, chapter: d.chapter ?? null, topics, byMember: !!d.byMember, startsAt: d.startsAt ?? null, endsAt: d.endsAt ?? null,
  };
  // One spelling for every letter, so a search needs only one too.
  return { ...row, shard: shardOf({ ...row, core: d.core }), hash: createHash("sha256").update(JSON.stringify(row)).digest("base64url").slice(0, 22) };
}

const keyOf = (r: { ref: string; locale: string }) => `${r.ref}\u0000${r.locale}`;
const chunks = <T>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

/** Kept answers written from something that changed are checked again; from something that is gone, hidden (lib/help/learned.ts). */
async function answersFrom(kind: string, changed: string[], gone: string[]) {
  const from = (refs: string[]) => sql`exists (select 1 from unnest(${sathiAnswers.basis}) b where split_part(b, '@', 1) in (${sql.join(refs.map((r) => sql`${`${kind}:${r}`}`), sql`, `)}))`;
  const ai = and(eq(sathiAnswers.source, "ai"), eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt));
  for (const part of chunks(changed, 200)) await db.update(sathiAnswers).set({ checked: 0, checking: "want", updatedAt: new Date() }).where(and(ai, from(part)));
  for (const part of chunks(gone, 200)) await db.update(sathiAnswers).set({ status: "hidden", checking: null, updatedAt: new Date() }).where(and(ai, from(part)));
}

/** Read these (or all) from the source and make the index the same. Returns how many rows had to change. */
async function match(c: Connector, refs: string[] | null): Promise<{ source: number; fixed: number }> {
  const [docs, vocab] = await Promise.all([c.read(refs), topicVocab()]);
  const rows = docs.filter((d) => d.title.trim()).map((d) => rowOf(c.kind, d, vocab));
  const old = await db.select({ ref: contentIndex.ref, locale: contentIndex.locale, hash: contentIndex.hash, shard: contentIndex.shard }).from(contentIndex).where(and(eq(contentIndex.kind, c.kind), refs ? inArray(contentIndex.ref, refs) : undefined));
  const had = new Map(old.map((o) => [keyOf(o), o]));
  const now = new Set(rows.map(keyOf));
  const write = rows.filter((r) => had.get(keyOf(r))?.hash !== r.hash || had.get(keyOf(r))?.shard !== r.shard);
  const gone = old.filter((o) => !now.has(keyOf(o)));
  for (const part of chunks(write, 60))
    await db
      .insert(contentIndex)
      .values(part)
      .onConflictDoUpdate({
        target: [contentIndex.kind, contentIndex.ref, contentIndex.locale],
        set: Object.fromEntries([
          ...["alone", "access", "title", "sub", "body", "path", "level", "subject", "chapter", "topics", "hash", "shard"].map((k) => [k, sql.raw(`excluded.${k}`)]),
          ["byMember", sql.raw("excluded.by_member")], ["startsAt", sql.raw("excluded.starts_at")], ["endsAt", sql.raw("excluded.ends_at")], ["updatedAt", new Date()],
        ]),
      });
  for (const part of chunks(gone, 200))
    await db.delete(contentIndex).where(and(eq(contentIndex.kind, c.kind), or(...part.map((g) => and(eq(contentIndex.ref, g.ref), eq(contentIndex.locale, g.locale))))));
  // The public files these are in, and were in, are made again (lib/help/shards.ts).
  const files = [...new Set([...write.flatMap((r) => [r.shard ?? "", had.get(keyOf(r))?.shard ?? ""]), ...gone.map((g) => g.shard)])].filter(Boolean);
  // The list of files says the prices and the live exams itself.
  if (SAID.has(c.kind) && (refs || write.length || gone.length)) files.push("lists");
  if (files.length) await db.insert(contentChanges).values(files.map((ref) => ({ kind: "shard", ref }))).onConflictDoUpdate({ target: [contentChanges.kind, contentChanges.ref], set: { n: sql`${contentChanges.n} + 1`, at: new Date() } });
  const left = new Set(rows.map((r) => r.ref));
  const goneRefs = [...new Set(gone.map((g) => g.ref))].filter((r) => !left.has(r));
  await answersFrom(c.kind, [...new Set(write.filter((r) => had.has(keyOf(r)) && had.get(keyOf(r))!.hash !== r.hash).map((r) => r.ref))], goneRefs);
  return { source: left.size, fixed: write.length + gone.length };
}

/** At one time in memory, of a kind that is compared in pages. */
const PAGE = 400;
/** Everything of a kind against its source. In pages where the kind has `ids`: what the index knows and no page brought is gone. */
async function matchWhole(c: Connector): Promise<{ source: number; fixed: number }> {
  if (!c.ids) return match(c, null);
  const seen = new Set<string>();
  const sum = { source: 0, fixed: 0 };
  const add = (r: { source: number; fixed: number }) => ((sum.source += r.source), (sum.fixed += r.fixed));
  for (let after: string | null = null; ; ) {
    const refs: string[] = await c.ids(after, PAGE);
    if (!refs.length) break;
    for (const r of refs) seen.add(r);
    add(await match(c, refs));
    after = refs.at(-1)!;
  }
  const known = await db.selectDistinct({ ref: contentIndex.ref }).from(contentIndex).where(eq(contentIndex.kind, c.kind));
  for (const part of chunks(known.map((k) => k.ref).filter((r) => !seen.has(r)), PAGE)) add(await match(c, part));
  return sum;
}

const say = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);
const note = (kind: string, v: Partial<typeof contentSync.$inferInsert>) => db.insert(contentSync).values({ kind, ...v }).onConflictDoUpdate({ target: contentSync.kind, set: v });

/** Match what the database noted as changed. Called by the queue, and every three hours in case a message was lost. */
export async function syncChanges(): Promise<number> {
  let done = 0;
  // "shard" isn't content: those notes are for lib/help/shards.ts.
  const failed = new Set<string>(["shard"]);
  for (let round = 0; round < 40; round++) {
    const list = await db.select({ kind: contentChanges.kind, ref: contentChanges.ref, n: contentChanges.n }).from(contentChanges).where(notInArray(contentChanges.kind, [...failed])).limit(300);
    if (!list.length) break;
    for (const kind of new Set(list.map((r) => r.kind))) {
      const mine = list.filter((r) => r.kind === kind);
      const refs = mine.map((r) => r.ref);
      const c = CONNECTORS.find((x) => x.kind === kind);
      try {
        if (c) {
          const { fixed } = await match(c, refs);
          for (const t of (await c.touches?.(refs)) ?? []) {
            const other = CONNECTORS.find((x) => x.kind === t.kind)!;
            for (const part of chunks(t.refs, 300)) await match(other, part);
          }
          if (fixed) await note(kind, { changedAt: new Date(), problem: null });
          done += fixed;
        }
        // Only the change that was read: a newer one has a higher number and stays for the next round.
        await db.delete(contentChanges).where(or(...mine.map((r) => and(eq(contentChanges.kind, r.kind), eq(contentChanges.ref, r.ref), eq(contentChanges.n, r.n)))));
      } catch (err) {
        failed.add(kind);
        console.error(`[registry] ${kind}`, err);
        await note(kind, { problem: say(err) });
      }
    }
  }
  return done;
}

/** Compare everything (or one kind) with its source and put right what differs: once a day, after a release, and from the admin. */
export async function matchAll(kind?: string): Promise<{ kind: string; source: number; fixed: number; problem?: string }[]> {
  const out = [];
  for (const c of CONNECTORS.filter((x) => !kind || x.kind === kind)) {
    try {
      const r = await matchWhole(c);
      await note(c.kind, { source: r.source, known: r.source, fixed: r.fixed, problem: null, matchedAt: new Date(), ...(r.fixed && { changedAt: new Date() }) });
      out.push({ kind: c.kind, ...r });
    } catch (err) {
      console.error(`[registry] ${c.kind}`, err);
      await note(c.kind, { problem: say(err) });
      out.push({ kind: c.kind, source: 0, fixed: 0, problem: say(err) });
    }
  }
  return out;
}

/** Bring the index in step, then the files the browser answers from. Only where the bucket is at hand (the Worker), or at home. */
export async function syncAll(): Promise<{ changed: number; files: number; meant: number }> {
  const changed = await syncChanges();
  const { publishShards } = await import("@/lib/help/shards");
  const files = await publishShards();
  // What it means, as numbers (lib/meaning): only what is new, and never in the way of the rest.
  const { syncMeaning } = await import("@/lib/meaning");
  const meant = await syncMeaning().catch((e: unknown) => (console.error("[meaning]", e), 0));
  const { syncQuestions } = await import("@/lib/meaning/questions");
  await syncQuestions().catch((e: unknown) => console.error("[meaning]", e));
  return { changed, files, meant };
}
