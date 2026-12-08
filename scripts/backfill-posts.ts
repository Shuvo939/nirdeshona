/*
 * Moves existing articles into posts (bilingual CMS, step 1). Safe to run more than once.
 *
 *   npx tsx scripts/backfill-posts.ts           → dry run: prints the plan, changes nothing
 *   npx tsx scripts/backfill-posts.ts --apply   → applies it in one transaction
 *
 * Uses only links an editor made (`translation_of`); never matches articles by slug or title.
 * Anything ambiguous is reported and left unlinked (pages keep working through translation_of).
 * Production: run only with the owner's approval, after taking a Neon restore point.
 */
import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as s from "../src/lib/db/schema";
import { contentHash, planPostLinks } from "../src/lib/content/versions";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL missing");
const apply = process.argv.includes("--apply");

const target = new URL(url);
console.log(`Database: ${target.hostname} / ${target.pathname.slice(1)}  (${apply ? "APPLY" : "dry run"})`);

const client = postgres(url, { max: 1, prepare: false });
const db = drizzle(client, { schema: s, casing: "snake_case" });

async function main() {
  const rows = await db
    .select({ id: s.articles.id, locale: s.articles.locale, translationOf: s.articles.translationOf, postId: s.articles.postId, title: s.articles.title, body: s.articles.body, status: s.articles.status })
    .from(s.articles);
  const existing = (await db.select({ id: s.posts.id }).from(s.posts)).map((p) => p.id);
  const plan = planPostLinks(rows, existing);
  const byId = new Map(rows.map((r) => [r.id, r]));

  const translations = plan.links.filter((l) => l.translationStatus === "human");
  console.log(`Articles: ${rows.length} (already linked: ${plan.alreadyLinked})`);
  console.log(`Posts to create: ${plan.newPosts.length}`);
  console.log(`Links: ${plan.links.length} (originals ${plan.links.length - translations.length}, translations ${translations.length})`);
  for (const l of translations) {
    const a = byId.get(l.articleId)!;
    const o = byId.get(l.postId)!;
    console.log(`  ${a.locale} "${a.title.slice(0, 50)}"  →  ${o.locale} "${o.title.slice(0, 50)}"`);
  }
  console.log(`Conflicts (left unlinked, need a person): ${plan.conflicts.length}`);
  for (const c of plan.conflicts) console.log(`  ${c.articleId}: ${c.reason} — ${c.detail}`);

  if (!apply) {
    console.log("\nDry run only. Re-run with --apply to write.");
    return;
  }

  await db.transaction(async (tx) => {
    if (plan.newPosts.length) await tx.insert(s.posts).values(plan.newPosts).onConflictDoNothing();
    for (const l of plan.links) {
      // A translation starts "up to date" with the original's current text.
      const original = byId.get(l.postId)!;
      const basedOnHash = l.translationStatus === "human" ? await contentHash(original.title, original.body) : null;
      await tx.execute(sql`
        update articles set post_id = ${l.postId}, translation_status = ${l.translationStatus}, based_on_hash = ${basedOnHash}
        where id = ${l.articleId} and post_id is null`);
    }
  });
  const [left] = await db.execute<{ n: number }>(sql`select count(*)::int as n from articles where post_id is null`);
  console.log(`\nApplied. Articles still without a post: ${left?.n ?? "?"}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => client.end());
