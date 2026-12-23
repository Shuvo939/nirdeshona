import "server-only";

import { and, desc, eq, gt, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { forumAnswers, forumGroups, forumThreads, forumVotes, groupMembers, threadFollows, users } from "@/lib/db/schema";
import { hasBadWords } from "@/lib/community/moderation";
import { notify } from "@/lib/community/notify";
import type { Locale } from "@/lib/i18n/config";

import { excerpt, normalizeTags, searchWords } from "./rules";

/*
 * Community Q&A and group posts (Step 11). Reads for lists come back as plain cards; counters on
 * the thread row (answers, comments, score) are kept in step here so lists never count rows.
 * Anonymous posts hide the author from everyone but staff.
 */

export type Author = { id: string; name: string; image: string | null; username: string | null; role: string };

export type ThreadCard = {
  id: string;
  kind: "question" | "post";
  title: string | null;
  excerpt: string;
  tags: string[];
  anonymous: boolean;
  author: Author | null;
  group: { slug: string; nameBn: string; nameEn: string } | null;
  answerCount: number;
  commentCount: number;
  score: number;
  viewCount: number;
  solved: boolean;
  faq: boolean;
  pinned: boolean;
  status: string;
  createdAt: string;
  lastActivityAt: string;
};

const authorCols = { id: users.id, name: users.name, image: users.image, username: users.username, role: users.role };
const live = or(eq(forumThreads.status, "open"), eq(forumThreads.status, "closed"));

function toCard(
  r: { t: typeof forumThreads.$inferSelect; a: Author | null; g: { slug: string | null; nameBn: string | null; nameEn: string | null } | null },
  staff = false,
): ThreadCard {
  const t = r.t;
  return {
    id: t.id,
    kind: t.kind,
    title: t.title,
    excerpt: excerpt(t.body),
    tags: t.tags,
    anonymous: t.anonymous,
    author: t.anonymous && !staff ? null : r.a,
    group: r.g?.slug ? { slug: r.g.slug, nameBn: r.g.nameBn ?? "", nameEn: r.g.nameEn ?? "" } : null,
    answerCount: t.answerCount,
    commentCount: t.commentCount,
    score: t.score,
    viewCount: t.viewCount,
    solved: !!t.acceptedAnswerId,
    faq: t.faq,
    pinned: t.pinned,
    status: t.status,
    createdAt: t.createdAt.toISOString(),
    lastActivityAt: t.lastActivityAt.toISOString(),
  };
}

function cardQuery() {
  return db
    .select({ t: forumThreads, a: authorCols, g: { slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn, avatarKey: forumGroups.avatarKey } })
    .from(forumThreads)
    .innerJoin(users, eq(users.id, forumThreads.authorId))
    .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId));
}

export type QuestionSort = "active" | "new" | "top" | "unanswered" | "solved";

/** Questions for the Q&A page. */
export async function listQuestions(o: { sort?: QuestionSort; tag?: string | null; q?: string | null; limit?: number; offset?: number; authorId?: string }) {
  const where: (SQL | undefined)[] = [eq(forumThreads.kind, "question"), live];
  if (o.tag) where.push(sql`${o.tag} = any(${forumThreads.tags})`);
  if (o.authorId) where.push(eq(forumThreads.authorId, o.authorId));
  if (o.sort === "unanswered") where.push(eq(forumThreads.answerCount, 0));
  if (o.sort === "solved") where.push(sql`${forumThreads.acceptedAnswerId} is not null`);
  const words = o.q ? searchWords(o.q) : [];
  if (words.length) where.push(sql`to_tsvector('simple', coalesce(${forumThreads.title}, '') || ' ' || ${forumThreads.body}) @@ to_tsquery('simple', ${words.map((w) => `${w}:*`).join(" & ")})`);
  const order =
    o.sort === "new" || o.sort === "unanswered"
      ? [desc(forumThreads.createdAt)]
      : o.sort === "top"
        ? [desc(forumThreads.score), desc(forumThreads.answerCount), desc(forumThreads.createdAt)]
        : [desc(forumThreads.pinned), desc(forumThreads.lastActivityAt)];
  const rows = await cardQuery()
    .where(and(...where))
    .orderBy(...order)
    .limit(o.limit ?? 20)
    .offset(o.offset ?? 0);
  return rows.map((r) => toCard(r));
}

