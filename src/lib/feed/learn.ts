import { memo } from "@/lib/memo";
import "server-only";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { articleTags, articles, categories, feedInterests, feedItemState, feedMemoryTrash, forumGroups, forumThreads, profileExperiences, profiles, tags, users } from "@/lib/db/schema";
import { isStuckKey, STUCK_KEY, STUCK_STEP } from "@/lib/help/chat-signals";
import type { Locale } from "@/lib/i18n/config";

import { quoteMeta, sayingNames } from "@/lib/quotes/meta";

import { aboutTopics } from "./about";
import { alikeItems, topicsByMeaning } from "@/lib/meaning/feed";

import { autoTopics, topicsOfText } from "./auto-topics";
import { keywordsOf } from "./keywords";
import { autoTopicNames, topicVocab } from "./topics";

import { deltasFor, HALF_LIFE_DAYS, MUTED, rankGroups, SAID, SAYING, tagTopic, toProfile, type GroupLike, type FeedEvent, type ItemKind, type ItemMeta, type Profile } from "./learn-rules";

/*
 * The feed's memory of a signed-in member (tables feed_interests, feed_item_state). The browser
 * reports what the reader did (lib/feed/signals.ts → /api/feed/events); here each post's topics,
 * writer and kind are looked up — never taken from the browser — and the interest scores move.
 * Nothing personal is stored beyond ids and numbers, and nothing leaves the database.
 */

const T = "t:";
/** A quote (lib/quotes): "s:<id>". */
const S = "s:";
const FADE = sql.raw(`power(0.5, extract(epoch from (now() - feed_interests.updated_at)) / ${HALF_LIFE_DAYS * 86400})`);

/** Topics, writer and kind of feed items ("<article id>", "t:<thread id>" or "s:<quote id>"). */
export async function itemMeta(ids: string[]): Promise<Map<string, ItemMeta>> {
  const out = new Map<string, ItemMeta>();
  const uuid = /^[0-9a-f-]{36}$/i;
  const tIds = ids.filter((x) => x.startsWith(T)).map((x) => x.slice(2)).filter((x) => uuid.test(x));
  const aIds = ids.filter((x) => !x.startsWith(T) && uuid.test(x));
  const sIds = ids.filter((x) => x.startsWith(S)).map((x) => x.slice(2)).filter((x) => uuid.test(x));
  // A quote about faith or politics isn't in here at all: nothing is kept about it.
  for (const q of await quoteMeta(sIds)) out.set(S + q.id, q.meta);
  const [threads, arts, artTags] = await Promise.all([
    tIds.length
      ? db
          .select({ id: forumThreads.id, kind: forumThreads.kind, group: forumGroups.slug, tags: forumThreads.tags, author: forumThreads.authorId, anonymous: forumThreads.anonymous, title: forumThreads.title, text: sql<string>`left(${forumThreads.body}, 700)` })
          .from(forumThreads)
          .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
          .where(inArray(forumThreads.id, tIds))
      : [],
    aIds.length
      ? db.select({ id: articles.id, cat: categories.slug, author: articles.authorId, title: articles.title, excerpt: articles.excerpt }).from(articles).leftJoin(categories, eq(categories.id, articles.categoryId)).where(inArray(articles.id, aIds))
      : [],
    aIds.length ? db.select({ id: articleTags.articleId, slug: tags.slug }).from(articleTags).innerJoin(tags, eq(tags.id, articleTags.tagId)).where(inArray(articleTags.articleId, aIds)) : [],
  ]);
  const [vocab, meant] = await Promise.all([threads.length || arts.length ? topicVocab() : [], threads.length ? topicsByMeaning() : new Map<string, string>()]);
  for (const t of threads) {
    const kind: ItemKind = "post";
    const topics = [t.group, ...t.tags.map(tagTopic), ...topicsOfText(t.text ?? "", vocab, t.title ?? "", meant.get(t.id))].filter((x): x is string => !!x);
    // An anonymous post still teaches its topic, never who wrote it.
    out.set(T + t.id, { topics, words: keywordsOf(t.title ?? "", t.text ?? ""), author: t.anonymous ? null : t.author, kind });
  }
  for (const a of arts) out.set(a.id, { topics: [a.cat, ...artTags.filter((x) => x.id === a.id).map((x) => `#${x.slug}`), ...autoTopics(a.excerpt ?? "", vocab, a.title)].filter((x): x is string => !!x), words: keywordsOf(a.title, a.excerpt ?? ""), author: a.author, kind: "article" });
  return out;
}

