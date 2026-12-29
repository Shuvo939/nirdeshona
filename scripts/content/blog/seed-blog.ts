/*
 * Blog batch (December 2026): 30 posts, each written in Bangla and English by hand.
 * Idempotent by (locale, slug): existing rows are never changed, so editors' later edits are safe.
 */
import { and, eq, inArray } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../../src/lib/db/schema";
import { contentHash } from "../../../src/lib/content/versions";

import { CAREER } from "./career";
import { INSPIRATION } from "./inspiration";
import { LIFE } from "./life";
import { SKILLS } from "./skills";
import { STORIES } from "./stories";
import { TECHNOLOGY } from "./technology";
import type { BlogPair } from "./types";

type DB = PostgresJsDatabase<typeof s>;

function readingMinutes(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).filter(Boolean).length / 180));
}

/** Interleave the categories so neighbouring publish dates cover different topics. */
export function blogBatch(): BlogPair[] {
  const groups = [CAREER, SKILLS, INSPIRATION, LIFE, TECHNOLOGY, STORIES];
  const out: BlogPair[] = [];
  const longest = Math.max(...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) for (const g of groups) if (g[i]) out.push(g[i]);
  return out;
}

export async function seedBlogBatch(db: DB, authorId: string | null) {
  const all = blogBatch();
  const now = Date.now();
  let added = 0;
  let whole = true;
  const cats = new Map(
    (await db.select({ slug: s.categories.slug, sectionId: s.sections.id, categoryId: s.categories.id }).from(s.categories).innerJoin(s.sections, eq(s.sections.id, s.categories.sectionId)).where(eq(s.sections.slug, "blog"))).map((c) => [c.slug, { sectionId: c.sectionId, categoryId: c.categoryId }]),
  );
  const have = new Set((await db.select({ locale: s.articles.locale, slug: s.articles.slug, postId: s.articles.postId }).from(s.articles).where(inArray(s.articles.slug, all.map((p) => p.slug)))).filter((a) => a.postId).map((a) => `${a.locale}/${a.slug}`));
  for (const [i, p] of all.entries()) {
    if (have.has(`bn/${p.slug}`) && have.has(`en/${p.slug}`)) continue;
    const cat = cats.get(p.category);
    if (!cat) {
      console.warn(`  skip blog post ${p.slug}: no category blog/${p.category}`);
      whole = false;
      continue;
    }
    // Newest last: one post roughly every 20 hours over the past few weeks.
    const publishedAt = new Date(now - (all.length - i) * 20 * 3600_000);
    const common = { ...cat, authorId, status: "published" as const, publishedAt };

    const res = await db
      .insert(s.articles)
      .values({
        ...common,
        locale: "bn",
        slug: p.slug,
        title: p.bn.title,
        excerpt: p.bn.excerpt,
        body: p.bn.body,
        readingMinutes: readingMinutes(p.bn.body),
        seoDescription: p.bn.excerpt,
      })
      .onConflictDoNothing()
      .returning({ id: s.articles.id });
    added += res.length;

    const [bn] = await db
      .select({ id: s.articles.id, postId: s.articles.postId, title: s.articles.title, body: s.articles.body })
      .from(s.articles)
      .where(and(eq(s.articles.locale, "bn"), eq(s.articles.slug, p.slug)));
    if (!bn) continue;
    if (!bn.postId) {
      await db.insert(s.posts).values({ id: bn.id, originalLocale: "bn" }).onConflictDoNothing();
      await db.update(s.articles).set({ postId: bn.id }).where(eq(s.articles.id, bn.id));
    }
    const postId = bn.postId ?? bn.id;

    const en = await db
      .insert(s.articles)
      .values({
        ...common,
        locale: "en",
        slug: p.slug,
        title: p.en.title,
        excerpt: p.en.excerpt,
        body: p.en.body,
        readingMinutes: readingMinutes(p.en.body),
        seoDescription: p.en.excerpt,
        translationOf: bn.id,
        postId,
        translationStatus: "human",
        basedOnHash: await contentHash(bn.title, bn.body),
      })
      .onConflictDoNothing()
      .returning({ id: s.articles.id });
    added += en.length;
  }
  console.log(`✓ blog batch: ${added} new rows (${all.length} posts × 2 languages)`);
  return whole;
}
