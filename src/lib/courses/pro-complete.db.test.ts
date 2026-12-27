import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("finishing Pro lessons (test Postgres)", () => {
  it("a free learner can't finish a Pro lesson, so no certificate skips it", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const k = await import("./index");
    const id = `itest-pro-${Date.now()}`;
    await db.insert(s.users).values({ id, name: id, email: `${id}@example.invalid`, emailVerified: true });
    const [course] = await db.insert(s.courses).values({ slug: id, title: "প্রো টেস্ট", status: "published", access: "mixed" }).returning({ id: s.courses.id });
    try {
      const [m] = await db.insert(s.courseModules).values({ courseId: course.id, title: "ক" }).returning({ id: s.courseModules.id });
      const [free, pro] = await db
        .insert(s.courseLessons)
        .values([{ courseId: course.id, moduleId: m.id, title: "ফ্রি" }, { courseId: course.id, moduleId: m.id, title: "প্রো", pro: true, sort: 1 }])
        .returning({ id: s.courseLessons.id });
      await db.insert(s.enrollments).values({ userId: id, courseId: course.id });
      expect(await k.completeLesson(id, free.id)).toMatchObject({ ok: true, courseDone: false });
      expect(await k.completeLesson(id, pro.id)).toMatchObject({ ok: false, error: "pro" });
      expect(await db.select().from(s.certificates).where(eq(s.certificates.userId, id))).toHaveLength(0);
      // With the course granted, the same lesson finishes the course.
      await db.insert(s.courseGrants).values({ userId: id, courseId: course.id });
      expect(await k.completeLesson(id, pro.id)).toMatchObject({ ok: true, courseDone: true });
    } finally {
      await db.delete(s.courses).where(eq(s.courses.id, course.id));
      await db.delete(s.users).where(eq(s.users.id, id));
    }
  });
});