/** Questions that look like this text (for "already asked?" while typing, and "related"). */
export async function similarQuestions(text: string, limit = 5, notId?: string) {
  const words = searchWords(text);
  if (!words.length) return [];
  const query = words.map((w) => `${w}:*`).join(" | ");
  const doc = sql`to_tsvector('simple', coalesce(${forumThreads.title}, '') || ' ' || ${forumThreads.body})`;
  const rows = await db
    .select({ id: forumThreads.id, title: forumThreads.title, answers: forumThreads.answerCount, solved: sql<boolean>`${forumThreads.acceptedAnswerId} is not null` })
    .from(forumThreads)
    .where(and(eq(forumThreads.kind, "question"), live, notId ? ne(forumThreads.id, notId) : undefined, sql`${doc} @@ to_tsquery('simple', ${query})`))
    .orderBy(sql`ts_rank(${doc}, to_tsquery('simple', ${query})) desc`, desc(forumThreads.answerCount))
    .limit(limit);
  return rows;
}

/** Tags in use, most used first. */
export async function popularTags(limit = 20): Promise<{ tag: string; n: number }[]> {
  const rows = await db.execute<{ tag: string; n: number }>(sql`
    select tag, count(*)::int as n from forum_threads, unnest(tags) as tag
    where kind = 'question' and status in ('open', 'closed')
    group by tag order by n desc, tag limit ${limit}`);
  return [...rows];
}

/** Members with the most helpful answers in the last 30 days. */
export async function topHelpers(limit = 5) {
  const rows = await db.execute<{ id: string; name: string; image: string | null; username: string | null; role: string; answers: number; accepted: number }>(sql`
    select u.id, u.name, u.image, u.username, u.role, count(*)::int as answers,
      count(*) filter (where t.accepted_answer_id = a.id)::int as accepted
    from forum_answers a join users u on u.id = a.author_id join forum_threads t on t.id = a.thread_id
    where a.status = 'visible' and not a.anonymous and a.created_at > now() - interval '30 days'
    group by u.id order by accepted desc, answers desc limit ${limit}`);
  return [...rows];
}

export type AnswerItem = {
  id: string;
  body: string;
  score: number;
  anonymous: boolean;
  author: Author | null;
  mine: boolean;
  accepted: boolean;
  myVote: number;
  createdAt: string;
  editedAt: string | null;
};

/** A thread with its answers (best first, then by score) and the viewer's votes and follow. */
export async function getThread(id: string, viewer: { id: string; staff: boolean } | null) {
  const [row] = await cardQuery().where(eq(forumThreads.id, id));
  if (!row) return null;
  const t = row.t;
  const mine = viewer?.id === t.authorId;
  if (t.status === "deleted" || (t.status === "hidden" && !viewer?.staff && !mine)) return null;
  const staff = !!viewer?.staff;
  const answers = await db
    .select({ a: forumAnswers, u: authorCols })
    .from(forumAnswers)
    .innerJoin(users, eq(users.id, forumAnswers.authorId))
    .where(and(eq(forumAnswers.threadId, id), eq(forumAnswers.status, "visible")))
    .orderBy(desc(sql`${forumAnswers.id} = ${t.acceptedAnswerId ?? sql`null`}::uuid`), desc(forumAnswers.score), forumAnswers.createdAt);
  let votes = new Map<string, number>();
  let following = false;
  if (viewer) {
    const ids = [id, ...answers.map((a) => a.a.id)];
    const [v, f] = await Promise.all([
      db.select({ id: forumVotes.targetId, value: forumVotes.value }).from(forumVotes).where(and(eq(forumVotes.userId, viewer.id), inArray(forumVotes.targetId, ids))),
      db.select({ u: threadFollows.userId }).from(threadFollows).where(and(eq(threadFollows.threadId, id), eq(threadFollows.userId, viewer.id))),
    ]);
    votes = new Map(v.map((x) => [x.id, x.value]));
    following = f.length > 0;
  }
  return {
    thread: { ...toCard(row, staff), body: t.body, authorId: mine || staff ? t.authorId : null, mine, myVote: votes.get(id) ?? 0, following, editedAt: t.editedAt?.toISOString() ?? null, groupId: t.groupId },
    answers: answers.map(
      (r): AnswerItem => ({
        id: r.a.id,
        body: r.a.body,
        score: r.a.score,
        anonymous: r.a.anonymous,
        author: r.a.anonymous && !staff ? null : r.u,
        mine: viewer?.id === r.a.authorId,
        accepted: r.a.id === t.acceptedAnswerId,
        myVote: votes.get(r.a.id) ?? 0,
        createdAt: r.a.createdAt.toISOString(),
        editedAt: r.a.editedAt?.toISOString() ?? null,
      }),
    ),
  };
}

