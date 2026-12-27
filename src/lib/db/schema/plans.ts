import { sql } from "drizzle-orm";
import { boolean, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Plans & entitlements (Step 10). A plan lists feature limits; a user's active subscription picks
 * the plan (no subscription = the "free" plan, or the built-in defaults in lib/plans/features).
 * Usage is counted per feature and period; credits top a limit up. Payments come later (Step 19):
 * until then admins grant plans by hand (admin, scholarship, trial).
 */

export const planInterval = pgEnum("plan_interval", ["free", "month", "year", "lifetime"]);
export const subscriptionStatus = pgEnum("subscription_status", ["trialing", "active", "canceled", "expired"]);
export const subscriptionSource = pgEnum("subscription_source", ["admin", "scholarship", "trial", "payment"]);

export const plans = pgTable("plans", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
  descriptionBn: text(),
  descriptionEn: text(),
  priceBdt: integer().notNull().default(0),
  interval: planInterval().notNull().default("month"),
  /** How many intervals one purchase covers: month × 3 = a quarter, never more than one year in all. */
  intervalCount: integer().notNull().default(1),
  /** The undiscounted price, shown struck through when higher than priceBdt. */
  compareBdt: integer(),
  /** Highlighted as the recommended plan on the pricing page. */
  featured: boolean().notNull().default(false),
  trialDays: integer().notNull().default(0),
  active: boolean().notNull().default(true),
  sort: integer().notNull().default(0),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** limit: null = unlimited, 0 = not included, n = n per the feature's period. */
export const planFeatures = pgTable(
  "plan_features",
  {
    planId: uuid()
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    feature: text().notNull(),
    limit: integer(),
  },
  (t) => [primaryKey({ columns: [t.planId, t.feature] })],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: uuid()
      .notNull()
      .references(() => plans.id, { onDelete: "restrict" }),
    status: subscriptionStatus().notNull().default("active"),
    source: subscriptionSource().notNull().default("admin"),
    startsAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp({ withTimezone: true }), // null = no end date
    grantedBy: text().references(() => users.id, { onDelete: "set null" }),
    note: text(),
    canceledAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.status), index().on(t.planId)],
);

/** How much of a feature a user used in a period ("2026-12-09" for a day, "2026-12" for a month, "all"). */
export const usageCounters = pgTable(
  "usage_counters",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feature: text().notNull(),
    period: text().notNull(),
    count: integer().notNull().default(0),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.feature, t.period] })],
);

/** Extra uses of a feature beyond the plan limit (credit packs, add-ons, gifts). */
export const creditGrants = pgTable(
  "credit_grants",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feature: text().notNull(),
    amount: integer().notNull(),
    remaining: integer().notNull(),
    expiresAt: timestamp({ withTimezone: true }),
    source: text().notNull().default("admin"),
    grantedBy: text().references(() => users.id, { onDelete: "set null" }),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("credit_grants_open_idx").on(t.userId, t.feature).where(sql`remaining > 0`)],
);
