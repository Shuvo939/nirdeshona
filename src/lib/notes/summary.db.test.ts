import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("AI note summaries (local Postgres, AI mocked)", () => {
  it("summarises once, reuses it while notes are unchanged and counts only new ones", { timeout: 60_000 }, async () => {
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: '{"summary":"### কোষ\\n- কোষ জীবনের একক","cards":[{"q":"কোষ কী?","a":"জীবনের একক"}]}', latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), configuredProviders: () => ["mock"], completeJson: ai }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const { summarizeCourse, mySummaries } = await import("./summary");
    const id = `itest-sum-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Summary test", email: `${id}@example.invalid`, emailVerified: true });
    const [course] = await db.insert(s.courses).values({ slug: id, title: "জীববিজ্ঞান টেস্ট" }).returning({ id: s.courses.id });
    const [mod] = await db.insert(s.courseModules).values({ courseId: course.id, title: "অধ্যায় ১" }).returning({ id: s.courseModules.id });
    const [lesson] = await db.insert(s.courseLessons).values({ courseId: course.id, moduleId: mod.id, title: "কোষ" }).returning({ id: s.courseLessons.id });
    try {
      expect(await summarizeCourse({ userId: id, courseId: course.id, lang: "bn" })).toEqual({ ok: false, error: "empty" });
      await db.insert(s.lessonNotes).values({ userId: id, lessonId: lesson.id, body: "কোষ" });
      expect(await summarizeCourse({ userId: id, courseId: course.id, lang: "bn" })).toEqual({ ok: false, error: "too_short" });
      await db.insert(s.lessonNotes).values({ userId: id, lessonId: lesson.id, body: "কোষ জীবনের গঠনগত ও কার্যগত একক। মাইটোকন্ড্রিয়া কোষের শক্তিঘর, রাইবোজোম প্রোটিন তৈরি করে, নিউক্লিয়াস কোষের নিয়ন্ত্রণকেন্দ্র।" });

      const first = await summarizeCourse({ userId: id, courseId: course.id, lang: "bn" });
      expect(first.ok && !first.cached && first.remaining).toBe(9);
      const again = await summarizeCourse({ userId: id, courseId: course.id, lang: "bn" });
      expect(again.ok && again.cached && again.remaining).toBe(9);
      expect(ai).toHaveBeenCalledTimes(1);
      expect((await mySummaries(id))[0].cards).toEqual([{ q: "কোষ কী?", a: "জীবনের একক" }]);

      await db.insert(s.lessonNotes).values({ userId: id, lessonId: lesson.id, body: "গলজি বস্তু প্রোটিন প্যাকেট করে পাঠায়।" });
      const changed = await summarizeCourse({ userId: id, courseId: course.id, lang: "bn" });
      expect(changed.ok && !changed.cached && changed.remaining).toBe(8);
      expect(ai).toHaveBeenCalledTimes(2);
      expect(await mySummaries(id)).toHaveLength(1);
    } finally {
      await db.delete(s.usageCounters).where(and(eq(s.usageCounters.userId, id), eq(s.usageCounters.feature, "ai.summary")));
      await db.delete(s.courses).where(eq(s.courses.id, course.id));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});
