import { date, index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/** Every email we try to send; idempotencyKey stops duplicates when a provider fails over. */
export const emailLog = pgTable(
  "email_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    idempotencyKey: text().notNull().unique(),
    to: text().notNull(),
    template: text().notNull(),
    provider: text(),
    status: text().notNull().default("queued"), // queued | sent | failed
    error: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.status, t.createdAt)],
);

/** Staff actions (publish, delete, grade override, role change). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    action: text().notNull(),
    targetType: text(),
    targetId: text(),
    meta: jsonb(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.createdAt), index().on(t.actorId)],
);

/** One-time tokens already used (captcha). Rows past expires_at are purged by cron. */
export const usedTokens = pgTable("used_tokens", {
  nonce: text().primaryKey(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

/** Contact form and "report a mistake" messages; read in /admin/inbox. Server-only table. */
export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    topic: text().notNull().default("general"), // general | report | partnership | exam | other
    name: text().notNull(),
    email: text().notNull(),
    message: text().notNull(),
    pageUrl: text(), // for "report a mistake": which page
    userId: text().references(() => users.id, { onDelete: "set null" }),
    ipHash: text(), // salted hash, only for rate limiting
    status: text().notNull().default("new"), // new | read | archived
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.ipHash, t.createdAt), index().on(t.email, t.createdAt)],
);

/** In-app notifications (bell in the header). */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text().notNull(), // comment_reply | result_ready | message | system
    title: text().notNull(),
    body: text(),
    href: text(), // locale-less path, e.g. /exams/attempt/<id>
    readAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.createdAt), index().on(t.userId, t.readAt)],
);

/**
 * Unique views: one row per visitor per item per day (Asia/Dhaka). `visitor` is a hash of
 * IP + browser + day with a server secret, so it can't be traced back or linked across days.
 * The item's counter only goes up when a new row is inserted. Rows older than 2 days are purged by cron.
 */
export const viewHits = pgTable(
  "view_hits",
  {
    itemType: text().notNull(), // article (documents, courses, posts later)
    itemId: uuid().notNull(),
    visitor: text().notNull(),
    day: date().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.itemType, t.itemId, t.visitor, t.day] }), index().on(t.day)],
);