/** The member lets the site learn from what they do (on unless they turned it off in the feed's settings). */
export async function learnsFrom(userId: string): Promise<boolean> {
  const [p] = await db.select({ learn: sql<string | null>`${profiles.prefs}->>'learn'` }).from(profiles).where(eq(profiles.userId, userId));
  return p?.learn !== "false";
}

/** What is like the things they lately liked (lib/meaning/feed.ts); nothing for someone who switched learning off. */
export async function tasteOf(userId: string): Promise<Record<string, number>> {
  try {
    return (await learnsFrom(userId)) ? await alikeItems(userId) : {};
  } catch {
    return {};
  }
}

export type EventIn = { type: FeedEvent; item?: string; ms?: number; topic?: string; author?: string; /** A search: read for its topics and words, not kept. */ q?: string; /** Asked Disha about something they are stuck in. */ stuck?: string };

const valuesOf = (rows: ReturnType<typeof sql>[]) => sql.join(rows, sql`, `);

/** Stores a batch of what the reader did. Unknown posts are skipped; the reader's own posts teach nothing. */
export async function recordEvents(userId: string, all: EventIn[]): Promise<void> {
  const events = (await learnsFrom(userId)) ? all : all.filter((e) => SAID.includes(e.type));
  if (!events.length) return;
  const items = [...new Set(events.map((e) => e.item).filter((x): x is string => !!x))];
  const meta = items.length ? await itemMeta(items) : new Map<string, ItemMeta>();

  const add: Record<string, number> = {};
  const state = new Map<string, { seen: number; dwell: number; opened: boolean; hidden?: boolean }>();
  const set: { key: string; score: number | null; floor?: boolean }[] = [];
  for (const e of events) {
    if (e.item) {
      const m = meta.get(e.item);
      if (!m || m.author === userId) continue;
      const s = state.get(e.item) ?? { seen: 0, dwell: 0, opened: false };
      if (e.type === "impression") s.seen += 1;
      if (e.type === "dwell") s.dwell += Math.min(10 * 60_000, Math.max(0, e.ms ?? 0));
      if (e.type === "open" || e.type === "read") s.opened = true;
      if (e.type === "hide" || e.type === "less") s.hidden = true;
      if (e.type === "unhide") s.hidden = false;
      state.set(e.item, s);
      for (const [k, v] of Object.entries(deltasFor(e.type, m, e.ms))) add[k] = (add[k] ?? 0) + v;
    }
    if (e.topic) {
      const key = T + e.topic;
      if (e.type === "not_topic") set.push({ key, score: -60 });
      if (e.type === "follow_topic") set.push({ key, score: 25, floor: true });
      if (e.type === "unfollow_topic") set.push({ key, score: null });
      if (e.type === "boost_topic") add[key] = (add[key] ?? 0) + 8;
      if (e.type === "lower_topic") add[key] = (add[key] ?? 0) - 8;
      // A visit is a quiet yes; several in one batch count as a few, not as many.
      if (e.type === "visit") add[key] = Math.min(3, (add[key] ?? 0) + 1);
      // Asked Disha: only a subject or an exam we have, and a few at most however many questions came together.
      if (e.type === "ask" && /^(sub|lvl):/.test(e.topic) && (await topicVocab()).some((v) => v.key === e.topic)) add[key] = Math.min(3, (add[key] ?? 0) + 1);
    }
    if (e.type === "ask" && e.stuck && isStuckKey(e.stuck)) add[STUCK_KEY + e.stuck] = Math.min(2 * STUCK_STEP, (add[STUCK_KEY + e.stuck] ?? 0) + STUCK_STEP);
    if (e.type === "search" && e.q) {
      for (const k of autoTopics(e.q, await topicVocab())) add[T + k] = (add[T + k] ?? 0) + 1.5;
      for (const w of keywordsOf(e.q)) add[`w:${w}`] = (add[`w:${w}`] ?? 0) + 1.5;
    }
    if (e.author && e.author !== userId) {
      if (e.type === "mute") set.push({ key: `a:${e.author}`, score: MUTED * 2 });
      if (e.type === "unmute") set.push({ key: `a:${e.author}`, score: null });
    }
  }

  const deltas = Object.entries(add).filter(([, v]) => Math.abs(v) > 0.001);
  if (deltas.length) {
    await db.execute(sql`
      insert into ${feedInterests} (user_id, key, score, updated_at)
      values ${valuesOf(deltas.map(([k, v]) => sql`(${userId}, ${k}, ${v}, now())`))}
      on conflict (user_id, key) do update set
        score = greatest(-2000, least(400, ${feedInterests.score} * ${FADE} + excluded.score)),
        updated_at = now()`);
  }
  for (const s of set) {
    if (s.score === null) await db.delete(feedInterests).where(and(eq(feedInterests.userId, userId), eq(feedInterests.key, s.key)));
    else
      await db.execute(sql`
        insert into ${feedInterests} (user_id, key, score, updated_at) values (${userId}, ${s.key}, ${s.score}, now())
        on conflict (user_id, key) do update set
          score = ${s.floor ? sql`greatest(${feedInterests.score} * ${FADE}, excluded.score)` : sql`excluded.score`},
          updated_at = now()`);
  }

  const rows = [...state.entries()];
  if (rows.length) {
    await db.execute(sql`
      insert into ${feedItemState} (user_id, item_id, seen, dwell_ms, opened_at, hidden, updated_at)
      values ${valuesOf(rows.map(([id, s]) => sql`(${userId}, ${id}, ${s.seen}, ${s.dwell}, ${s.opened ? sql`now()` : sql`null`}::timestamptz, ${s.hidden ?? false}, now())`))}
      on conflict (user_id, item_id) do update set
        seen = least(1000, ${feedItemState.seen} + excluded.seen),
        dwell_ms = least(2000000000, ${feedItemState.dwellMs} + excluded.dwell_ms),
        opened_at = coalesce(excluded.opened_at, ${feedItemState.openedAt}),
        updated_at = now()`);
    const hides = rows.filter(([, s]) => s.hidden !== undefined);
    for (const [id, s] of hides) await db.update(feedItemState).set({ hidden: s.hidden! }).where(and(eq(feedItemState.userId, userId), eq(feedItemState.itemId, id)));
  }
  // Now and then, drop what is too old to matter.
  if (Math.random() < 0.05) await db.execute(sql`delete from ${feedInterests} where user_id = ${userId} and key like 'w:%' and abs(score) * ${FADE} < 0.3`);
  if (Math.random() < 0.02) await db.execute(sql`delete from ${feedItemState} where user_id = ${userId} and updated_at < now() - interval '180 days'`);
}

