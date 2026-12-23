import { sql } from "drizzle-orm";
import { boolean, index, integer, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Community (Step 11): questions and answers, discussion groups and their posts.
 * A "thread" is either a question (title, answers, a best answer) or a group post (a status-style
 * post with comments). Comments on threads use the shared `comments` table (threadId).
 * Counters on the thread are kept in step by the write paths, so lists need no joins.
 */

export const threadKind = pgEnum("thread_kind", ["question", "post"]);
export const threadStatus = pgEnum("thread_status", ["open", "closed", "hidden", "deleted"]);

/** Discussion groups: SSC / HSC / Admission × streams, general chat … Anyone can join a public group. */
export const forumGroups = pgTable(
  "forum_groups",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    nameBn: text().notNull(),
    nameEn: text().notNull(),
    descriptionBn: text(),
    descriptionEn: text(),
    rulesBn: text(), // one rule per line, pinned at the top of the group
    rulesEn: text(),
    icon: text(), // lucide icon name
    cover: text(), // image URL (old; coverKey wins)
    coverKey: text(), // R2 key of the cover (covers/…), set by an admin on the group page
    avatarKey: text(), // R2 key of the group's picture (avatars/…)
    category: text().notNull().default("general"), // ssc | hsc | admission | job | general
    memberCount: integer().notNull().default(0),
    postCount: integer().notNull().default(0),
    active: boolean().notNull().default(true),
    sort: integer().notNull().default(0),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.active, t.sort)],
);

export const groupMembers = pgTable(
  "group_members",
  {
    groupId: uuid()
      .notNull()
      .references(() => forumGroups.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text().notNull().default("member"), // member | moderator
    banned: boolean().notNull().default(false),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.userId] }), index().on(t.userId)],
);

export const forumThreads = pgTable(
  "forum_threads",
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: threadKind().notNull(),
    groupId: uuid().references(() => forumGroups.id, { onDelete: "cascade" }),
    authorId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Shown as "Anonymous" to everyone but staff; the author still owns it. */
    anonymous: boolean().notNull().default(false),
    title: text(), // questions only
    body: text().notNull().default(""),
    tags: text().array().notNull().default(sql`'{}'::text[]`),
    locale: text().notNull().default("bn"),
    status: threadStatus().notNull().default("open"),
    pinned: boolean().notNull().default(false),
    /** Staff picked it for the FAQ page ("সচরাচর জিজ্ঞাসা"). */
    faq: boolean().notNull().default(false),
    acceptedAnswerId: uuid(),
    answerCount: integer().notNull().default(0),
    commentCount: integer().notNull().default(0),
    score: integer().notNull().default(0),
    viewCount: integer().notNull().default(0),
    lastActivityAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp({ withTimezone: true }),
    deletedAt: timestamp({ withTimezone: true }),
    /** The status it had when its author deleted it, so a restore from the Trash puts it back. */
    trashedFrom: threadStatus(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index().on(t.kind, t.status, t.lastActivityAt),
    index().on(t.groupId, t.status, t.createdAt),
    index().on(t.authorId, t.createdAt),
    index("forum_threads_faq_idx").on(t.faq).where(sql`${t.faq}`),
    index("forum_threads_search_idx").using("gin", sql`to_tsvector('simple', coalesce(${t.title}, '') || ' ' || ${t.body})`),
  ],
);

export const forumAnswers = pgTable(
  "forum_answers",
  {
    id: uuid().primaryKey().defaultRandom(),
    threadId: uuid()
      .notNull()
      .references(() => forumThreads.id, { onDelete: "cascade" }),
    authorId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    anonymous: boolean().notNull().default(false),
    body: text().notNull(),
    score: integer().notNull().default(0),
    status: text().notNull().default("visible"), // visible | hidden | deleted
    editedAt: timestamp({ withTimezone: true }),
    deletedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.threadId, t.status, t.score), index().on(t.authorId, t.createdAt)],
);

/** Up / down votes on questions and answers, likes on group posts (value 1). */
export const forumVotes = pgTable(
  "forum_votes",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: text().notNull(), // thread | answer
    targetId: uuid().notNull(),
    value: smallint().notNull(),
    /** For a like on a post or question: which reaction (like, love, helpful…); null = like. */
    reaction: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.targetType, t.targetId] }), index().on(t.targetType, t.targetId)],
);

/** Posts and questions a member saved ("Save" on a card), shown under Saved in the dashboard. */
export const threadBookmarks = pgTable(
  "thread_bookmarks",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    threadId: uuid()
      .notNull()
      .references(() => forumThreads.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.threadId] }), index().on(t.userId, t.createdAt)],
);

/** Following a thread: new answers and the best answer are notified. */
export const threadFollows = pgTable(
  "thread_follows",
  {
    threadId: uuid()
      .notNull()
      .references(() => forumThreads.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.threadId, t.userId] }), index().on(t.userId)],
);
