import { index, pgEnum, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Member roles: what a person does on the site, several at once (a teacher who also writes and
 * tutors). Separate from `users.role`, the staff level that opens the admin console.
 * Writer and tutor also follow from their own workflows (users.writer_since, a verified tutor
 * profile; see lib/auth/member-roles.ts); a row here is an explicit grant by staff.
 */
export const memberRole = pgEnum("member_role", ["teacher", "writer", "tutor"]);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole().notNull(),
    grantedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.role] }), index().on(t.role)],
);
