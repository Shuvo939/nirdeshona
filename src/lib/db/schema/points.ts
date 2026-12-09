import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Points & badges (Step 9). Points are computed from members' activity (lib/points); this table is
 * only a snapshot for the leaderboard, rebuilt by the maintenance cron, so rankings never scan
 * the activity tables on a page view.
 */
export const userPoints = pgTable(
  "user_points",
  {
    userId: text()
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    total: integer().notNull().default(0),
    week: integer().notNull().default(0), // the last 7 days
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.total), index().on(t.week)],
);

/** Badges an admin awards by hand (rule badges are computed and never stored). */
export const userBadges = pgTable(
  "user_badges",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    labelBn: text().notNull(),
    labelEn: text().notNull(),
    note: text(),
    awardedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.createdAt)],
);
