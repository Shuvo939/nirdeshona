import "server-only";

import { and, desc, eq, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { dishaChats } from "@/lib/db/schema";
import { JOBS } from "@/lib/help/intent";
import { MODES } from "@/lib/ict/tutor-rules";
import { likePattern } from "@/lib/search/variants";

import { CHAT_SUBJECTS } from "./chat-subject";

/*
 * Conversations with Disha kept in the account, so they are there on every device. The browser sends the
 * whole conversation after an answer; `base` is the version it last knew. When another device wrote in
 * between, nothing is overwritten: the browser keeps its own as a new conversation.
 */

/** Kept per person; older ones go to the Trash first. */
const MAX = 200;
export const CHAT_BYTES = 300_000;

const link = z.string().max(400);
const Msg = z.object({
  id: z.number().int().min(0),
  from: z.enum(["user", "agent"]),
  text: z.string().max(12_000),
  mode: z.enum(MODES).optional(),
  job: z.enum(JOBS).optional(),
  code: z.boolean().optional(),
  photo: z.boolean().optional(),
  skill: z
    .discriminatedUnion("kind", [
      z.object({ kind: z.literal("quiz"), title: z.string().max(400), subjectId: z.uuid(), chapterIds: z.array(z.uuid()).max(5), count: z.number().int().min(1).max(10), locale: z.enum(["bn", "en"]), right: z.number().int().min(0).max(10).optional(), of: z.number().int().min(1).max(10).optional() }),
      z.object({ kind: z.literal("routine"), until: z.iso.date().optional(), minutes: z.number().int().min(30).max(720).optional() }),
      z.object({ kind: z.literal("coach") }),
    ])
    .optional(),
  cards: z.array(z.object({ title: z.string().max(300), href: link, sub: z.string().max(300).nullish() })).max(12).optional(),
  suggestions: z.array(z.string().max(300)).max(8).optional(),
  handoff: z.boolean().optional(),
  login: z.boolean().optional(),
  sources: z.array(z.object({ title: z.string().max(300), path: link })).max(8).optional(),
  ref: z.uuid().optional(),
  receipt: z.string().max(80).optional(),
  cost: z.number().int().min(0).max(1000).optional(),
  said: z.union([z.literal(1), z.literal(-1)]).optional(),
  reported: z.boolean().optional(),
  of: z.uuid().optional(),
  sig: z.string().max(40).optional(),
  offer: z.object({ credits: z.number().int().min(0).max(1000), left: z.number().int().min(0), first: z.boolean() }).optional(),
});
export const ChatInput = z.object({ id: z.uuid(), title: z.string().trim().min(1).max(80), subject: z.enum(CHAT_SUBJECTS), msgs: z.array(Msg).min(1).max(40), base: z.iso.datetime().nullish() });
export type ChatInput = z.output<typeof ChatInput>;

const mine = (userId: string) => and(eq(dishaChats.userId, userId), isNull(dishaChats.trashedAt));

/** The newest first, without their messages. `q` also looks inside them. */
export async function listChats(userId: string, q = "") {
  const rows = await db
    .select({ id: dishaChats.id, title: dishaChats.title, subject: dishaChats.subject, at: dishaChats.updatedAt })
    .from(dishaChats)
    .where(and(mine(userId), q.trim() ? sql`(select string_agg(m->>'text', ' ') from jsonb_array_elements(${dishaChats.msgs}) m) ilike ${likePattern(q.trim())}` : undefined))
    .orderBy(desc(dishaChats.updatedAt))
    .limit(MAX);
  return rows.map((r) => ({ ...r, at: r.at.toISOString() }));
}

export async function readChat(userId: string, id: string) {
  const [r] = await db.select({ id: dishaChats.id, title: dishaChats.title, subject: dishaChats.subject, msgs: dishaChats.msgs, at: dishaChats.updatedAt }).from(dishaChats).where(and(eq(dishaChats.id, id), mine(userId)));
  return r ? { ...r, at: r.at.toISOString() } : null;
}

/** The new version, or null when another device (or the Trash) has it by now. */
export async function keepChat(userId: string, c: ChatInput): Promise<string | null> {
  const at = new Date();
  const { base, id, ...rest } = c;
  if (base) {
    const [r] = await db
      .update(dishaChats)
      .set({ ...rest, updatedAt: at })
      .where(and(eq(dishaChats.id, id), mine(userId), sql`date_trunc('milliseconds', ${dishaChats.updatedAt}) = ${base}::timestamptz`))
      .returning({ id: dishaChats.id });
    return r ? at.toISOString() : null;
  }
  const [r] = await db.insert(dishaChats).values({ id, userId, ...rest, createdAt: at, updatedAt: at }).onConflictDoNothing().returning({ id: dishaChats.id });
  if (!r) return null;
  const old = await db.select({ id: dishaChats.id }).from(dishaChats).where(mine(userId)).orderBy(desc(dishaChats.updatedAt)).offset(MAX).limit(50);
  if (old.length) await db.update(dishaChats).set({ trashedAt: at }).where(inArray(dishaChats.id, old.map((x) => x.id)));
  return at.toISOString();
}

export const trashChat = async (userId: string, id: string) => (await db.update(dishaChats).set({ trashedAt: new Date() }).where(and(eq(dishaChats.id, id), mine(userId))).returning({ id: dishaChats.id })).length > 0;

/* ------------------------------------------------------------------ the Trash (lib/trash/member) */

export const trashedChats = (userId: string) =>
  db.select({ id: dishaChats.id, title: dishaChats.title, at: dishaChats.trashedAt }).from(dishaChats).where(and(eq(dishaChats.userId, userId), isNotNull(dishaChats.trashedAt))).orderBy(desc(dishaChats.trashedAt)).limit(200);
const binned = (userId: string, id: string) => and(eq(dishaChats.id, id), eq(dishaChats.userId, userId), isNotNull(dishaChats.trashedAt));
export const restoreChat = async (userId: string, id: string) => (await db.update(dishaChats).set({ trashedAt: null, updatedAt: new Date() }).where(binned(userId, id)).returning({ id: dishaChats.id })).length > 0;
export const eraseChat = async (userId: string, id: string) => (await db.delete(dishaChats).where(binned(userId, id)).returning({ id: dishaChats.id })).length > 0;
export const eraseOldChats = async (before: Date) => (await db.delete(dishaChats).where(lt(dishaChats.trashedAt, before)).returning({ id: dishaChats.id })).length;
