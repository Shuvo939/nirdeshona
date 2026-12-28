import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("search finds everything (local Postgres)", () => {
  it("finds posts (own, group, tutor), groups, tutors and people", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { search, searchIn } = await import("./index");

    const t = Date.now();
    const word = `ঝিনুকমালা${t % 100000}`;
    const [a, b] = ["a", "b"].map((x) => `itest-search-${x}-${t}`);
    await db.insert(s.users).values([
      { id: a, name: `রুমানা ${word}`, email: `${a}@example.invalid`, emailVerified: true },
      { id: b, name: "শিক্ষক", email: `${b}@example.invalid`, emailVerified: true },
    ]);
    const [g] = await db.insert(s.forumGroups).values({ slug: `itest-g-${t}`, nameBn: `${word} গ্রুপ`, nameEn: "G" }).returning({ id: s.forumGroups.id });
    try {
      const rows = await db
        .insert(s.forumThreads)
        .values([
          { kind: "post", authorId: a, body: `আমার পোস্টে ${word} আছে` },
          { kind: "post", authorId: a, groupId: g.id, body: `গ্রুপে ${word}` },
          { kind: "post", authorId: b, body: `${word} নিয়ে পরামর্শ` },
          { kind: "post", authorId: a, body: `গোপনে ${word}`, anonymous: true },
        ])
        .returning({ id: s.forumThreads.id });

      const hits = await search(word, "bn", 20);
      const kinds = (k: string) => hits.filter((h) => h.kind === k);
      expect(kinds("post").map((h) => h.id).sort()).toEqual(rows.map((r) => r.id).sort());
      expect(kinds("post").find((h) => h.id === rows[1].id)?.path).toBe(`/community/groups/itest-g-${t}/posts/${rows[1].id}`);
      // An anonymous post never shows who wrote it.
      expect(kinds("post").find((h) => h.id === rows[3].id)?.snippet).not.toContain("রুমানা");
      expect(kinds("group")).toHaveLength(1);
      expect(kinds("person").map((h) => h.id)).toEqual([a]);

      // Kept to one list: every post, or the groups and what is posted in them.
      const posts = await searchIn("posts", word, "bn", 20);
      expect(posts.map((h) => h.id).sort()).toEqual(rows.map((r) => r.id).sort());
      const inGroups = await searchIn("groups", word, "bn", 20);
      expect(inGroups.map((h) => h.id).sort()).toEqual([g.id, rows[1].id].sort());

      await db.delete(s.forumThreads).where(inArray(s.forumThreads.id, rows.map((r) => r.id)));
    } finally {
      await db.delete(s.forumGroups).where(eq(s.forumGroups.id, g.id));
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});
