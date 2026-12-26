import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("mixed community feed (local Postgres)", () => {
  it("mixes blog posts and group posts, and nothing else", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { createThread } = await import("@/lib/forum");
    const { mixedByIds, mixedOrder, savedThreads, THREAD } = await import("./mixed");

    const t = Date.now();
    const [a, b] = [`itest-mix-a-${t}`, `itest-mix-b-${t}`];
    await db.insert(s.users).values([a, b].map((id) => ({ id, name: id, email: `${id}@example.invalid`, emailVerified: true })));
    const [g] = await db.insert(s.forumGroups).values({ slug: `itest-${t}`, nameBn: "পরীক্ষা গ্রুপ", nameEn: "Test group" }).returning({ id: s.forumGroups.id });
    await db.insert(s.groupMembers).values([a, b].map((userId) => ({ groupId: g.id, userId })));
    const [blog] = await db.select().from(s.sections).where(eq(s.sections.slug, "blog"));
    try {
      // An old post outside any group and an old question: neither is in the feed any more.
      const [lone] = await db.insert(s.forumThreads).values({ kind: "post", authorId: a, body: "গ্রুপের বাইরের পুরোনো পোস্ট" }).returning({ id: s.forumThreads.id });
      const [q] = await db.insert(s.forumThreads).values({ kind: "question", authorId: b, title: "পুরোনো প্রশ্ন", body: "…" }).returning({ id: s.forumThreads.id });
      await db.update(s.forumThreads).set({ createdAt: new Date(Date.now() - 120_000) }).where(inArray(s.forumThreads.authorId, [a, b]));
      const own = await createThread({ id: a, staff: false }, { body: "গ্রুপে প্রথম পোস্ট", groupId: g.id, locale: "bn" });
      const inGroup = await createThread({ id: b, staff: false }, { body: "গ্রুপের পোস্ট", groupId: g.id, locale: "bn" });
      expect(own.ok && inGroup.ok).toBe(true);
      if (!own.ok || !inGroup.ok) return;
      // b likes a's own post.
      await db.insert(s.forumVotes).values({ userId: b, targetType: "thread", targetId: own.id, value: 1 });
      await db.update(s.forumThreads).set({ score: 1 }).where(eq(s.forumThreads.id, own.id));

      const order = await mixedOrder({ locale: "bn", blogSectionId: blog.id, sort: "latest", viewer: null });
      const mine = [THREAD + inGroup.id, THREAD + own.id];
      expect(order.filter((x) => mine.includes(x))).toEqual(mine); // newest first
      expect(order).not.toContain(THREAD + lone.id);
      expect(order).not.toContain(THREAD + q.id);
      expect(order.some((x) => !x.startsWith(THREAD))).toBe(true); // blog posts are there too

      const items = await mixedByIds([...mine, order.find((x) => !x.startsWith(THREAD))!], { id: b, staff: false }, "bn");
      expect(items.map((i) => (i.thread ? "post" : "blog"))).toEqual(["post", "post", "blog"]);
      expect(items[0].thread?.group?.slug).toBe(`itest-${t}`);
      expect(items[1].thread?.liked).toBe(true);
      expect(items[1].thread?.likes).toBe(1);

      // For you: a member of the group sees its post ranked (it's there, and nothing breaks).
      const forA = await mixedOrder({ locale: "bn", blogSectionId: blog.id, sort: "foryou", viewer: { id: a }, seed: "abc" });
      expect(forA).toContain(THREAD + inGroup.id);

      // Saved: b saves both posts; newest save first, marked as saved.
      await db.insert(s.threadBookmarks).values([{ userId: b, threadId: own.id, createdAt: new Date(Date.now() - 1000) }, { userId: b, threadId: inGroup.id }]);
      const saved = await savedThreads(b, "bn");
      expect(saved.map((x) => x.id)).toEqual([inGroup.id, own.id]);
      expect(saved.every((x) => x.saved)).toBe(true);
      expect(saved[1].body).toContain("প্রথম পোস্ট");

      // Tabs: each kind holds only its own.
      const tab = async (kind: "groups" | "blog") =>
        (await mixedOrder({ locale: "bn", blogSectionId: blog.id, sort: "latest", viewer: null, kind })).filter((x) => mine.includes(x) || !x.startsWith(THREAD));
      expect(await tab("groups")).toEqual(mine);
      expect((await tab("blog")).every((x) => !x.startsWith(THREAD))).toBe(true);
    } finally {
      await db.delete(s.forumThreads).where(inArray(s.forumThreads.authorId, [a, b]));
      await db.delete(s.forumGroups).where(eq(s.forumGroups.id, g.id));
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});
