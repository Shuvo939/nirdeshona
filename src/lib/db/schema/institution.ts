import { index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/**
 * Schools, colleges and coaching centres. A teacher creates one and becomes its admin; students and
 * teachers join with separate codes. Its quizzes are competitions linked through exams.institution_id.
 */
export const institutions = pgTable("institutions", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  // Codes use lib/exam/competition-rules CODE_ALPHABET; replacing one stops the old one at once.
  studentCode: text().notNull().unique(),
  teacherCode: text().notNull().unique(),
  createdBy: text().references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const institutionMembers = pgTable(
  "institution_members",
  {
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text().$type<"admin" | "teacher" | "student">().notNull(),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.institutionId, t.userId] }), index().on(t.userId)],
);
