import { index, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { articles } from "./content";

/*
 * Blog (Step 8). Blog posts are ordinary `articles` in the "blog" section, so the post page,
 * comments, reactions, views and caching work unchanged. These tables add the writer side:
 * members apply for writer access, approved writers submit posts, an editor reviews each one.
 */

/** A member asks to write for the blog. One open application at a time; a rejected member may apply again. */
export const writerApplications = pgTable(
  "writer_applications",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    about: text().notNull(), // who they are and what they want to write about
    topics: text().array().notNull().default([]), // blog category slugs
    sampleUrl: text(), // earlier writing (Facebook post, blog …)
    status: text().notNull().default("pending"), // pending | approved | rejected
    note: text(), // the editor's answer, shown to the applicant
    reviewedBy: text().references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.createdAt), index().on(t.status, t.createdAt)],
);

/** Co-authors of a post (the lead author stays in `articles.author_id`). Each links to a public profile. */
export const articleAuthors = pgTable(
  "article_authors",
  {
    articleId: uuid()
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sort: smallint().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.userId] }), index().on(t.userId)],
);
