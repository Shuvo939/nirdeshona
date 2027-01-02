import "server-only";

import { createHash } from "node:crypto";

import { and, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";

import { embed } from "@/lib/ai";
import { db } from "@/lib/db";
import { contentIndex, embeddings } from "@/lib/db/schema";
import { memo } from "@/lib/memo";

import { isShort, MEANING_KINDS, MEANING_MODEL, meaningText, nearEnough, queryKey, vectorText } from "./rules";

/*
 * Finding things by what they mean (docs/ARCHITECTURE.md, "By meaning"). It only ever adds to what the words
 * found: without pgvector, without the AI or when that is slow, everything works as it did.
 */

const tables = () => memo("meaning:tables", 3_600_000, async () => !!(await db.execute<{ t: string | null }>(sql`select to_regclass('public.embeddings')::text as t`))[0]?.t);
/** Is there anything to ask? False on a computer whose Postgres has no pgvector. */
export const meaningReady = (): Promise<boolean> => tables().catch(() => false);

export const hashOf = (text: string) => createHash("sha256").update(text).digest("base64url").slice(0, 22);
/** Texts in one call; the model takes 60,000 tokens together. */
const TOGETHER = 20;

/** Turn what is new or changed in `content_index` into numbers. The same words are never asked twice. */
export async function syncMeaning(max = 400): Promise<number> {
  if (!(await meaningReady())) return 0;
  let done = 0;
  while (done < max) {
    const rows = await db
      .select({ kind: contentIndex.kind, ref: contentIndex.ref, locale: contentIndex.locale, title: contentIndex.title, sub: contentIndex.sub, body: sql<string>`left(${contentIndex.body}, 1600)`, hash: contentIndex.hash, had: embeddings.contentHash })
      .from(contentIndex)
      .leftJoin(embeddings, and(eq(embeddings.kind, contentIndex.kind), eq(embeddings.ref, contentIndex.ref), eq(embeddings.locale, contentIndex.locale), eq(embeddings.model, MEANING_MODEL)))
      .where(and(inArray(contentIndex.kind, MEANING_KINDS), or(isNull(embeddings.seen), ne(embeddings.seen, contentIndex.hash))))
      .limit(TOGETHER);
    if (!rows.length) break;
    const list = rows.map((r) => ({ ...r, text: meaningText(r) })).map((r) => ({ ...r, now: hashOf(r.text) }));
    const at = (r: (typeof list)[number]) => and(eq(embeddings.kind, r.kind), eq(embeddings.ref, r.ref), eq(embeddings.locale, r.locale), eq(embeddings.model, MEANING_MODEL));
    // Another level or address, the same words.
    for (const r of list.filter((x) => x.had === x.now)) await db.update(embeddings).set({ seen: r.hash }).where(at(r));
    const fresh = list.filter((x) => x.had !== x.now);
    if (fresh.length) {
      const vectors = await embed(fresh.map((r) => r.text), 30_000);
      // No answer now: the next run goes on from here.
      if (!vectors) break;
      await db
        .insert(embeddings)
        .values(fresh.map((r, i) => ({ kind: r.kind, ref: r.ref, locale: r.locale, model: MEANING_MODEL, seen: r.hash, contentHash: r.now, short: isShort(r.text), v: vectors[i]! })))
        .onConflictDoUpdate({
          target: [embeddings.kind, embeddings.ref, embeddings.locale, embeddings.model],
          set: { seen: sql`excluded.seen`, contentHash: sql`excluded.content_hash`, short: sql`excluded.short`, v: sql`excluded.v`, updatedAt: new Date() },
        });
    }
    done += rows.length;
  }
  return done;
}

export type Near = { kind: string; ref: string; locale: "bn" | "en"; title: string; sub: string | null; path: string; byMember: boolean; level: string | null; subject: string | null; near: number; short: boolean };
type Ask = { lang: "bn" | "en"; member?: boolean; kinds?: string[]; limit?: number; least?: number };

const shown = ({ lang, member, kinds }: Ask) =>
  and(
    member ? inArray(contentIndex.access, ["all", "member"]) : eq(contentIndex.access, "all"),
    or(eq(contentIndex.locale, lang), contentIndex.alone),
    or(isNull(contentIndex.endsAt), gt(contentIndex.endsAt, new Date())),
    eq(embeddings.model, MEANING_MODEL),
    kinds ? inArray(contentIndex.kind, kinds) : undefined,
  );
const joined = and(eq(embeddings.kind, contentIndex.kind), eq(embeddings.ref, contentIndex.ref), eq(embeddings.locale, contentIndex.locale));

async function nearest(to: ReturnType<typeof sql>, ask: Ask, not?: { kind: string; ref: string }): Promise<Near[]> {
  const far = sql`${embeddings.v} <=> ${to}`;
  const rows = await db
    .select({ kind: contentIndex.kind, ref: contentIndex.ref, locale: contentIndex.locale, title: contentIndex.title, sub: contentIndex.sub, path: contentIndex.path, byMember: contentIndex.byMember, level: contentIndex.level, subject: contentIndex.subject, short: embeddings.short, near: sql<number>`(1 - (${far}))::float8` })
    .from(embeddings)
    .innerJoin(contentIndex, joined)
    .where(and(shown(ask), not ? sql`(${contentIndex.kind}, ${contentIndex.ref}) <> (${not.kind}, ${not.ref})` : undefined))
    .orderBy(far)
    .limit((ask.limit ?? 5) * 4);
  return nearEnough(rows, ask.limit ?? 5, ask.least).map((r) => ({ ...r, locale: r.locale === "en" ? "en" : "bn" }));
}

/** How long a page waits for the meaning of a question before it goes on without. */
const WAIT = 800;

/** A question as numbers; remembered for a while, never longer waited for than WAIT. Null: no answer. */
const asked = (q: string) =>
  memo(`meaning:q:${q}`, 3_600_000, async () => {
    const v = (await embed([q], WAIT))?.[0];
    // What failed isn't remembered.
    if (!v) throw new Error("no answer");
    return v;
  }).catch(() => null);

/** Things about the same as this question, in any words. Empty when it can't be told now. */
export async function findByMeaning(question: string, ask: Ask): Promise<Near[]> {
  const q = queryKey(question);
  if (q.length < 3 || !(await meaningReady())) return [];
  const v = await asked(q);
  if (!v) return [];
  return nearest(sql`${vectorText(v)}::vector`, ask).catch((err: unknown) => {
    console.warn("[meaning]", err instanceof Error ? err.message : err);
    return [];
  });
}

/** Things like this one. No AI: both are numbers already. */
export async function likeThis(it: { kind: string; ref: string; locale: string }, ask: Ask): Promise<Near[]> {
  if (!(await meaningReady())) return [];
  return nearest(sql`(select e.v from embeddings e where e.kind = ${it.kind} and e.ref = ${it.ref} and e.locale = ${it.locale} and e.model = ${MEANING_MODEL})`, ask, it).catch((err: unknown) => {
    console.warn("[meaning]", err instanceof Error ? err.message : err);
    return [];
  });
}