export type ForumError = "bad_words" | "not_found" | "forbidden" | "slow" | "duplicate" | "closed" | "not_member" | "own";

const SLOW_MS = 30_000;

/** New question or group post. Questions need a title; posts need a group the author belongs to. */
export async function createThread(
  user: { id: string; staff: boolean },
  input: { kind: "question" | "post"; title?: string | null; body: string; tags?: string[] | string; anonymous?: boolean; groupId?: string | null; locale: Locale },
): Promise<{ ok: true; id: string } | { ok: false; error: ForumError }> {
  const text = `${input.title ?? ""}\n${input.body}`;
  if (hasBadWords(text)) return { ok: false, error: "bad_words" };
  if (input.groupId) {
    const [m] = await db
      .select({ banned: groupMembers.banned })
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, user.id)));
    if (!m || m.banned) return { ok: false, error: "not_member" };
  }
  // A post without a group is the member's own post: on their profile and in the feed.
  if (!user.staff) {
    const [last] = await db
      .select({ at: forumThreads.createdAt, title: forumThreads.title, body: forumThreads.body })
      .from(forumThreads)
      .where(eq(forumThreads.authorId, user.id))
      .orderBy(desc(forumThreads.createdAt))
      .limit(1);
    if (last && Date.now() - last.at.getTime() < SLOW_MS) return { ok: false, error: "slow" };
    if (last && last.body === input.body && (last.title ?? "") === (input.title ?? "")) return { ok: false, error: "duplicate" };
  }
  const [row] = await db
    .insert(forumThreads)
    .values({
      kind: input.kind,
      groupId: input.groupId ?? null,
      authorId: user.id,
      anonymous: !!input.anonymous,
      title: input.kind === "question" ? (input.title ?? "").trim() : null,
      body: input.body.trim(),
      tags: normalizeTags(input.tags ?? []),
      locale: input.locale,
    })
    .returning({ id: forumThreads.id });
  await db.insert(threadFollows).values({ threadId: row.id, userId: user.id }).onConflictDoNothing();
  if (input.groupId) await db.update(forumGroups).set({ postCount: sql`${forumGroups.postCount} + 1` }).where(eq(forumGroups.id, input.groupId));
  return { ok: true, id: row.id };
}

export async function editThread(user: { id: string; staff: boolean }, id: string, input: { title?: string | null; body: string; tags?: string[] | string }) {
  const [t] = await db.select().from(forumThreads).where(eq(forumThreads.id, id));
  if (!t || t.status === "deleted") return { ok: false as const, error: "not_found" as ForumError };
  if (t.authorId !== user.id && !user.staff) return { ok: false as const, error: "forbidden" as ForumError };
  if (hasBadWords(`${input.title ?? ""}\n${input.body}`)) return { ok: false as const, error: "bad_words" as ForumError };
  await db
    .update(forumThreads)
    .set({ title: t.kind === "question" ? (input.title ?? t.title) : null, body: input.body.trim(), tags: input.tags === undefined ? t.tags : normalizeTags(input.tags), editedAt: new Date() })
    .where(eq(forumThreads.id, id));
  return { ok: true as const };
}

