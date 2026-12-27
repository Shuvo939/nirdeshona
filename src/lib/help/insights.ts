import "server-only";

import { and, desc, eq, gte, isNotNull, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { dishaReplies, users } from "@/lib/db/schema";
import { queueEmail } from "@/lib/email";
import { adminLink } from "@/lib/site/admin-link";
import { digestDue } from "@/lib/notifications/prefs";

import { liveConfig } from "./config";
import { dishaCost, dishaOverview } from "./disha-admin";
import { ideas, isRising, MIN_ASKED, topicLabel, type PageStuck, type Rising, type TopicWeek } from "./insight-rules";
import { groupQuestions, unansweredQuestions } from "./learned";
import { reportCounts } from "./reports";

/* What people ask Disha over time, where they get stuck and what that suggests. Counts only, from disha_replies, which doesn't know who asked. */

const DAY = 86_400_000;
const count = (where: ReturnType<typeof sql>) => sql<number>`(count(*) filter (where ${where}))::int`;
const NONE = sql`${dishaReplies.source} in ('fallback', 'error')`;

export async function dishaInsights(days: number, now = Date.now()) {
  const from = new Date(now - days * DAY);
  const before = new Date(now - 2 * days * DAY);
  const recent = sql`${dishaReplies.createdAt} >= ${from.toISOString()}::timestamptz`;
  const week = sql<number>`floor(extract(epoch from (${new Date(now).toISOString()}::timestamptz - ${dishaReplies.createdAt})) / 604800)::int`;
  const [weeks, topics, langs, pages, asked, open] = await Promise.all([
    db
      .select({ ago: week, n: count(sql`true`), up: count(sql`${dishaReplies.rating} = 1`), down: count(sql`${dishaReplies.rating} = -1`), none: count(NONE) })
      .from(dishaReplies)
      .where(and(gte(dishaReplies.createdAt, new Date(now - 8 * 7 * DAY)), lt(dishaReplies.createdAt, new Date(now))))
      .groupBy(sql`1`),
    db
      .select({ topic: dishaReplies.topic, n: count(recent), before: count(sql`not (${recent})`), up: count(sql`${recent} and ${dishaReplies.rating} = 1`), down: count(sql`${recent} and ${dishaReplies.rating} = -1`), none: count(sql`${recent} and ${NONE}`) })
      .from(dishaReplies)
      .where(gte(dishaReplies.createdAt, before))
      .groupBy(dishaReplies.topic),
    db.select({ locale: dishaReplies.locale, n: count(sql`true`), up: count(sql`${dishaReplies.rating} = 1`), down: count(sql`${dishaReplies.rating} = -1`), none: count(NONE) }).from(dishaReplies).where(gte(dishaReplies.createdAt, from)).groupBy(dishaReplies.locale),
    db
      .select({ page: sql<string>`${dishaReplies.page}`, n: count(sql`true`), stuck: count(sql`${NONE} or ${dishaReplies.rating} = -1`) })
      .from(dishaReplies)
      .where(and(gte(dishaReplies.createdAt, from), isNotNull(dishaReplies.page)))
      .groupBy(dishaReplies.page)
      .having(sql`count(*) >= ${MIN_ASKED}`)
      .orderBy(desc(count(sql`${NONE} or ${dishaReplies.rating} = -1`)), desc(sql`count(*)`))
      .limit(12),
    db
      .select({ query: sql<string>`${dishaReplies.query}`, locale: dishaReplies.locale, n: count(recent), before: count(sql`not (${recent})`), none: count(sql`${recent} and ${NONE}`), last: sql<string>`max(${dishaReplies.createdAt})` })
      .from(dishaReplies)
      .where(and(gte(dishaReplies.createdAt, before), isNotNull(dishaReplies.query)))
      .groupBy(dishaReplies.query, dishaReplies.locale)
      .orderBy(desc(sql`count(*)`))
      .limit(1500),
    unansweredQuestions(20),
  ]);
  const by = new Map(asked.map((a) => [`${a.locale}:${a.query}`, a]));
  const rising: Rising[] = groupQuestions(asked.map((a) => ({ query: a.query, locale: a.locale, n: a.n, last: new Date(a.last) })))
    .map((g) => {
      const all = [g.query, ...g.also].map((q) => by.get(`${g.locale}:${q}`)!);
      return { query: g.query, locale: g.locale, n: g.n, before: all.reduce((s, a) => s + a.before, 0), answered: all.reduce((s, a) => s + a.none, 0) < g.n / 2 };
    })
    .filter((g) => isRising(g.n, g.before))
    .slice(0, 12);
  const topicRows: TopicWeek[] = topics.filter((t) => t.n || t.before).sort((a, b) => b.n - a.n);
  const stuck: PageStuck[] = pages.filter((p) => p.stuck > 0);
  return {
    weeks: Array.from({ length: 8 }, (_, i) => weeks.find((w) => w.ago === 7 - i) ?? { ago: 7 - i, n: 0, up: 0, down: 0, none: 0 }),
    topics: topicRows,
    langs: langs.sort((a, b) => b.n - a.n),
    pages: stuck,
    rising,
    ideas: ideas({ open, topics: topicRows, pages: stuck, rising }),
  };
}

/** The week with Disha, to every super admin on Friday morning (the same run as members' weekly summaries). Queued once per day at most. */
export async function sendDishaWeek(now = new Date()): Promise<{ sent: number }> {
  if (!digestDue("weekly", now, null) || !(await liveConfig()).settings.weekly) return { sent: 0 };
  const to = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(and(eq(users.role, "super_admin"), eq(users.banned, false), eq(users.emailVerified, true)));
  if (!to.length) return { sent: 0 };
  const [{ current: c, before: b }, seen, reports, cost] = await Promise.all([dishaOverview(7, now.getTime()), dishaInsights(7, now.getTime()), reportCounts(), dishaCost(7, now.getTime())]);
  if (!c.n && !b.n) return { sent: 0 };
  const happy = c.rated ? `${Math.round((c.up / c.rated) * 100)}% of ${c.rated} votes` : "No votes yet";
  const items = [...seen.ideas.slice(0, 5).map((i) => i.text), ...seen.rising.slice(0, 3).map((r) => `Asked more: “${r.query}” (${r.n} times, ${r.before} the week before)`)];
  for (const u of to)
    await queueEmail({
      to: u.email,
      template: "disha:week",
      priority: "low",
      idempotencyKey: `disha-week:${u.id}:${now.toISOString().slice(0, 10)}`,
      subject: `Disha this week: ${c.n} questions`,
      eyebrow: "Weekly summary",
      heading: "Disha's week",
      body: items.length ? "What people asked, and what is worth doing next." : "Nothing needs your attention this week.",
      details: [
        { label: "Questions", value: `${c.n} (${b.n} the week before)` },
        { label: "Helpful", value: happy },
        { label: "No answer", value: String(c.sources.none) },
        { label: "Open reports", value: String(reports.open) },
        ...(seen.topics[0]?.n ? [{ label: "Asked most about", value: seen.topics.filter((t) => t.n && t.topic !== "talk").slice(0, 3).map((t) => topicLabel(t.topic)).join(", ") || "Small talk" }] : []),
        { label: "AI cost, estimated", value: `$${cost.toFixed(2)}` },
      ],
      items: items.length ? items : undefined,
      cta: { label: "Open insights", url: adminLink("/disha/insights") },
      footnote: "Turn this e-mail off in Admin → Disha → Settings.",
    });
  return { sent: to.length };
}
