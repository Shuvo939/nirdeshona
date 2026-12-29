/*
 * Blog batch (December 2026): 30 posts, each written in Bangla and English by hand.
 * Idempotent by (locale, slug): existing rows are never changed, so editors' later edits are safe.
 */
import { and, eq, inArray } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../../src/lib/db/schema";
import { contentHash } from "../../../src/lib/content/versions";
import { inPieces } from "../../../src/lib/packs/write";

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
  let whole = true;
  const cats = new Map(
    (await db.select({ slug: s.categories.slug, sectionId: s.sections.id, categoryId: s.categories.id }).from(s.categories).innerJoin(s.sections, eq(s.sections.id, s.categories.sectionId)).where(eq(s.sections.slug, "blog"))).map((c) => [c.slug, { sectionId: c.sectionId, categoryId: c.categoryId }]),
  );
  const have = new Set((await db.select({ locale: s.articles.locale, slug: s.articles.slug, postId: s.articles.postId }).from(s.articles).where(inArray(s.articles.slug, all.map((p) => p.slug)))).filter((a) => a.postId).map((a) => `${a.locale}/${a.slug}`));
  const missing = all.filter((p) => !have.has(`bn/${p.slug}`) || !have.has(`en/${p.slug}`));
  const originals = new Map(
    missing.length ? (await db.select({ id: s.articles.id, slug: s.articles.slug, postId: s.articles.postId, title: s.articles.title, body: s.articles.body }).from(s.articles).where(and(eq(s.articles.locale, "bn"), inArray(s.articles.slug, missing.map((p) => p.slug))))).map((a) => [a.slug, a]) : [],
  );
  const rows: (typeof s.articles.$inferInsert & { id: string })[] = [];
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
    const row = (locale: "bn" | "en") => ({ ...cat, authorId, status: "published" as const, publishedAt, locale, slug: p.slug, title: p[locale].title, excerpt: p[locale].excerpt, body: p[locale].body, readingMinutes: readingMinutes(p[locale].body), seoDescription: p[locale].excerpt });
    let bn = originals.get(p.slug);
    if (!bn) {
      const id = crypto.randomUUID();
      bn = { id, slug: p.slug, postId: id, title: p.bn.title, body: p.bn.body };
      rows.push({ ...row("bn"), id, postId: id });
    } else if (!bn.postId) {
      // An old row from before posts had two languages.
      await db.insert(s.posts).values({ id: bn.id, originalLocale: "bn" }).onConflictDoNothing();
      await db.update(s.articles).set({ postId: bn.id }).where(eq(s.articles.id, bn.id));
    }
    rows.push({ ...row("en"), id: crypto.randomUUID(), translationOf: bn.id, postId: bn.postId ?? bn.id, translationStatus: "human", basedOnHash: await contentHash(bn.title, bn.body) });
  }
  const added = await addArticles(db, rows);
  console.log(`✓ blog batch: ${added} new rows (${all.length} posts × 2 languages)`);
  return whole;
}

/** New articles with the post each belongs to (an original's post has its own id), together or not at all. A row that is there already stays. Returns how many went in. */
export async function addArticles(db: DB, rows: (typeof s.articles.$inferInsert & { id: string })[]): Promise<number> {
  if (!rows.length) return 0;
  let added = 0;
  await db.transaction(async (tx) => {
    const posts = rows.filter((r) => r.postId === r.id);
    if (posts.length) await tx.insert(s.posts).values(posts.map((r) => ({ id: r.id, originalLocale: r.locale ?? "bn" }))).onConflictDoNothing();
    await inPieces(rows, async (x) => (added += (await tx.insert(s.articles).values(x).onConflictDoNothing().returning({ id: s.articles.id })).length), 100);
  });
  return added;
}
