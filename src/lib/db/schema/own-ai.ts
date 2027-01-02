import { boolean, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/**
 * A member's own AI account (lib/ai/own). The key is encrypted with AI_KEYS_SECRET and never leaves the
 * server; disconnecting deletes the row at once. One per company and person.
 */
export const userAiConnections = pgTable(
  "user_ai_connections",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text().notNull(),
    encryptedKey: text().notNull(),
    iv: text().notNull(),
    /** Which AI_KEYS_SECRET it was written with, so the secret can be changed later. */
    keyVersion: integer().notNull().default(1),
    keyLast4: text().notNull(),
    /** A model's own name, "@free" / "@cheap" / "@best" (what we suggest then), or null: what we suggest. */
    model: text(),
    isPrimary: boolean().notNull().default(false),
    status: text().$type<"active" | "invalid" | "paused">().notNull().default("active"),
    consentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp({ withTimezone: true }),
    /** Only what kind of failure (lib/ai/own-rules), never the company's words. */
    lastError: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("user_ai_connections_one").on(t.userId, t.provider)],
);

/** When a member's own AI may be used. No row: only when they ask for it. */
export const userAiSettings = pgTable("user_ai_settings", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Go on with their own AI by itself when the credits are used up. */
  auto: boolean().notNull().default(false),
  /** Their own AI before the credits. */
  first: boolean().notNull().default(false),
  /** The tools it is switched off for. */
  off: text().array().notNull().default([]),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
