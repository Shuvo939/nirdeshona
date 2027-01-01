import { boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
    providerId: text(), // the provider's message id (delivery / bounce webhooks match on it)
    status: text().notNull().default("queued"), // queued | sent | delivered | bounced | complained | failed | skipped (plan budget or suppressed)
    error: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.providerId)],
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
    // Set when the person deletes it: it leaves the bell and waits in their Trash for 30 days.
    deletedAt: timestamp({ withTimezone: true }),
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
    itemId: text().notNull(), // a uuid, or a user id for tutor profiles
    visitor: text().notNull(),
    day: date().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.itemType, t.itemId, t.visitor, t.day] }), index().on(t.day)],
);

export const reportTarget = pgEnum("report_target", ["article", "comment", "lesson", "course", "exam", "question", "document", "user", "thread", "answer", "tuition", "message", "quote", "code"]);
export const reportStatus = pgEnum("report_status", ["open", "reviewing", "resolved", "dismissed"]);

/**
 * Reports from readers about anything on the site (post, comment, lesson, exam question …).
 * One row per reporter per target; reporting again updates it and reopens it. Moderators work
 * through them on /admin/reports: reviewing → resolved (with what was done) or dismissed.
 */
export const reports = pgTable(
  "reports",
  {
    id: uuid().primaryKey().defaultRandom(),
    targetType: reportTarget().notNull(),
    targetId: text().notNull(),
    reporterId: text().references(() => users.id, { onDelete: "set null" }),
    reason: text().notNull(),
    note: text(),
    // Where the reader was when reporting (locale-less path), so a moderator can open it.
    path: text(),
    status: reportStatus().notNull().default("open"),
    resolution: text(),
    handledBy: text().references(() => users.id, { onDelete: "set null" }),
    handledAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.targetType, t.targetId, t.reporterId), index().on(t.status, t.createdAt), index().on(t.targetType, t.targetId)],
);

/**
 * Every AI provider call (each attempt, including failed ones that fell through to the next
 * provider). No prompt or answer text is stored — only who answered, how fast and how much.
 * Read on /admin/usage → AI. Rows older than 90 days are purged by the cron.
 */
export const aiCalls = pgTable(
  "ai_calls",
  {
    id: uuid().primaryKey().defaultRandom(),
    feature: text().notNull(), // grading | translation | autopilot | other
    // Whose key paid: the platform's (counted in the daily budgets) or the person's own AI.
    payer: text().$type<"platform" | "user">().notNull().default("platform"),
    provider: text().notNull(),
    model: text().notNull(),
    ok: boolean().notNull(),
    status: integer(), // HTTP status of a failed call
    error: text(),
    latencyMs: integer().notNull().default(0),
    inputTokens: integer(),
    outputTokens: integer(),
    // Workers AI is billed in neurons, not tokens.
    neurons: real(),
    // Our estimate at list prices when it was made (lib/ai/prices). For super admins only.
    costUsd: real(),
    // Whose request it was: a member, or a visitor. Neither: the site's or the team's own work.
    userId: text().references(() => users.id, { onDelete: "set null" }),
    guest: boolean().notNull().default(false),
    // The answer hit the length limit; it was asked again with more room.
    cut: boolean().notNull().default(false),
    // A later provider answered after this one failed (or this one answered after another failed).
    fallback: boolean().notNull().default(false),
    // Quota or rate limit: the provider rests until then.
    restUntil: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.createdAt), index().on(t.provider, t.createdAt), index().on(t.userId, t.createdAt)],
);

/** What the owner was told about AI cost and failures (lib/ai/alerts). The key makes each one go out once. */
export const aiAlerts = pgTable("ai_alerts", {
  key: text().primaryKey(),
  title: text().notNull(),
  body: text().notNull(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Per-user notification choices (Step 9). One row, created on first save; no row = defaults
 * (lib/notifications/prefs). `channels` overrides the default per kind and channel.
 */
export const notificationPrefs = pgTable("notification_prefs", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  channels: jsonb().$type<Record<string, { app?: boolean; email?: boolean }>>().notNull().default({}),
  digest: text().notNull().default("weekly"), // off | daily | weekly
  reminders: text().notNull().default("off"), // off | morning | afternoon | evening (Dhaka)
  emailOff: boolean().notNull().default(false), // unsubscribed from every non-essential mail
  lastDigestAt: timestamp({ withTimezone: true }),
  lastReminderAt: timestamp({ withTimezone: true }),
  /** Quote of the day: the Dhaka hour it should arrive (a cron run's hour); empty = off. */
  quoteHour: integer(),
  lastQuoteAt: timestamp({ withTimezone: true }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Addresses that bounced or complained (Resend webhook): only sign-in mail is still tried. */
export const emailSuppressions = pgTable("email_suppressions", {
  email: text().primaryKey(), // lower-case
  reason: text().notNull(), // bounced | complained
  detail: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Browser push subscriptions (Web Push, lib/push). One row per browser; a subscription the push
 * service reports as gone (404/410) is deleted when a send fails.
 */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text().notNull().unique(),
    p256dh: text().notNull(),
    auth: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.userId)],
);

/**
 * The content filter's log (lib/moderation): every blocked or warned piece of writing, warnings the
 * writer accepted, self-harm signals and checked images. Private messages keep no excerpt.
 * `hash` lets a writer confirm a warning by sending the same text again. Purged after 180 days.
 */
export const moderationEvents = pgTable(
  "moderation_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    surface: text().notNull(), // message | comment | answer | post | review | tuition | profile | name | image
    action: text().notNull(), // block | warn | warn_ack | care | cooldown | image_block | image_review
    categories: text().array().notNull().default([]),
    severity: integer().notNull().default(0),
    source: text().notNull().default("rules"), // rules | ai | custom
    excerpt: text(),
    hash: text(),
    ref: text(), // media id for images
    reviewed: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.createdAt), index().on(t.createdAt), index().on(t.action, t.createdAt)],
);

/** Words staff add to (or exempt from) the built-in list on /admin/moderation. */
export const moderationTerms = pgTable(
  "moderation_terms",
  {
    id: uuid().primaryKey().defaultRandom(),
    term: text().notNull().unique(),
    kind: text().notNull(), // stem | word | phrase | allow
    category: text().notNull().default("abuse"),
    severity: integer().notNull().default(2),
    note: text(),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
);

/** Admin-editable numbers (limits, point values). Keys and defaults live in lib/settings/defs.ts; a missing row means the default. */
export const siteSettings = pgTable("site_settings", {
  key: text().primaryKey(),
  value: integer().notNull(),
  updatedBy: text().references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Admin-arranged page layouts (key "home" = the homepage blocks). No row means the built-in default order. */
export const pageLayouts = pgTable("page_layouts", {
  key: text().primaryKey(),
  blocks: jsonb().notNull(),
  updatedBy: text().references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
