import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("study planner (local Postgres)", () => {
  it("keeps routines, tasks and ticks; the work done on the site ticks itself; reminders come once", { timeout: 60_000 }, async () => {
    const store = new Map<string, unknown>();
    const push = vi.fn(async () => 1);
    vi.doMock("@/lib/push", () => ({ sendPush: push }));
    vi.doMock("@/lib/ops/store", () => ({ opsStore: () => ({ get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => void store.set(k, v) }) }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const P = await import("./planner");
    const { itemsOn, NO_WORK } = await import("./plan-items");
    const { addDays, dhakaNow } = await import("./planner-rules");
    const { refreshReminder, studyReminders } = await import("./remind");
    const id = `itest-plan-${Date.now()}`;
    const other = `${id}-b`;
    await db.insert(s.users).values([id, other].map((u) => ({ id: u, name: "Plan test", email: `${u}@example.invalid`, emailVerified: true })));
    const today = dhakaNow();
    const base = { ...NO_WORK, weekday: today.weekday, startMin: 600, minutes: 30, subject: "Physics", note: null };
    const load = () => P.getBoard(id, addDays(today.day, -8), addDays(today.day, 8));
    try {
      const one = await P.addSession(id, base);
      expect(await P.setCheck(id, one, today.day, true)).toBe(true);
      expect(await P.setCheck(other, one, today.day, true)).toBe(false); // someone else's
      expect(itemsOn(await load(), today.day).map((i) => i.done)).toEqual([true]);
      expect(await P.plannerStreak(id)).toBe(1);

      // A new routine puts the old one aside: its tick still shows, and it can come back.
      await P.replaceRoutine(id, [{ ...base, subject: "Exam", activity: "exam" }, { ...base, startMin: 700, activity: "review", subject: "Revision" }]);
      let b = await load();
      expect(b.sessions.map((x) => x.subject)).toEqual(["Exam", "Revision"]);
      expect(itemsOn(b, today.day).filter((i) => i.kind === "past")).toHaveLength(1);
      const old = await P.oldRoutines(id);
      expect(old).toHaveLength(1);

      // An exam handed in today ticks the exam session, and nothing else.
      const [exam] = await db.insert(s.exams).values({ slug: id, title: "Plan test" }).returning({ id: s.exams.id });
      const now = new Date();
      await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, attemptNo: 1, status: "graded", expiresAt: now, submittedAt: now, layout: { questions: [], options: {} } });
      b = { ...b, ...(await P.tickDone(id, b, today.day)) };
      expect(itemsOn(b, today.day).filter((i) => i.auto).map((i) => i.title)).toEqual(["Exam"]);
      expect(itemsOn(await load(), today.day).filter((i) => i.auto)).toHaveLength(1); // kept
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));

      expect(await P.restoreRoutine(id, new Date(old[0].at))).toBe(true);
      expect((await load()).sessions.map((x) => x.subject)).toEqual(["Physics"]);

      // Tasks: done, thrown away, brought back.
      expect(await P.addTasks(id, [{ ...NO_WORK, day: today.day, startMin: null, minutes: 20, title: "Task", note: null }])).toBe(true);
      const [t] = await P.getTasks(id, today.day, today.day);
      expect(await P.setTaskDone(other, t.id, true)).toBe(false);
      expect(await P.setTaskDone(id, t.id, true)).toBe(true);
      await P.deleteTask(id, t.id);
      expect(await P.getTasks(id, today.day, today.day)).toEqual([]);
      expect(await P.restorePlan(other, t.id)).toBe(false);
      expect(await P.restorePlan(id, t.id)).toBe(true);
      expect(await P.getTasks(id, today.day, today.day)).toHaveLength(1);

      // Reminders, on a Monday far away: the session is Tuesday 10:00, ten minutes before.
      const monday = new Date("2031-01-06T06:00:00Z");
      await P.replaceRoutine(id, [{ ...base, weekday: 2 }]);
      const [only] = (await load()).sessions;
      await P.savePlan(id, { remindMin: 10 });
      store.clear(); // saving looked at the real clock
      await refreshReminder(id, monday);
      expect(store.get("study.remind.next")).toBe("2031-01-07T03:50:00.000Z");
      expect((await studyReminders(monday)).sent).toBe(0);
      const due = new Date("2031-01-07T03:45:00Z");
      expect(await studyReminders(due)).toEqual({ sent: 1, next: "2031-01-14T03:50:00.000Z" });
      expect((await studyReminders(due)).sent).toBe(0);
      // Ticked before the reminder: none that day, and the week after still comes.
      await db.insert(s.studyChecks).values({ sessionId: only.id, userId: id, day: "2031-01-14" });
      expect(await studyReminders(new Date("2031-01-14T03:45:00Z"))).toEqual({ sent: 0, next: "2031-01-21T03:50:00.000Z" });
    } finally {
      await db.delete(s.exams).where(eq(s.exams.slug, id));
      for (const u of [id, other]) await db.delete(s.users).where(eq(s.users.id, u));
      vi.doUnmock("@/lib/push");
      vi.doUnmock("@/lib/ops/store");
    }
  });
});
