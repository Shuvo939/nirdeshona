import "server-only";

import { and, asc, count, desc, eq, gt, gte, lt, or, sql } from "drizzle-orm";

import { after } from "next/server";

import { notify } from "@/lib/community/notify";
import { deliverLive } from "@/lib/counters/user-state";
import { sendPush } from "@/lib/push";
import { db } from "@/lib/db";
import { conversations, messages, profiles, tutorProfiles, userBlocks, users } from "@/lib/db/schema";
import type { Role } from "@/lib/auth/roles";

import { setting } from "@/lib/settings";

import { isSchoolStudent, isUnread, MESSAGES_FROM, pair, sendProblem, startProblem, type MessageError, type MessagesFrom, type Party } from "./rules";

/*
 * Private messages between two members. Every read and write checks that the caller is one of the
 * two people in the conversation; the rules in ./rules.ts decide who may write to whom.
 */

/** The blocked side is never told about the block: they only see "unavailable". */
const masked = (e: MessageError | null, iBlocked: boolean): MessageError | null => (e === "blocked" && !iBlocked ? "unavailable" : e);

export type MsgResult<T = object> = ({ ok: true } & T) | { ok: false; error: MessageError | "not_found" | "rate" };

const PAGE = 60;

export async function getParty(userId: string): Promise<(Party & { name: string; image: string | null; username: string | null; locale: string }) | null> {
  const [r] = await db
    .select({
      id: users.id,
      name: users.name,
      image: users.image,
      username: users.username,
      locale: users.locale,
      role: users.role,
      banned: users.banned,
      banExpires: users.banExpires,
      createdAt: users.createdAt,
      levelSlug: profiles.levelSlug,
      accountType: profiles.accountType,
      messagesFrom: profiles.messagesFrom,
      tutor: tutorProfiles.status,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(tutorProfiles, eq(tutorProfiles.userId, users.id))
    .where(eq(users.id, userId));
  if (!r) return null;
  const banned = r.banned && (!r.banExpires || r.banExpires > new Date());
  return {
    id: r.id,
    name: r.name,
    image: r.image,
    username: r.username,
    locale: r.locale,
    role: r.role as Role,
    banned,
    createdAt: r.createdAt,
    levelSlug: r.levelSlug,
    accountType: r.accountType,
    messagesFrom: r.messagesFrom ?? "all",
    verifiedTutor: r.tutor === "verified",
  };
}

export async function blockState(me: string, other: string): Promise<{ iBlocked: boolean; theyBlocked: boolean }> {
  const rows = await db
    .select({ blocker: userBlocks.blockerId })
    .from(userBlocks)
    .where(or(and(eq(userBlocks.blockerId, me), eq(userBlocks.blockedId, other)), and(eq(userBlocks.blockerId, other), eq(userBlocks.blockedId, me))));
  return { iBlocked: rows.some((r) => r.blocker === me), theyBlocked: rows.some((r) => r.blocker === other) };
}

/** Whether `me` may start writing to `other` (for showing or hiding a "Message" button). */
export async function canMessage(me: string, other: string): Promise<{ ok: boolean; error?: MessageError; conversationId?: string }> {
  const [a, b] = pair(me, other);
  const [existing] = await db.select({ id: conversations.id }).from(conversations).where(and(eq(conversations.userA, a), eq(conversations.userB, b)));
  const [from, to, blocks] = await Promise.all([getParty(me), getParty(other), blockState(me, other)]);
  if (!from || !to) return { ok: false, error: "unavailable" };
  const blocked = blocks.iBlocked || blocks.theyBlocked;
  const err = existing ? sendProblem(from, to, blocked, "", 0, false) : startProblem(from, to, blocked);
  const shown = masked(err, blocks.iBlocked);
  return shown ? { ok: false, error: shown, conversationId: existing?.id } : { ok: true, conversationId: existing?.id };
}

/** Open (or create) the conversation with `other`. */
export async function startConversation(me: string, other: string): Promise<MsgResult<{ id: string }>> {
  const check = await canMessage(me, other);
  if (check.conversationId) {
    // An existing conversation always opens; whether one may write is shown inside it.
    return { ok: true, id: check.conversationId };
  }
  if (!check.ok) return { ok: false, error: check.error ?? "unavailable" };
  const since = new Date(Date.now() - 86_400_000);
  const [{ n }] = await db.select({ n: count() }).from(conversations).where(and(eq(conversations.startedBy, me), gte(conversations.createdAt, since)));
  if (n >= (await setting("messages.newPerDay"))) return { ok: false, error: "rate" };
  const [a, b] = pair(me, other);
  const [row] = await db
    .insert(conversations)
    .values({ userA: a, userB: b, startedBy: me })
    .onConflictDoUpdate({ target: [conversations.userA, conversations.userB], set: { userA: a } })
    .returning({ id: conversations.id });
  return { ok: true, id: row.id };
}

type ConvRow = typeof conversations.$inferSelect;
const side = (c: Pick<ConvRow, "userA">, me: string) => (c.userA === me ? "a" : "b");
const otherId = (c: Pick<ConvRow, "userA" | "userB">, me: string) => (c.userA === me ? c.userB : c.userA);

async function loadOwn(me: string, id: string): Promise<ConvRow | null> {
  const [c] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), or(eq(conversations.userA, me), eq(conversations.userB, me))));
  return c ?? null;
}

