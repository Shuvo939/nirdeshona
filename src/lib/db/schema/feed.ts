import { boolean, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * What the feed has learned about a member (lib/feed/learn.ts), so "For you" follows them on every
 * device. Built only from what they do on the site — how long they stay on a post, what they open,
 * like, comment on, save, share or hide, "more / less like this" — never from a form.
 */

/**
 * Interest per key: "t:<topic>" (a blog topic, a group, a tag, "qa"), "a:<member id>" (a writer),
 * "k:<kind>" (article, post, question). Scores fade by half every 45 days (applied on read and on
 * every update), go below zero for "less like this", and very low means "never" (muted / not interested).
 */
export const feedInterests = pgTable(
  "feed_interests",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: text().notNull(),
    score: real().notNull().default(0),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })],
);

/** One member × one feed item ("<article id>" or "t:<thread id>"): shown, how long on screen, opened, hidden. */
export const feedItemState = pgTable(
  "feed_item_state",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemId: text().notNull(),
    seen: integer().notNull().default(0),
    dwellMs: integer().notNull().default(0),
    openedAt: timestamp({ withTimezone: true }),
    hidden: boolean().notNull().default(false),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index().on(t.userId, t.updatedAt)],
);

/**
 * What a member cleared with "start over", kept 30 days so a slip can be taken back
 * (lib/feed/learn.ts clearMemory / restoreMemory). One row per member: the latest clearing.
 */
export const feedMemoryTrash = pgTable(
  "feed_memory_trash",
  {
    userId: text()
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    data: jsonb().$type<{ interests: { key: string; score: number; at: string }[]; items: { id: string; seen: number; dwell: number; opened: string | null; hidden: boolean; at: string }[] }>().notNull(),
    clearedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.clearedAt)],
);

/**
 * How good a thing is for people here, 1–100 (lib/feed/priority.ts): a starting number with its reasons, moved
 * every night by what readers did with it. Items are named as in the feed ("s:<quote id>").
 */
export const feedPriority = pgTable(
  "feed_priority",
  {
    itemId: text().primaryKey(),
    /** "quote" now; posts, exams, courses, groups and tools use the same table. */
    section: text().notNull(),
    start: integer().notNull(),
    /** Why the start is what it is: rule → points. */
    reasons: jsonb().$type<Record<string, number>>().notNull().default({}),
    /** Staff chose the start themselves: the rules leave it alone. */
    byStaff: boolean().notNull().default(false),
    /** Staff: always first, or always last. */
    pin: text().$type<"top" | "bottom">(),
    score: real().notNull(),
    /** People it was shown to and what they did, faded with time; what the score was moved by. */
    people: real().notNull().default(0),
    used: jsonb().$type<Record<string, number>>().notNull().default({}),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.section, t.score)],
);

/**
 * One person did one kind of thing with one item, once. `who` is a keyed hash of the person AND the item, so
 * two rows of one person can't be put together: it counts people, it is no memory of anybody.
 */
export const feedUses = pgTable(
  "feed_uses",
  {
    itemId: text().notNull(),
    who: text().notNull(),
    kind: text().notNull(),
    n: integer().notNull().default(1),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.who, t.kind] }), index().on(t.at)],
);
