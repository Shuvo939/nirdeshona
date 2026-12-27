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
