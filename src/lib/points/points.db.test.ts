import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("helping points (local Postgres)", () => {
  it("counts answers, comments, reactions and reviews for others, with the daily caps", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { pointsOf, refreshPointsSnapshot } = await import("./index");

    const t = Date.now();
    const [a, b, c] = ["a", "b", "c"].map((x) => `itest-pts-${x}-${t}`);
    await db.insert(s.users).values([a, b, c].map((id) => ({ id, name: id, email: `${id}@example.invalid`, emailVerified: true })));
    const day = new Date("2026-12-01T06:00:00Z"); // noon in Dhaka
    const at = (min: number) => new Date(day.getTime() + min * 60_000);
    try {
      // A asks; B answers (long enough), A upvotes the answer.
      const [q] = await db.insert(s.forumThreads).values({ kind: "question", authorId: a, title: "প্রশ্ন", body: "…" }).returning({ id: s.forumThreads.id });
      const [ans] = await db.insert(s.forumAnswers).values({ threadId: q.id, authorId: b, body: "এই উত্তরটি যথেষ্ট লম্বা, তাই এটি গোনা হবে — ত্রিশ অক্ষরের বেশি।", score: 1, createdAt: at(1) }).returning({ id: s.forumAnswers.id });
      await db.insert(s.forumVotes).values({ userId: a, targetType: "answer", targetId: ans.id, value: 1, createdAt: at(2) });
      // B's own short answer to own question earns nothing.
      const [own] = await db.insert(s.forumThreads).values({ kind: "post", authorId: b, body: "আমার পোস্ট" }).returning({ id: s.forumThreads.id });
      // B comments on A's question seven times; A reacts to one of them.
      const cs = await db
        .insert(s.comments)
        .values(Array.from({ length: 7 }, (_, i) => ({ threadId: q.id, userId: b, body: `মন্তব্য ${i}: এটি একটি কাজের, বিস্তারিত মন্তব্য যা ত্রিশ অক্ষরের বেশি।`, createdAt: at(10 + i) })))
        .returning({ id: s.comments.id });
      await db.insert(s.comments).values({ threadId: own.id, userId: b, body: "নিজের পোস্টে নিজের মন্তব্য, যা গোনা হবে না, অনেক লম্বা হলেও।", createdAt: at(30) });
      // A reacts to all seven of B's comments: only five count as A's "cheer" that day.
      await db.insert(s.commentReactions).values(cs.map((x, i) => ({ commentId: x.id, userId: a, kind: "like" as const, createdAt: at(40 + i) })));
      // C reviews three questions in one batch.
      await db.insert(s.auditLog).values({ actorId: c, action: "question.review_approve", targetType: "question", targetId: "x", meta: { count: 3 }, createdAt: at(50) });

      const pb = await pointsOf(b);
      expect(pb.counts.answer).toBe(1); // upvoted
      expect(pb.counts.vote).toBe(1);
      expect(pb.counts.reply).toBe(5); // 1 answer + 7 comments that day, capped at 5
      expect(pb.counts.useful).toBe(7); // every comment someone else reacted to
      expect(pb.counts.reaction).toBe(7);
      const pa = await pointsOf(a);
      expect(pa.counts.cheer).toBe(5); // 1 upvote + 7 reactions, capped at 5
      expect(pa.counts.reply).toBe(0);
      expect((await pointsOf(c)).counts.approve).toBe(3);
      // Helping clearly outweighs: B's helping points vs. passing an exam with a top score.
      expect(pb.total).toBeGreaterThan(pb.weights.exam + pb.weights.topscore);
      // The leaderboard snapshot uses the same events.
      expect(await refreshPointsSnapshot()).toBeGreaterThan(0);
      const [row] = await db.select().from(s.userPoints).where(inArray(s.userPoints.userId, [b]));
      expect(row.total).toBe(pb.total);
    } finally {
      await db.delete(s.userPoints).where(inArray(s.userPoints.userId, [a, b, c]));
      await db.delete(s.auditLog).where(inArray(s.auditLog.actorId, [c]));
      await db.delete(s.users).where(inArray(s.users.id, [a, b, c]));
    }
  });
});