export type ItemState = { read: Record<string, number>; seen: Record<string, number>; hidden: string[]; dwell: Record<string, number>; /** Met in the last week, opened or not. */ recent: string[] };

/** What the feed has learned about this member: interests (faded to today) and which posts they already met. */
export async function learned(userId: string, opts: { /** The member's own list shows it even while paused. */ usePaused?: boolean } = {}): Promise<{ profile: Profile; state: ItemState }> {
  const [rows, st] = await Promise.all([
    db.execute<{ key: string; score: number }>(sql`
      select key, (score * ${FADE})::float8 as score from ${feedInterests}
      where user_id = ${userId} order by (key like 'w:%'), abs(score) desc limit 800`),
    db.execute<{ id: string; seen: number; dwell: number; opened: boolean; hidden: boolean; recent: boolean }>(sql`
      select item_id as id, seen, dwell_ms as dwell, opened_at is not null as opened, hidden, updated_at > now() - interval '7 days' as recent from ${feedItemState}
      where user_id = ${userId} and updated_at > now() - interval '120 days'
      order by updated_at desc limit 2000`),
  ]);
  const state: ItemState = { read: {}, seen: {}, hidden: [], dwell: {}, recent: [] };
  for (const r of st) {
    if (r.opened) state.read[r.id] = 1;
    if (r.seen) state.seen[r.id] = r.seen;
    if (r.dwell) state.dwell[r.id] = r.dwell;
    if (r.hidden) state.hidden.push(r.id);
    if (r.recent) state.recent.push(r.id);
  }
  const profile = toProfile(rows.map((r) => ({ key: r.key, score: Number(r.score) })));
  // Learning is paused: what was learned rests untouched, and only "never show me" still counts.
  if (opts.usePaused !== true && !(await learnsFrom(userId))) return { profile: { ...profile, topics: {}, authors: {}, kinds: {}, words: {} }, state };
  return { profile, state };
}

