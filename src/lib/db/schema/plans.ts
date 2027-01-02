import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
  /** AI credits a month (the same for every Pro plan), and for a whole trial. */
  credits: integer().notNull().default(0),
  trialCredits: integer().notNull().default(0),
  /** An admin raised the credits "from now": periods made before this are topped up to `creditsNow`, never cut. */
  creditsNow: integer(),
  creditsNowAt: timestamp({ withTimezone: true }),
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
    /** What this period is worth in taka (the price, and what was left of the plan before it). 0: a trial or a gift. */
    paidBdt: integer().notNull().default(0),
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

/**
 * What a person can spend. For AI credits (`feature` = "ai") every source is a row here: the plan's own
 * (source "plan", one per period, `periodKey`), packs and gifts. Other features: extra uses beyond the
 * plan limit. Only lib/credits changes the "ai" rows, always with a `credit_ledger` row.
 */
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
    /** Plan credits: which period they are for ("free:2026-12", "sub:<id>:3"), once per person. */
    periodKey: text(),
    /** Plan credits set aside while another plan runs; back if the period returns (Free after a trial). */
    parked: integer().notNull().default(0),
    /** 1 = told that a fifth is left, 2 = told that they are used up. */
    alerted: smallint().notNull().default(0),
    grantedBy: text().references(() => users.id, { onDelete: "set null" }),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("credit_grants_open_idx").on(t.userId, t.feature).where(sql`remaining > 0`),
    uniqueIndex("credit_grants_period_idx").on(t.userId, t.periodKey).where(sql`period_key is not null`),
  ],
);

/** What one AI job costs in credits, where the admin changed it (defaults in lib/credits/rules). */
export const creditPrices = pgTable("credit_prices", {
  action: text().primaryKey(),
  credits: integer().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** One charge: held before the work, kept when it succeeds, given back when it fails. `key` = the same job never pays twice. */
export const creditCharges = pgTable(
  "credit_charges",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: text().notNull(),
    action: text().notNull(),
    amount: integer().notNull(),
    /** Which grants paid, so a refund goes back where it came from. */
    parts: jsonb().$type<{ grant: string; n: number }[]>().notNull(),
    status: text().$type<"held" | "done" | "released">().notNull().default("held"),
    /** On whose word it was taken: "pressed", "times", "day", "upto:<n>", "exam" (lib/credits/rules Why). Null: before 2 Jan 2027. */
    why: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    settledAt: timestamp({ withTimezone: true }),
  },
  (t) => [uniqueIndex("credit_charges_key_idx").on(t.userId, t.key), index("credit_charges_held_idx").on(t.createdAt).where(sql`status = 'held'`)],
);

/** Every change of a balance, in order. Rows are only added. The sum of `delta` equals what the grants have left. */
export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Its place in this person's history: 1, 2, 3 … */
    seq: integer().notNull(),
    delta: integer().notNull(),
    /** What the person could spend after this row. */
    balance: integer().notNull(),
    kind: text().$type<"plan" | "pack" | "gift" | "use" | "refund" | "expire" | "change">().notNull(),
    action: text(),
    /** The post, exam attempt or course it was for: "attempt:<id>", "course:<id>". */
    ref: text(),
    /** Of a use: the same as on its charge. */
    why: text(),
    chargeId: uuid(),
    grantId: uuid(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("credit_ledger_seq_idx").on(t.userId, t.seq), index("credit_ledger_when_idx").on(t.userId, t.createdAt)],
);

