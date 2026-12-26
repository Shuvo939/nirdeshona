import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("member Trash (local Postgres)", () => {
  it("deletes go to the owner's bin, come back as they were, and erase only from the bin", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { setThreadStatus } = await import("@/lib/forum");
    const { removeNotifications, listNotifications } = await import("@/lib/community/notify");
    const { deleteNote, deleteReview, lessonNotesFor, ratingBreakdown } = await import("@/lib/courses");
    const { memberTrash, restoreMember, purgeMember, purgeExpiredMemberTrash } = await import("./member");

    const stamp = Date.now();
    const me = `itest-trash-${stamp}`;
    const mod = `itest-trash-mod-${stamp}`;
    await db.insert(s.users).values([
      { id: me, name: "Trash test", email: `${me}@example.invalid`, emailVerified: true },
      { id: mod, name: "Moderator", email: `${mod}@example.invalid`, emailVerified: true },
    ]);
    const [course] = await db.insert(s.courses).values({ slug: me, title: "ট্র্যাশ টেস্ট" }).returning({ id: s.courses.id });
    const [m] = await db.insert(s.courseModules).values({ courseId: course.id, title: "অধ্যায়" }).returning({ id: s.courseModules.id });
    const [lesson] = await db.insert(s.courseLessons).values({ courseId: course.id, moduleId: m.id, title: "পাঠ" }).returning({ id: s.courseLessons.id });
    const [q] = await db.insert(s.forumThreads).values({ kind: "question", authorId: me, title: "নিজের প্রশ্ন", body: "বিস্তারিত", status: "closed" }).returning({ id: s.forumThreads.id });
    const [other] = await db.insert(s.forumThreads).values({ kind: "question", authorId: mod, title: "অন্যের প্রশ্ন", body: "…" }).returning({ id: s.forumThreads.id });
    const [ans] = await db.insert(s.forumAnswers).values({ threadId: other.id, authorId: me, body: "আমার উত্তর" }).returning({ id: s.forumAnswers.id });
    await db.update(s.forumThreads).set({ answerCount: 1 }).where(eq(s.forumThreads.id, other.id));
    const [note] = await db.insert(s.lessonNotes).values({ userId: me, lessonId: lesson.id, body: "নোট" }).returning({ id: s.lessonNotes.id });
    const notes = await db.insert(s.notifications).values([1, 2, 3].map((i) => ({ userId: me, kind: "system", title: `বার্তা ${i}` }))).returning({ id: s.notifications.id });
    await db.insert(s.courseReviews).values({ userId: me, courseId: course.id, rating: 4, body: "ভালো" });

    try {
      // A moderator "deleting" someone else's post hides it; it never lands in the author's bin.
      expect(await setThreadStatus({ id: mod, staff: true }, q.id, "deleted")).toBe(true);
      expect((await db.select().from(s.forumThreads).where(eq(s.forumThreads.id, q.id)))[0].status).toBe("hidden");
      await db.update(s.forumThreads).set({ status: "closed" }).where(eq(s.forumThreads.id, q.id));

      expect(await setThreadStatus({ id: me, staff: false }, q.id, "deleted")).toBe(true);
      // An answer from the old Q&A section, already in the bin: it can still be brought back or erased.
      await db.update(s.forumAnswers).set({ status: "deleted", deletedAt: new Date() }).where(eq(s.forumAnswers.id, ans.id));
      await db.update(s.forumThreads).set({ answerCount: 0 }).where(eq(s.forumThreads.id, other.id));
      await deleteNote(me, note.id);
      expect(await removeNotifications(me, [notes[0].id, notes[1].id])).toBe(2);
      await deleteReview(me, course.id);

      // Gone from everyday lists…
      expect(await lessonNotesFor(me, lesson.id)).toHaveLength(0);
      expect((await listNotifications(me)).map((n) => n.id)).toEqual([notes[2].id]);
      expect(await ratingBreakdown(course.id)).toEqual([0, 0, 0, 0, 0]);

      // …and all in the bin.
      const bin = await memberTrash(me);
      expect(bin.map((r) => r.kind).sort()).toEqual(["answer", "note", "notification", "notification", "review", "thread"]);
      expect(await memberTrash(mod)).toHaveLength(0);
      // Someone else can't touch it.
      expect(await restoreMember(mod, "thread", q.id)).toBe(false);
      expect(await purgeMember(mod, "note", note.id)).toBe(false);

      // Restore puts things back as they were.
      expect(await restoreMember(me, "thread", q.id)).toBe(true);
      expect((await db.select().from(s.forumThreads).where(eq(s.forumThreads.id, q.id)))[0].status).toBe("closed");
      expect(await restoreMember(me, "answer", ans.id)).toBe(true);
      expect((await db.select().from(s.forumThreads).where(eq(s.forumThreads.id, other.id)))[0].answerCount).toBe(1);
      expect(await restoreMember(me, "review", course.id)).toBe(true);
      expect(await ratingBreakdown(course.id)).toEqual([0, 1, 0, 0, 0]);
      expect(await restoreMember(me, "note", note.id)).toBe(true);
      expect(await lessonNotesFor(me, lesson.id)).toHaveLength(1);

      // Delete forever, from the bin only.
      expect(await purgeMember(me, "notification", notes[2].id)).toBe(false); // not in the bin
      expect(await purgeMember(me, "notification", notes[0].id)).toBe(true);
      expect(await db.select().from(s.notifications).where(eq(s.notifications.id, notes[0].id))).toHaveLength(0);

      // After 30 days the cron erases what's left.
      await purgeExpiredMemberTrash(Date.now() + 31 * 86_400_000);
      expect(await db.select().from(s.notifications).where(eq(s.notifications.id, notes[1].id))).toHaveLength(0);
      expect(await db.select().from(s.notifications).where(eq(s.notifications.id, notes[2].id))).toHaveLength(1);
      expect(await memberTrash(me)).toHaveLength(0);
    } finally {
      await db.delete(s.forumThreads).where(inArray(s.forumThreads.id, [q.id, other.id]));
      await db.delete(s.courses).where(eq(s.courses.id, course.id));
      await db.delete(s.users).where(inArray(s.users.id, [me, mod]));
    }
  });
});