/** The author removes their thread (soft); staff hide, close or reopen. */
export async function setThreadStatus(user: { id: string; staff: boolean }, id: string, status: "open" | "closed" | "hidden" | "deleted") {
  const [t] = await db.select({ authorId: forumThreads.authorId, status: forumThreads.status, groupId: forumThreads.groupId }).from(forumThreads).where(eq(forumThreads.id, id));
  if (!t) return false;
  const own = t.authorId === user.id;
  if (!(user.staff || (own && status === "deleted"))) return false;
  // "Deleted" is only ever the author's own act (it goes to their Trash); staff removing someone
  // else's post hide it instead, so it stays in moderation and never lands in the author's bin.
  if (status === "deleted" && !own) status = "hidden";
  if (status === "deleted" && t.status === "deleted") return true;
  await db
    .update(forumThreads)
    .set(
      status === "deleted"
        ? { status, deletedAt: new Date(), trashedFrom: t.status }
        : { status, deletedAt: null, trashedFrom: null },
    )
    .where(eq(forumThreads.id, id));
  if (t.groupId && status === "deleted" && t.status !== "deleted") {
    await db.update(forumGroups).set({ postCount: sql`greatest(${forumGroups.postCount} - 1, 0)` }).where(eq(forumGroups.id, t.groupId));
  }
  return true;
}

export async function setThreadFlags(id: string, flags: { faq?: boolean; pinned?: boolean }) {
  await db.update(forumThreads).set(flags).where(eq(forumThreads.id, id));
}

const threadHref = (t: { id: string }) => `/community/questions/${t.id}`;

/** An answer to a question. The asker and followers hear about it. */
export async function addAnswer(user: { id: string; name: string; staff: boolean }, threadId: string, body: string, anonymous: boolean, locale: Locale) {
  if (hasBadWords(body)) return { ok: false as const, error: "bad_words" as ForumError };
  const [t] = await db.select().from(forumThreads).where(eq(forumThreads.id, threadId));
  if (!t || t.kind !== "question" || (t.status !== "open" && !user.staff)) return { ok: false as const, error: (t?.status === "closed" ? "closed" : "not_found") as ForumError };
  if (!user.staff) {
    const [last] = await db.select({ at: forumAnswers.createdAt, body: forumAnswers.body }).from(forumAnswers).where(eq(forumAnswers.authorId, user.id)).orderBy(desc(forumAnswers.createdAt)).limit(1);
    if (last && Date.now() - last.at.getTime() < SLOW_MS) return { ok: false as const, error: "slow" as ForumError };
    if (last && last.body === body) return { ok: false as const, error: "duplicate" as ForumError };
  }
  const [row] = await db.insert(forumAnswers).values({ threadId, authorId: user.id, anonymous, body: body.trim() }).returning({ id: forumAnswers.id });
  await db.update(forumThreads).set({ answerCount: sql`${forumThreads.answerCount} + 1`, lastActivityAt: new Date() }).where(eq(forumThreads.id, threadId));
  await db.insert(threadFollows).values({ threadId, userId: user.id }).onConflictDoNothing();
  const who = anonymous ? (locale === "en" ? "Someone" : "একজন") : user.name;
  const followers = await db.select({ u: threadFollows.userId }).from(threadFollows).where(and(eq(threadFollows.threadId, threadId), ne(threadFollows.userId, user.id)));
  for (const f of followers.slice(0, 200)) {
    await notify(f.u, {
      kind: "comment_reply",
      title: f.u === t.authorId ? (locale === "en" ? `${who} answered your question` : `${who} আপনার প্রশ্নের উত্তর দিয়েছেন`) : locale === "en" ? `New answer: ${t.title}` : `নতুন উত্তর: ${t.title}`,
      body: `${t.title ?? ""}: ${excerpt(body, 140)}`,
      email: {
        title: f.u === t.authorId ? `${anonymous ? "Someone" : user.name} answered your question` : `New answer to a question you follow`,
        body: `${t.title ? `“${t.title}”\n\n` : ""}${excerpt(body, 280)}`,
      },
      href: `${threadHref(t)}#answer-${row.id}`,
    });
  }
  return { ok: true as const, id: row.id };
}