/** How a person wants credits to be spent: up to how many without being asked, and their own ceilings. No row = always ask. */
export const creditChoices = pgTable("credit_choices", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** One answer may take this many without a question; 0 = always ask. */
  upTo: integer().notNull().default(0),
  /** "The next 5 times": how many are left, each up to this price. Counted down in the charge's own transaction. */
  times: integer().notNull().default(0),
  timesUpTo: integer().notNull().default(0),
  /** "All day today": until the end of the Dhaka day, each up to this price. */
  dayUntil: timestamp({ withTimezone: true }),
  dayUpTo: integer().notNull().default(0),
  perDay: integer(),
  perMonth: integer(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Credits sold on their own, with or without a plan. Sold ones are never deleted, only switched off. */
export const creditPacks = pgTable("credit_packs", {
  id: uuid().primaryKey().defaultRandom(),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
  credits: integer().notNull(),
  priceBdt: integer().notNull(),
  /** How long the credits last after the purchase. */
  days: integer().notNull().default(365),
  active: boolean().notNull().default(true),
  sort: integer().notNull().default(0),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** What was asked for, as it was sold then: later price changes don't reach it. */
export type PurchaseItem =
  | { kind: "plan"; id: string; nameBn: string; nameEn: string; price: number; days: number }
  | { kind: "pack"; id: string; nameBn: string; nameEn: string; price: number; qty: number; credits: number; days: number }
  | ({ kind: "course"; id: string; slug: string; nameBn: string; nameEn: string; price: number } & AccessTerm)
  | ({ kind: "package"; id: string; nameBn: string; nameEn: string; price: number; courses: { id: string; slug: string; title: string }[]; credits: number; pro: { planId: string; days: number; worth: number } | null } & AccessTerm);

/** How long bought courses stay open: some days, until a date (ISO), or neither: for good. */
export type AccessTerm = { days: number | null; until: string | null };

/** Whom a package is for; shown first to readers of that class. */
export const AUDIENCES = ["ssc", "hsc", "admission", "job", "all"] as const;
export type Audience = (typeof AUDIENCES)[number];

/**
 * One price for what one kind of reader needs: chosen courses, some months of Pro, and extra credits.
 * No price = not on sale. Sold ones are never deleted, only switched off.
 */
export const packages = pgTable("packages", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  audience: text().$type<Audience>().notNull().default("all"),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
  textBn: text(),
  textEn: text(),
  courseIds: jsonb().$type<string[]>().notNull().default([]),
  /** How long its courses stay open (as for a course on its own). */
  accessDays: integer(),
  accessUntil: timestamp({ withTimezone: true }),
  /** Days of Pro that come with it (0 = none). */
  proDays: integer().notNull().default(0),
  /** Extra AI credits, on top of Pro's own, for a year. */
  credits: integer().notNull().default(0),
  priceBdt: integer(),
  featured: boolean().notNull().default(false),
  active: boolean().notNull().default(false),
  sort: integer().notNull().default(0),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * One purchase: a plan, credit packs, courses, a package, or several together. Now a person asks and an owner approves once the
 * money has come ("manual"); a payment gateway later fills `provider` and `providerRef` and approves by itself.
 */
export const purchases = pgTable(
  "purchases",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    items: jsonb().$type<PurchaseItem[]>().notNull(),
    totalBdt: integer().notNull(),
    status: text().$type<"pending" | "approved" | "rejected" | "canceled">().notNull().default("pending"),
    provider: text().notNull().default("manual"),
    providerRef: text(),
    /** The buyer's words: the transaction id, or anything else that helps to find the payment. */
    note: text(),
    /** The page the buyer came from (site-relative), to go on with the same work. */
    back: text(),
    decidedBy: text().references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp({ withTimezone: true }),
    reason: text(),
    /** Its courses were opened. Set in the same step as the grants, so a repeat never adds the time twice. */
    coursesAt: timestamp({ withTimezone: true }),
    /** Everything in it has been handed over. Approved without this: the upkeep run finishes it. */
    fulfilledAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.createdAt), index().on(t.status, t.createdAt)],
);

/** Short texts the owners write in the admin ("payment.how"), in both languages. */
export const siteTexts = pgTable("site_texts", {
  key: text().primaryKey(),
  bn: text().notNull().default(""),
  en: text().notNull().default(""),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
