import { sql, type SQL } from "drizzle-orm";

import { articles } from "@/lib/db/schema";

/** Articles this user wrote: as the lead author or as a co-author (article_authors). */
export function writtenBy(userId: string): SQL {
  return sql`(${articles.authorId} = ${userId} or exists (select 1 from article_authors aa where aa.article_id = ${articles.id} and aa.user_id = ${userId}))`;
}