/** My conversations, newest first; empty ones show only to the one who opened them. */
export async function listConversations(me: string) {
  const other = users;
  const rows = await db
    .select({
      c: conversations,
      name: other.name,
      image: other.image,
    })
    .from(conversations)
    .innerJoin(other, sql`${other.id} = case when ${conversations.userA} = ${me} then ${conversations.userB} else ${conversations.userA} end`)
    .where(
      and(
        or(eq(conversations.userA, me), eq(conversations.userB, me)),
        or(sql`${conversations.lastSenderId} is not null`, eq(conversations.startedBy, me)),
        sql`case when ${conversations.userA} = ${me}
              then (${conversations.aHiddenAt} is null or ${conversations.lastMessageAt} > ${conversations.aHiddenAt})
              else (${conversations.bHiddenAt} is null or ${conversations.lastMessageAt} > ${conversations.bHiddenAt}) end`,
      ),
    )
    .orderBy(desc(conversations.lastMessageAt))
    .limit(100);
  return rows.map(({ c, name, image }) => ({
    id: c.id,
    otherId: otherId(c, me),
    name,
    image,
    lastBody: c.lastBody,
    lastAt: c.lastMessageAt,
    mine: c.lastSenderId === me,
    empty: !c.lastSenderId,
    unread: isUnread(c, me, side(c, me) === "a" ? c.aReadAt : c.bReadAt),
  }));
}

export async function unreadConversations(me: string): Promise<number> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(conversations)
    .where(
      or(
        and(eq(conversations.userA, me), sql`${conversations.lastSenderId} <> ${me}`, sql`(${conversations.aReadAt} is null or ${conversations.lastMessageAt} > ${conversations.aReadAt})`),
        and(eq(conversations.userB, me), sql`${conversations.lastSenderId} <> ${me}`, sql`(${conversations.bReadAt} is null or ${conversations.lastMessageAt} > ${conversations.bReadAt})`),
      ),
    );
  return n;
}

/** Run after the response when possible. */
function later(fn: () => Promise<unknown>) {
  try {
    after(fn);
  } catch {
    void fn();
  }
}

async function markRead(c: ConvRow, me: string) {
  if (!isUnread(c, me, side(c, me) === "a" ? c.aReadAt : c.bReadAt)) return;
  const now = new Date();
  await db
    .update(conversations)
    .set(side(c, me) === "a" ? { aReadAt: now } : { bReadAt: now })
    .where(eq(conversations.id, c.id));
  // My badge drops by one; the other side sees "seen" at once.
  later(() => Promise.all([deliverLive(me, { t: "dm" }, -1), deliverLive(otherId(c, me), { t: "read", c: c.id, at: now.toISOString() })]));
}

/** Mark read while the thread is open (a live message arrived). */
export async function markThreadRead(me: string, id: string): Promise<boolean> {
  const c = await loadOwn(me, id);
  if (!c) return false;
  await markRead(c, me);
  return true;
}

