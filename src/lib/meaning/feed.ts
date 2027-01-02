import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { memo } from "@/lib/memo";

import { meaningReady } from "./index";
import { likeness, MEANING_MODEL, TOPIC_NEAR, TOPIC_SURE } from "./rules";

/*
 * What the feed takes from meanings (docs/PERSONALISATION.md): a small push for posts like the ones the reader
 * lately liked, and a topic for a post whose words name none. No AI is asked: both sides are numbers already.
 */

/** The last few things a reader's taste is read from. */
const LATELY = 8;

const quiet = (err: unknown) => {
  console.warn("[meaning]", err instanceof Error ? err.message : err);
  return [];
};

/**
 * Posts like those the reader lately liked, saved or read for long: id → 0..1. Ask only for someone the feed may
 * learn from. Nothing that needs an expert's review (health, law) is ever taken as a taste.
 */
export async function alikeItems(userId: string): Promise<Record<string, number>> {
  if (!(await meaningReady())) return {};
  const rows = await db
    .execute<{ id: string; near: number }>(
      sql`with eng as (
            select article_id::text as item, created_at as at from article_reactions where user_id = ${userId}
            union all select article_id::text, created_at from bookmarks where user_id = ${userId}
            union all select 't:' || target_id::text, created_at from forum_votes where user_id = ${userId} and target_type = 'thread' and value > 0
            union all select 't:' || thread_id::text, created_at from thread_bookmarks where user_id = ${userId}
            union all select item_id, updated_at from feed_item_state where user_id = ${userId} and not hidden and dwell_ms >= 20000
          ),
          lately as (select item from eng where at > now() - interval '60 days' group by item order by max(at) desc limit ${LATELY * 2}),
          taste as (
            select e.v, l.item from lately l
            join embeddings e on e.model = ${MEANING_MODEL} and e.kind = case when l.item like 't:%' then 'post' else 'article' end and e.ref = replace(l.item, 't:', '')
            left join articles a on e.kind = 'article' and a.id::text = e.ref left join sections s on s.id = a.section_id
            where not coalesce(s.requires_expert_review, false) limit ${LATELY}
          )
          select case when e.kind = 'post' then 't:' || e.ref else e.ref end as id, max(1 - (e.v <=> t.v))::float8 as near
          from embeddings e cross join taste t
          where e.model = ${MEANING_MODEL} and e.kind in ('article', 'post') and (case when e.kind = 'post' then 't:' || e.ref else e.ref end) <> t.item
          group by 1 order by near desc limit 60`,
    )
    .catch(quiet);
  return Object.fromEntries([...rows].map((r) => [r.id, likeness(Number(r.near))] as const).filter(([, v]) => v > 0));
}

/** Blog topics of recent group posts, from the blog posts nearest in meaning: thread id → category slug. */
export const topicsByMeaning = (): Promise<Map<string, string>> =>
  memo("meaning:topics", 3_600_000, async () => {
    if (!(await meaningReady())) return new Map<string, string>();
    const rows = await db.execute<{ id: string; slugs: string[]; nears: number[] }>(
      sql`select p.ref as id, array_agg(n.slug order by n.near desc) as slugs, array_agg(n.near order by n.near desc) as nears
          from embeddings p
          join forum_threads t on t.id::text = p.ref and t.created_at > now() - interval '120 days'
          cross join lateral (
            select c.slug, (1 - (e.v <=> p.v))::float8 as near
            from embeddings e join articles a on a.id::text = e.ref join categories c on c.id = a.category_id
            where e.kind = 'article' and e.model = p.model and e.locale = p.locale
            order by e.v <=> p.v limit 3
          ) n
          where p.kind = 'post' and p.model = ${MEANING_MODEL} and not p.short
          group by p.ref`,
    );
    const out = new Map<string, string>();
    for (const r of rows) {
      const [first, ...rest] = r.slugs;
      const near = Number(r.nears[0]);
      // Near enough by itself, or a little less near but the next ones say the same.
      if (first && (near >= TOPIC_SURE || (near >= TOPIC_NEAR && rest.includes(first)))) out.set(r.id, first);
    }
    return out;
  }).catch(() => new Map<string, string>());
