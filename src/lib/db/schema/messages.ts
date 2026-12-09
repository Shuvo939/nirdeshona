import { index, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Private messages (Step 15). One conversation per pair of members: userA is the smaller id so
 * the pair is unique. Each side keeps its own read mark and can hide the conversation for
 * itself. Staff never browse messages; they only see a message someone reported.
 * Who may start a conversation is decided in lib/messages/rules.ts (minor safety, blocks, setting).
 */
export const conversations = pgTable(
  "conversations",
  {
    id: uuid().primaryKey().defaultRandom(),
    userA: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userB: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    startedBy: text().notNull(),
    lastMessageAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastSenderId: text(),
    lastBody: text().notNull().default(""),
    aReadAt: timestamp({ withTimezone: true }),
    bReadAt: timestamp({ withTimezone: true }),
    // Hidden for that side until a new message arrives.
    aHiddenAt: timestamp({ withTimezone: true }),
    bHiddenAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.userA, t.userB), index().on(t.userA, t.lastMessageAt), index().on(t.userB, t.lastMessageAt)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.conversationId, t.createdAt), index().on(t.senderId, t.createdAt)],
);

/** blocker no longer hears from blocked (both directions are closed while it stands). */
export const userBlocks = pgTable(
  "user_blocks",
  {
    blockerId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] }), index().on(t.blockedId)],
);