/** How many messages `me` sent since the other side last wrote. */
async function unansweredCount(c: ConvRow, me: string): Promise<number> {
  if (c.startedBy !== me) return 0;
  const [last] = await db
    .select({ at: messages.createdAt })
    .from(messages)
    .where(and(eq(messages.conversationId, c.id), sql`${messages.senderId} <> ${me}`))
    .orderBy(desc(messages.createdAt))
    .limit(1);
  const [{ n }] = await db
    .select({ n: count() })
    .from(messages)
    .where(and(eq(messages.conversationId, c.id), eq(messages.senderId, me), last ? gt(messages.createdAt, last.at) : undefined));
  return n;
}

export type ThreadMessage = { id: string; mine: boolean; body: string; at: string };
const toMsg = (me: string) => (m: { id: string; senderId: string; body: string; createdAt: Date }): ThreadMessage => ({
  id: m.id,
  mine: m.senderId === me,
  body: m.body,
  at: m.createdAt.toISOString(),
});

/** One conversation for `me`: the other person, the latest messages and whether I may write. */
export async function getThread(me: string, id: string) {
  const c = await loadOwn(me, id);
  if (!c) return null;
  const oid = otherId(c, me);
  const [mine, other, blocks, recent] = await Promise.all([
    getParty(me),
    getParty(oid),
    blockState(me, oid),
    db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(desc(messages.createdAt)).limit(PAGE),
  ]);
  if (!mine || !other) return null;
  const blocked = blocks.iBlocked || blocks.theyBlocked;
  const unanswered = await unansweredCount(c, me);
  const problem = masked(sendProblem(mine, other, blocked, "", unanswered, c.startedBy === me, await setting("messages.unansweredMax")), blocks.iBlocked);
  await markRead(c, me);
  return {
    id: c.id,
    other: { id: other.id, name: other.name, image: other.image, username: other.username, verifiedTutor: other.verifiedTutor, staff: other.role !== "student" },
    // Show the safety note when either side is a school student.
    minor: isSchoolStudent(mine) || isSchoolStudent(other),
    iBlocked: blocks.iBlocked,
    problem,
    // For "seen" ticks under my messages.
    otherReadAt: (side(c, me) === "a" ? c.bReadAt : c.aReadAt)?.toISOString() ?? null,
    messages: recent.reverse().map(toMsg(me)),
    hasMore: recent.length === PAGE,
  };
}

/** New messages after `after` (polling) or older ones before `before`. */
export async function threadMessages(me: string, id: string, opts: { after?: Date; before?: Date }): Promise<{ messages: ThreadMessage[]; otherReadAt: string | null } | null> {
  const c = await loadOwn(me, id);
  if (!c) return null;
  const otherReadAt = (side(c, me) === "a" ? c.bReadAt : c.aReadAt)?.toISOString() ?? null;
  if (opts.before) {
    const rows = await db
      .select()
      .from(messages)
      .where(and(eq(messages.conversationId, id), lt(messages.createdAt, opts.before)))
      .orderBy(desc(messages.createdAt))
      .limit(PAGE);
    return { messages: rows.reverse().map(toMsg(me)), otherReadAt };
  }
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.conversationId, id), opts.after ? gt(messages.createdAt, opts.after) : undefined))
    .orderBy(asc(messages.createdAt))
    .limit(PAGE);
  if (rows.length) await markRead(c, me);
  return { messages: rows.map(toMsg(me)), otherReadAt };
}

