import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("course Q&A, course notes and announcements (test Postgres)", () => {
  it("one list per course, answers stay on their lesson, notes on the whole course, bells once", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const c = await import("@/lib/community/comments");
    const k = await import("./index");
    const n = await import("./news");
    const { memberTrash } = await import("@/lib/trash/member");

    const stamp = Date.now();
    const [a, b, out] = ["a", "b", "out"].map((x) => `itest-talk-${x}-${stamp}`);
    await db.insert(s.users).values([a, b, out].map((id) => ({ id, name: id, email: `${id}@example.invalid`, emailVerified: true })));
    const [course] = await db.insert(s.courses).values({ slug: a, title: "আলাপ টেস্ট", status: "published" }).returning({ id: s.courses.id });
    const [m] = await db.insert(s.courseModules).values({ courseId: course.id, title: "অধ্যায় ১" }).returning({ id: s.courseModules.id });
    const [lesson] = await db.insert(s.courseLessons).values({ courseId: course.id, moduleId: m.id, title: "পাঠ ১" }).returning({ id: s.courseLessons.id });
    await db.insert(s.enrollments).values([a, b].map((userId) => ({ userId, courseId: course.id })));
    const staff = (id: string) => ({ id, name: id, staff: true }); // staff: no slow mode between posts
    const whole = { kind: "course" as const, id: course.id };
    const one = { kind: "lesson" as const, id: lesson.id };

    try {
      // Who may read: enrolled learners and staff.
      expect(await c.courseThreadAccess(whole, { id: a, staff: false })).toBe(course.id);
      expect(await c.courseThreadAccess(whole, { id: out, staff: false })).toBeNull();
      expect(await c.courseThreadAccess(whole, null)).toBeNull();

      const q1 = await c.addComment(staff(a), one, "পাঠের প্রশ্ন", null, "bn");
      const q2 = await c.addComment(staff(a), whole, "কোর্সের প্রশ্ন", null, "bn");
      expect(q1.ok && q2.ok).toBe(true);
      if (!q1.ok || !q2.ok) return;
      // Answered from the course's list, the answer lands on the lesson.
      const r1 = await c.addComment(staff(b), whole, "পাঠের উত্তর", q1.id, "bn");
      expect(r1.ok).toBe(true);
      expect((await c.listThread(one, null, "bn")).map((x) => x.body)).toEqual(["পাঠের প্রশ্ন", "পাঠের উত্তর"]);
      const all = await c.listThread(whole, null, "bn");
      expect(all.map((x) => [x.body, x.lesson?.title ?? null])).toEqual([["পাঠের প্রশ্ন", "পাঠ ১"], ["কোর্সের প্রশ্ন", null], ["পাঠের উত্তর", "পাঠ ১"]]);
      expect((await c.commentPath({ id: q2.id, articleId: null, lessonId: null, courseId: course.id }, "bn"))?.path).toBe(`/courses/${a}#comment-${q2.id}`);
      expect((await c.myComments(a)).find((x) => x.id === q2.id)?.where?.title).toBe("আলাপ টেস্ট");
      await c.setCommentReaction(b, q1.id, "like");
      expect((await c.listCourseThread(whole, course.id, b, "bn")).find((x) => x.id === q1.id)?.reactions).toMatchObject({ total: 1, mine: "like" });

      // Notes on the lesson and on the whole course.
      await k.addNote(a, { lessonId: lesson.id }, "পাঠের নোট", null);
      const cn = await k.addNote(a, { courseId: course.id }, "কোর্সের নোট", "blue");
      expect((await k.myNotes(a, course.id)).map((x) => [x.body, x.lessonId, x.moduleTitle])).toEqual([["কোর্সের নোট", null, ""], ["পাঠের নোট", lesson.id, "অধ্যায় ১"]]);
      expect((await k.lessonNotesFor(a, lesson.id)).length).toBe(1);
      expect((await k.learnerStats(a, course.id, await k.getCurriculum(course.id))).notes).toBe(2);
      await k.deleteNote(a, cn.id);
      expect((await memberTrash(a)).find((x) => x.id === cn.id)).toMatchObject({ detail: "আলাপ টেস্ট" });

      // Announcements: pinned first; the bell rings once, for learners who haven't switched it off.
      await db.insert(s.notificationPrefs).values({ userId: b, channels: { system: { app: false } } });
      const first = await n.saveNews(a, course.id, { id: null, title: "প্রথম", body: "", pinned: true });
      await n.saveNews(a, course.id, { id: null, title: "দ্বিতীয়", body: "x", pinned: false });
      expect((await n.courseNewsFresh(course.id)).map((x) => x.title)).toEqual(["প্রথম", "দ্বিতীয়"]);
      expect(await n.ringNews(course.id, first!, out)).toBe(1);
      expect(await n.ringNews(course.id, first!, out)).toBe(0);
      const bells = await db.select().from(s.notifications).where(inArray(s.notifications.userId, [a, b]));
      expect(bells.filter((x) => x.kind === "system").map((x) => [x.userId, x.body, x.href])).toEqual([[a, "প্রথম", `/courses/${a}#news`]]);
      expect(await n.removeNews(course.id, first!)).toBe(true);
    } finally {
      await db.delete(s.courses).where(eq(s.courses.id, course.id));
      await db.delete(s.users).where(inArray(s.users.id, [a, b, out]));
    }
  });
});
