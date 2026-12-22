import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("search finds everything (local Postgres)", () => {
  it("finds posts (own, group, tutor), groups, tutors and people", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { search } = await import("./index");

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
          { kind: "post", authorId: b, body: `টিউটরের ${word} পরামর্শ` },
          { kind: "post", authorId: a, body: `গোপনে ${word}`, anonymous: true },
        ])
        .returning({ id: s.forumThreads.id });
      await db.insert(s.tutorProfiles).values({ userId: b, code: `T-SR${t % 100000}`, headline: `${word} পড়াই`, district: "dhaka", status: "verified" });

      const hits = await search(word, "bn", 20);
      const kinds = (k: string) => hits.filter((h) => h.kind === k);
      expect(kinds("post").map((h) => h.id).sort()).toEqual(rows.map((r) => r.id).sort());
      expect(kinds("post").find((h) => h.id === rows[1].id)?.path).toBe(`/community/groups/itest-g-${t}/posts/${rows[1].id}`);
      expect(kinds("post").find((h) => h.id === rows[2].id)?.snippet).toContain("টিউটর");
      // An anonymous post never shows who wrote it.
      expect(kinds("post").find((h) => h.id === rows[3].id)?.snippet).not.toContain("রুমানা");
      expect(kinds("group")).toHaveLength(1);
      expect(kinds("tutor").map((h) => h.id)).toEqual([`T-SR${t % 100000}`]);
      expect(kinds("person").map((h) => h.id)).toEqual([a]);

      await db.delete(s.forumThreads).where(inArray(s.forumThreads.id, rows.map((r) => r.id)));
    } finally {
      await db.delete(s.tutorProfiles).where(eq(s.tutorProfiles.userId, b));
      await db.delete(s.forumGroups).where(eq(s.forumGroups.id, g.id));
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});