export async function editAnswer(user: { id: string; staff: boolean }, id: string, body: string) {
  const [a] = await db.select({ authorId: forumAnswers.authorId }).from(forumAnswers).where(and(eq(forumAnswers.id, id), eq(forumAnswers.status, "visible")));
  if (!a) return { ok: false as const, error: "not_found" as ForumError };
  if (a.authorId !== user.id && !user.staff) return { ok: false as const, error: "forbidden" as ForumError };
  if (hasBadWords(body)) return { ok: false as const, error: "bad_words" as ForumError };
  await db.update(forumAnswers).set({ body: body.trim(), editedAt: new Date() }).where(eq(forumAnswers.id, id));
  return { ok: true as const };
}

/** The author deletes their answer, staff hide one. The best-answer mark goes with it. */
export async function removeAnswer(user: { id: string; staff: boolean }, id: string) {
  const [a] = await db.select().from(forumAnswers).where(and(eq(forumAnswers.id, id), eq(forumAnswers.status, "visible")));
  if (!a || (a.authorId !== user.id && !user.staff)) return false;
  await db
    .update(forumAnswers)
    .set({ status: a.authorId === user.id ? "deleted" : "hidden", deletedAt: new Date() })
    .where(eq(forumAnswers.id, id));
  await db
    .update(forumThreads)
    .set({
      answerCount: sql`greatest(${forumThreads.answerCount} - 1, 0)`,
      acceptedAnswerId: sql`case when ${forumThreads.acceptedAnswerId} = ${id}::uuid then null else ${forumThreads.acceptedAnswerId} end`,
    })
    .where(eq(forumThreads.id, a.threadId));
  return true;
}

/** The asker (or staff) marks the best answer — it is pinned on top; null unmarks it. */
export async function acceptAnswer(user: { id: string; name: string; staff: boolean }, threadId: string, answerId: string | null, locale: Locale) {
  const [t] = await db.select().from(forumThreads).where(eq(forumThreads.id, threadId));
  if (!t || t.kind !== "question") return { ok: false as const, error: "not_found" as ForumError };
  if (t.authorId !== user.id && !user.staff) return { ok: false as const, error: "forbidden" as ForumError };
  let answerAuthor: string | null = null;
  if (answerId) {
    const [a] = await db.select({ authorId: forumAnswers.authorId }).from(forumAnswers).where(and(eq(forumAnswers.id, answerId), eq(forumAnswers.threadId, threadId), eq(forumAnswers.status, "visible")));
    if (!a) return { ok: false as const, error: "not_found" as ForumError };
    answerAuthor = a.authorId;
  }
  await db.update(forumThreads).set({ acceptedAnswerId: answerId, lastActivityAt: new Date() }).where(eq(forumThreads.id, threadId));
  if (answerId && answerAuthor && answerAuthor !== user.id) {
    await notify(answerAuthor, {
      kind: "comment_reply",
      title: locale === "en" ? "Your answer was marked the best answer 🎉" : "আপনার উত্তর সেরা উত্তর হিসেবে বাছাই হয়েছে 🎉",
      body: t.title,
      email: { title: "Your answer was marked the best answer", body: `${t.title ? `On “${t.title}”. ` : ""}Thank you for helping — it now shows at the top of the thread.` },
      href: `${threadHref(t)}#answer-${answerId}`,
    });
  }
  return { ok: true as const };
}

/**
 * Vote on a question or answer (−1, 0, 1); posts take likes (1 or 0). A member may like their own post
 * (as on Facebook; it earns no points — lib/points leaves self-votes out), but not vote on their own
 * question or answer, where the score orders the answers.
 */
