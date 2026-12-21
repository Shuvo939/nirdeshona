import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("views: the author's own reading (local Postgres)", () => {
  it("finds the viewer's own posts, questions and co-authored blog posts", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { ownItems } = await import("./views");

    const t = Date.now();
    const [a, b] = ["a", "b"].map((x) => `itest-views-${x}-${t}`);
    await db.insert(s.users).values([a, b].map((id) => ({ id, name: id, email: `${id}@example.invalid`, emailVerified: true })));
    const [sec] = await db.select({ id: s.sections.id }).from(s.sections).limit(1);
    try {
      const [mine, theirs] = await db
        .insert(s.forumThreads)
        .values([
          { kind: "post", authorId: a, body: "আমার পোস্ট" },
          { kind: "post", authorId: b, body: "ওর পোস্ট" },
        ])
        .returning({ id: s.forumThreads.id });
      const [lead, co, other] = await db
        .insert(s.articles)
        .values([
          { sectionId: sec.id, slug: `itv-lead-${t}`, title: "lead", authorId: a },
          { sectionId: sec.id, slug: `itv-co-${t}`, title: "co", authorId: b },
          { sectionId: sec.id, slug: `itv-other-${t}`, title: "other", authorId: b },
        ])
        .returning({ id: s.articles.id });
      await db.insert(s.articleAuthors).values({ articleId: co.id, userId: a });

      const own = await ownItems(a, [
        { type: "thread", id: mine.id },
        { type: "thread", id: theirs.id },
        { type: "article", id: lead.id },
        { type: "article", id: co.id },
        { type: "article", id: other.id },
      ]);
      expect([...own].sort()).toEqual([`article:${co.id}`, `article:${lead.id}`, `thread:${mine.id}`].sort());
      expect((await ownItems(b, [{ type: "article", id: lead.id }])).size).toBe(0);

      await db.delete(s.articles).where(inArray(s.articles.id, [lead.id, co.id, other.id]));
      await db.delete(s.forumThreads).where(inArray(s.forumThreads.id, [mine.id, theirs.id]));
    } finally {
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});