/**
 * "Readers like you also liked": members who engaged with the same posts as this reader (liked,
 * saved, opened or read a while), and what else they engaged with. Item id → how strongly.
 */
export async function peerItems(userId: string): Promise<Record<string, number>> {
  const rows = await db.execute<{ id: string; w: number }>(sql`
    with eng as (
      select user_id as u, article_id::text as item from article_reactions
      union all select user_id, article_id::text from bookmarks
      union all select user_id, 't:' || target_id::text from forum_votes where target_type = 'thread' and value > 0
      union all select user_id, 't:' || thread_id::text from thread_bookmarks
      union all select user_id, item_id from feed_item_state where (opened_at is not null or dwell_ms >= 8000) and updated_at > now() - interval '120 days'
    ),
    mine as (select distinct item from eng where u = ${userId} limit 400),
    peers as (
      select e.u, count(distinct e.item)::int as c from eng e join mine m on m.item = e.item
      where e.u <> ${userId} group by e.u order by c desc limit 60
    )
    select e.item as id, sum(p.c)::int as w from eng e join peers p on p.u = e.u
    where e.item not in (select item from mine)
    group by e.item order by w desc limit 300`);
  return Object.fromEntries(rows.map((r) => [r.id, Number(r.w)]));
}

/** Display names for topics ("ssc-science", "#physics") and writers, for the reader's own lists. */
export async function topicNames(topics: string[], locale: Locale): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const plain = topics.filter((t) => !t.startsWith("#") && !t.includes(":"));
  const tagSlugs = topics.filter((t) => t.startsWith("#")).map((t) => t.slice(1));
  const [groups, cats, tg] = await Promise.all([
    plain.length ? db.select({ slug: forumGroups.slug, bn: forumGroups.nameBn, en: forumGroups.nameEn }).from(forumGroups).where(inArray(forumGroups.slug, plain)) : [],
    plain.length ? db.select({ slug: categories.slug, bn: categories.nameBn, en: categories.nameEn }).from(categories).where(inArray(categories.slug, plain)) : [],
    tagSlugs.length ? db.select({ slug: tags.slug, bn: tags.nameBn, en: tags.nameEn }).from(tags).where(inArray(tags.slug, tagSlugs)) : [],
  ]);
  for (const r of [...cats, ...groups]) out[r.slug] = locale === "en" ? r.en : r.bn;
  Object.assign(out, await sayingNames(topics.filter((t) => t.startsWith(SAYING)), locale).catch(() => ({})));
  for (const r of tg) out[`#${r.slug}`] = locale === "en" ? r.en : r.bn;
  Object.assign(out, await autoTopicNames(topics.filter((t) => t.startsWith("sub:") || t.startsWith("lvl:")), locale).catch(() => ({})));
  for (const t of topics) {
    if (!out[t] && t.startsWith("#")) out[t] = t.slice(1).replace(/-/g, " ");
  }
  return out;
}

/** What orders lists of groups for this member: learned group interest, their level and stream. */
export async function groupContext(userId: string | null) {
  if (!userId) return {};
  const [mem, prof] = await Promise.all([
    learned(userId).catch(() => null),
    db.select({ level: profiles.levelSlug, stream: profiles.groupSlug }).from(profiles).where(eq(profiles.userId, userId)).limit(1),
  ]);
  return { topics: mem?.profile.topics ?? {}, level: prof[0]?.level ?? null, stream: prof[0]?.stream ?? null };
}

/**
 * What a member's profile says (lib/feed/about.ts): class, subjects, goal, chosen sections, and their
 * own words about themselves. Where the feed starts, and a steady small pull after that.
 */
