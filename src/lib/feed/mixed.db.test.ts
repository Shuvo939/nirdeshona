import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("mixed community feed (local Postgres)", () => {
  it("mixes blog posts, members' own posts, group posts and questions", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { createThread } = await import("@/lib/forum");
    const { mixedByIds, mixedOrder, savedThreads, THREAD } = await import("./mixed");

    const t = Date.now();
    const [a, b] = [`itest-mix-a-${t}`, `itest-mix-b-${t}`];
    await db.insert(s.users).values([a, b].map((id) => ({ id, name: id, email: `${id}@example.invalid`, emailVerified: true })));
    const [g] = await db.insert(s.forumGroups).values({ slug: `itest-${t}`, nameBn: "পরীক্ষা গ্রুপ", nameEn: "Test group" }).returning({ id: s.forumGroups.id });
    await db.insert(s.groupMembers).values({ groupId: g.id, userId: a });
    const [blog] = await db.select().from(s.sections).where(eq(s.sections.slug, "blog"));
    try {
      const own = await createThread({ id: a, staff: false }, { kind: "post", body: "আমার নিজের পোস্ট, কোনো গ্রুপে নয়", locale: "bn" });
      expect(own.ok).toBe(true);
      await db.update(s.forumThreads).set({ createdAt: new Date(Date.now() - 60_000) }).where(eq(s.forumThreads.authorId, a));
      const inGroup = await createThread({ id: a, staff: false }, { kind: "post", body: "গ্রুপের পোস্ট", groupId: g.id, locale: "bn" });
      const q = await createThread({ id: b, staff: false }, { kind: "question", title: "একটি প্রশ্ন কীভাবে করব?", body: "বিস্তারিত", locale: "bn" });
      expect(inGroup.ok && q.ok).toBe(true);
      if (!own.ok || !inGroup.ok || !q.ok) return;
      // b likes a's own post.
      await db.insert(s.forumVotes).values({ userId: b, targetType: "thread", targetId: own.id, value: 1 });
      await db.update(s.forumThreads).set({ score: 1 }).where(eq(s.forumThreads.id, own.id));

      const order = await mixedOrder({ locale: "bn", blogSectionId: blog.id, sort: "latest", viewer: null });
      const mine = [THREAD + q.id, THREAD + inGroup.id, THREAD + own.id];
      expect(order.filter((x) => mine.includes(x))).toEqual(mine); // newest first
      expect(order.some((x) => !x.startsWith(THREAD))).toBe(true); // blog posts are there too

      const items = await mixedByIds([...mine, order.find((x) => !x.startsWith(THREAD))!], { id: b, staff: false }, "bn");
      expect(items.map((i) => i.thread?.kind ?? "blog")).toEqual(["question", "post", "post", "blog"]);
      expect(items[1].thread?.group?.slug).toBe(`itest-${t}`);
      expect(items[2].thread?.group).toBeNull();
      expect(items[2].thread?.liked).toBe(true);
      expect(items[2].thread?.likes).toBe(1);

      // For you: a member of the group sees its post ranked (it's there, and nothing breaks).
      const forA = await mixedOrder({ locale: "bn", blogSectionId: blog.id, sort: "foryou", viewer: { id: a }, seed: "abc" });
      expect(forA).toContain(THREAD + inGroup.id);

      // Saved: b saves a's post and the question; newest save first, marked as saved.
      await db.insert(s.threadBookmarks).values([{ userId: b, threadId: own.id, createdAt: new Date(Date.now() - 1000) }, { userId: b, threadId: q.id }]);
      const saved = await savedThreads(b, "bn");
      expect(saved.map((x) => x.id)).toEqual([q.id, own.id]);
      expect(saved.every((x) => x.saved)).toBe(true);
      expect(saved[1].body).toContain("আমার নিজের পোস্ট");

      // Tabs: each kind holds only its own.
      const tab = async (kind: "posts" | "groups" | "tutors" | "qa" | "blog") =>
        (await mixedOrder({ locale: "bn", blogSectionId: blog.id, sort: "latest", viewer: null, kind })).filter((x) => mine.includes(x) || !x.startsWith(THREAD));
      expect((await tab("posts")).filter((x) => mine.includes(x))).toEqual([THREAD + own.id]);
      expect(await tab("groups")).toEqual([THREAD + inGroup.id]);
      expect(await tab("qa")).toEqual([THREAD + q.id]);
      expect((await tab("blog")).every((x) => !x.startsWith(THREAD))).toBe(true);
      expect((await tab("posts")).some((x) => !x.startsWith(THREAD))).toBe(false);
      expect(await tab("tutors")).toEqual([]);
      await db.insert(s.tutorProfiles).values({ userId: b, code: `T-IT${t % 100000}`, headline: "Physics", district: "Dhaka", status: "verified" });
      expect(await tab("tutors")).toEqual([THREAD + q.id]);
    } finally {
      await db.delete(s.tutorProfiles).where(eq(s.tutorProfiles.userId, b));
      await db.delete(s.forumThreads).where(inArray(s.forumThreads.authorId, [a, b]));
      await db.delete(s.forumGroups).where(eq(s.forumGroups.id, g.id));
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});