export async function sendMessage(me: string, id: string, body: string): Promise<MsgResult<{ message: ThreadMessage }>> {
  const c = await loadOwn(me, id);
  if (!c) return { ok: false, error: "not_found" };
  const oid = otherId(c, me);
  const [from, to, blocks] = await Promise.all([getParty(me), getParty(oid), blockState(me, oid)]);
  if (!from || !to) return { ok: false, error: "unavailable" };
  const unanswered = await unansweredCount(c, me);
  const err = sendProblem(from, to, blocks.iBlocked || blocks.theyBlocked, body, unanswered, c.startedBy === me, await setting("messages.unansweredMax"));
  if (err) return { ok: false, error: masked(err, blocks.iBlocked)! };

  const now = new Date();
  const [m] = await db.insert(messages).values({ conversationId: id, senderId: me, body }).returning();
  const mySide = side(c, me);
  await db
    .update(conversations)
    .set({ lastMessageAt: now, lastSenderId: me, lastBody: body.slice(0, 140), ...(mySide === "a" ? { aReadAt: now } : { bReadAt: now }) })
    .where(eq(conversations.id, id));

  const theirRead = mySide === "a" ? c.bReadAt : c.aReadAt;
  const hadUnread = isUnread(c, oid, theirRead);
  const message = toMsg(me)(m);
  later(async () => {
    // Live to the other person's open tabs (and their unread-conversation count, when this one just became unread).
    const tabs = await deliverLive(oid, { t: "msg", c: id, m: { ...message, mine: false }, from: { id: me, name: from.name, image: from.image } }, hadUnread ? 0 : 1);
    // Nobody looking: a push for every message (collapsed per conversation on the phone).
    if (!tabs) await sendPush(oid, { title: from.name, body: body.slice(0, 160), url: `/messages/${id}`, tag: `dm-${id.slice(0, 8)}` }, { urgency: "high" });
    // The bell: one entry per unread stretch.
    if (!hadUnread) {
      const bn = to.locale !== "en";
      await notify(
        oid,
        { kind: "message", title: bn ? `${from.name} আপনাকে বার্তা পাঠিয়েছেন` : `${from.name} sent you a message`, body: body.slice(0, 120), href: `/messages/${id}` },
        { push: false },
      );
    }
  });
  return { ok: true, message };
}

/** Hide a conversation for me until a new message arrives. */
export async function hideConversation(me: string, id: string): Promise<boolean> {
  const c = await loadOwn(me, id);
  if (!c) return false;
  if (isUnread(c, me, side(c, me) === "a" ? c.aReadAt : c.bReadAt)) later(() => deliverLive(me, { t: "dm" }, -1));
  await db
    .update(conversations)
    .set(side(c, me) === "a" ? { aHiddenAt: new Date(), aReadAt: new Date() } : { bHiddenAt: new Date(), bReadAt: new Date() })
    .where(eq(conversations.id, id));
  return true;
}

export async function setBlock(me: string, other: string, on: boolean): Promise<boolean> {
  if (me === other) return false;
  if (on) await db.insert(userBlocks).values({ blockerId: me, blockedId: other }).onConflictDoNothing();
  else await db.delete(userBlocks).where(and(eq(userBlocks.blockerId, me), eq(userBlocks.blockedId, other)));
  return true;
}

export async function listBlocked(me: string) {
  return db
    .select({ id: users.id, name: users.name, image: users.image, at: userBlocks.createdAt })
    .from(userBlocks)
    .innerJoin(users, eq(users.id, userBlocks.blockedId))
    .where(eq(userBlocks.blockerId, me))
    .orderBy(desc(userBlocks.createdAt));
}

export async function getMessagesFrom(me: string): Promise<MessagesFrom> {
  const [r] = await db.select({ v: profiles.messagesFrom }).from(profiles).where(eq(profiles.userId, me));
  return (MESSAGES_FROM as readonly string[]).includes(r?.v ?? "") ? (r!.v as MessagesFrom) : "all";
}

export async function setMessagesFrom(me: string, v: MessagesFrom) {
  await db.insert(profiles).values({ userId: me, messagesFrom: v }).onConflictDoUpdate({ target: profiles.userId, set: { messagesFrom: v, updatedAt: new Date() } });
}

/** A reported message, for staff: the message and the one before and after it, nothing more. */
export async function reportedMessage(id: string) {
  const [m] = await db.select().from(messages).where(eq(messages.id, id));
  return m ?? null;
}

/** Whether `userId` can see (and so report) this message: they are in the conversation and didn't write it. */
export async function canReportMessage(userId: string, messageId: string): Promise<boolean> {
  const [r] = await db
    .select({ sender: messages.senderId, a: conversations.userA, b: conversations.userB })
    .from(messages)
    .innerJoin(conversations, eq(conversations.id, messages.conversationId))
    .where(eq(messages.id, messageId));
  return !!r && r.sender !== userId && (r.a === userId || r.b === userId);
}