export async function seedTopics(userId: string): Promise<{ topics: Record<string, number>; words: Record<string, number> }> {
  const [[p], jobs, vocab] = await Promise.all([
    db
      .select({ level: profiles.levelSlug, group: profiles.groupSlug, goal: profiles.goal, accountType: profiles.accountType, subjects: profiles.subjectSlugs, interests: profiles.interests, bio: profiles.bio, institution: profiles.institution })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1),
    db.select({ title: profileExperiences.title, org: profileExperiences.org, description: profileExperiences.description }).from(profileExperiences).where(eq(profileExperiences.userId, userId)).limit(10),
    topicVocab(),
  ]);
  const text = [p?.bio, p?.institution, ...jobs.flatMap((j) => [j.title, j.org, j.description])].filter(Boolean).join(". ").slice(0, 3000);
  return aboutTopics({ ...p, text }, vocab);
}

/** Any list of groups in this member's own order (rankGroups). */
export async function personalGroups<G extends GroupLike>(userId: string | null, groups: G[]): Promise<G[]> {
  return rankGroups(groups, await groupContext(userId).catch(() => ({})));
}

/** Topics a reader can pick from to start (groups in their own order, then blog topics). */
export type TopicChoice = { key: string; name: string; kind: "group" | "subject" | "level" | "blog" };

export async function topicChoices(locale: Locale, blogSectionId: string | null, userId: string | null = null): Promise<TopicChoice[]> {
  const [groupRows, cats] = await memo(`topics:choices:${blogSectionId ?? ""}`, 5 * 60_000, () => Promise.all([
    db
      .select({ slug: forumGroups.slug, bn: forumGroups.nameBn, en: forumGroups.nameEn, category: forumGroups.category, memberCount: forumGroups.memberCount, postCount: forumGroups.postCount })
      .from(forumGroups)
      .where(eq(forumGroups.active, true))
      .orderBy(forumGroups.sort)
      .limit(30),
    blogSectionId
      ? db.select({ slug: categories.slug, bn: categories.nameBn, en: categories.nameEn }).from(categories).where(and(eq(categories.sectionId, blogSectionId), eq(categories.isActive, true), isNull(categories.parentId))).limit(30)
      : [],
  ]));
  const [groups, vocab] = await Promise.all([personalGroups(userId, groupRows), topicVocab()]);
  // Subjects and exam levels too (what Q&A and members' posts are ranked by, found in their words).
  const autoKeys = vocab.map((v) => v.key);
  const autoNames = await autoTopicNames(autoKeys, locale).catch(() => ({}) as Record<string, string>);
  // Groups first (what students come for), then the blog's main topics; one chip per name.
  const seen = new Set<string>();
  return [...groups.map((r) => ({ key: r.slug, name: locale === "en" ? r.en : r.bn, kind: "group" as const })), ...autoKeys.filter((k) => autoNames[k]).map((k) => ({ key: k, name: autoNames[k], kind: k.startsWith("lvl:") ? ("level" as const) : ("subject" as const) })), ...cats.map((r) => ({ key: r.slug, name: locale === "en" ? r.en : r.bn, kind: "blog" as const }))]
    .filter((r) => !seen.has(r.key) && !seen.has(r.name) && (seen.add(r.key), seen.add(r.name)))
    .map((r) => r);
}

/** Names and photos of muted writers. */
export async function peopleByIds(ids: string[]) {
  if (!ids.length) return [];
  return db.select({ id: users.id, name: users.name, image: users.image }).from(users).where(inArray(users.id, ids.slice(0, 200)));
}

/** How long a cleared memory was kept (the "start over" button is gone; the feed only pauses). */
const MEMORY_TRASH_DAYS = 30;

/** Cron: cleared memories past their 30 days are gone for good. */
export async function purgeClearedMemory(): Promise<number> {
  const rows = await db.delete(feedMemoryTrash).where(sql`${feedMemoryTrash.clearedAt} < now() - ${`${MEMORY_TRASH_DAYS} days`}::interval`).returning({ id: feedMemoryTrash.userId });
  return rows.length;
}