export async function vote(userId: string, type: "thread" | "answer", id: string, value: -1 | 0 | 1) {
  const table = type === "thread" ? forumThreads : forumAnswers;
  const [target] = await db.select({ authorId: table.authorId }).from(table).where(eq(table.id, id));
  if (!target) return { ok: false as const, error: "not_found" as ForumError };
  if (target.authorId === userId) {
    const [t] = type === "thread" ? await db.select({ kind: forumThreads.kind }).from(forumThreads).where(eq(forumThreads.id, id)) : [];
    if (t?.kind !== "post") return { ok: false as const, error: "own" as ForumError };
    if (value < 0) return { ok: false as const, error: "own" as ForumError };
  }
  const [cur] = await db
    .select({ value: forumVotes.value })
    .from(forumVotes)
    .where(and(eq(forumVotes.userId, userId), eq(forumVotes.targetType, type), eq(forumVotes.targetId, id)));
  const before = cur?.value ?? 0;
  if (before === value) return { ok: true as const, delta: 0 };
  if (value === 0) await db.delete(forumVotes).where(and(eq(forumVotes.userId, userId), eq(forumVotes.targetType, type), eq(forumVotes.targetId, id)));
  else
    await db
      .insert(forumVotes)
      .values({ userId, targetType: type, targetId: id, value })
      .onConflictDoUpdate({ target: [forumVotes.userId, forumVotes.targetType, forumVotes.targetId], set: { value, createdAt: new Date() } });
  const delta = value - before;
  await db.update(table).set({ score: sql`${table.score} + ${delta}` }).where(eq(table.id, id));
  return { ok: true as const, delta };
}

export async function toggleFollow(userId: string, threadId: string): Promise<boolean> {
  const del = await db.delete(threadFollows).where(and(eq(threadFollows.threadId, threadId), eq(threadFollows.userId, userId))).returning({ u: threadFollows.userId });
  if (del.length) return false;
  await db.insert(threadFollows).values({ threadId, userId }).onConflictDoNothing();
  return true;
}

/** Count one view per reader per day on the client side; here just add it. */
export async function addThreadView(id: string) {
  await db.update(forumThreads).set({ viewCount: sql`${forumThreads.viewCount} + 1` }).where(eq(forumThreads.id, id));
}

/** Keep the thread's comment counter in step after a comment is added or removed. */
export async function syncThreadComments(threadId: string) {
  await db.execute(sql`update forum_threads set comment_count = (select count(*) from comments where thread_id = ${threadId} and status = 'visible'), last_activity_at = now() where id = ${threadId}`);
}

/** Staff list for moderation: recent threads of any status. */
export async function recentThreadsForStaff(limit = 100) {
  const rows = await cardQuery()
    .where(isNull(forumThreads.deletedAt))
    .orderBy(desc(forumThreads.createdAt))
    .limit(limit);
  return rows.map((r) => toCard(r, true));
}

/** FAQ: questions staff picked, with their best (or top) answer. */
export async function faqEntries(limit = 100) {
  const rows = await db.execute<{ id: string; title: string; tags: string[]; answer: string | null }>(sql`
    select t.id, t.title, t.tags,
      coalesce((select body from forum_answers where id = t.accepted_answer_id and status = 'visible'),
               (select body from forum_answers where thread_id = t.id and status = 'visible' order by score desc, created_at limit 1)) as answer
    from forum_threads t where t.faq and t.kind = 'question' and t.status in ('open', 'closed')
    order by t.score desc, t.created_at limit ${limit}`);
  return [...rows];
}

/** Recent questions since a time (for the feed). */
export async function questionsSince(since: Date, limit = 10) {
  const rows = await cardQuery()
    .where(and(eq(forumThreads.kind, "question"), live, gt(forumThreads.lastActivityAt, since)))
    .orderBy(desc(forumThreads.lastActivityAt))
    .limit(limit);
  return rows.map((r) => toCard(r));
}
