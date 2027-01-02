import "server-only";

import { sql } from "drizzle-orm";

import type { AdminAccess } from "@/components/admin/admin-sections";
import { db } from "@/lib/db";
import { articles, attemptAnswers, contactMessages, dishaReports, purchases, questionExplanations, quotes, reports, sections, writerApplications } from "@/lib/db/schema";

/** What waits for a decision, by admin page: the small numbers in the menu. */
export type Waiting = Record<string, number>;

/** One query for all of them; a page this person can't open is not counted. Never fails the page. */
export async function adminWaiting(a: AdminAccess): Promise<Waiting> {
  const parts: [string, boolean, ReturnType<typeof sql>][] = [
    ["/review", true, sql`(select count(*) from ${attemptAnswers} where ${attemptAnswers.status} = 'needs_review')`],
    ["/questions/explanations", !!a.staff, sql`(select count(*) from ${questionExplanations} where ${questionExplanations.state} = 'key')`],
    ["/inbox", a.content, sql`(select count(*) from ${contactMessages} where ${contactMessages.status} = 'new')`],
    ["/reports", a.content, sql`(select count(distinct (${reports.targetType}, ${reports.targetId})) from ${reports} where ${reports.status} = 'open')`],
    ["/blog", a.content, sql`(select count(*) from ${articles} inner join ${sections} on ${sections.id} = ${articles.sectionId} where ${sections.slug} = 'blog' and ${articles.status} = 'review' and ${articles.trashedAt} is null)`],
    ["/writers", a.content, sql`(select count(*) from ${writerApplications} where ${writerApplications.status} = 'pending')`],
    ["/quotes", a.content, sql`(select count(*) from ${quotes} where ${quotes.status} = 'review' and ${quotes.trashedAt} is null)`],
    ["/disha/reports", a.content, sql`(select count(*) from ${dishaReports} where ${dishaReports.status} in ('new', 'looking'))`],
    ["/purchases", a.owner, sql`(select count(*) from ${purchases} where ${purchases.status} = 'pending')`],
  ];
  const mine = parts.filter(([, may]) => may);
  try {
    const rows = (await db.execute(sql`select ${sql.join(mine.map(([, , q], i) => sql`${q}::int as ${sql.identifier(`n${i}`)}`), sql`, `)}`)) as unknown as Record<string, number>[];
    return Object.fromEntries(mine.map(([href], i) => [href, Number(rows[0]?.[`n${i}`] ?? 0)]).filter(([, n]) => Number(n) > 0));
  } catch {
    return {};
  }
}
