import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: () => undefined }));

/* Calling a running exam off (ITEST=1, scratch database). */
describe.runIf(process.env.ITEST)("an exam called off (local Postgres)", { timeout: 60_000 }, () => {
  const tag = `itest-cancel-${Date.now()}`;
  const [me, other] = [`${tag}-a`, `${tag}-b`];
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let x: typeof import("./service");
  let o: typeof import("drizzle-orm");
  const ids: Record<string, string> = {};
  const attempts = (examId: string) => db.select().from(s.examAttempts).where(o.eq(s.examAttempts.examId, examId));

  beforeAll(async () => {
    [{ db }, s, x, o] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema"), import("./service"), import("drizzle-orm")]);
    await db.insert(s.users).values([me, other].map((id) => ({ id, name: id, email: `${id}@example.test` })));
    const [q] = await db.insert(s.questions).values({ type: "short_answer", evaluation: "rule", stem: tag, status: "active" }).returning({ id: s.questions.id });
    ids.q = q.id;
    const now = Date.now();
    for (const mode of ["practice", "live"] as const) {
      const [e] = await db.insert(s.exams).values({ slug: `${tag}-${mode}`, title: tag, mode, status: "open", durationMinutes: 10, maxAttempts: 1, startsAt: new Date(now - 60_000), endsAt: new Date(now + 3600_000) }).returning({ id: s.exams.id });
      await db.insert(s.examQuestions).values({ examId: e.id, questionId: q.id, sort: 0 });
      ids[mode] = e.id;
    }
  });
  afterAll(async () => {
    await db.delete(s.exams).where(o.inArray(s.exams.id, [ids.practice, ids.live]));
    await db.delete(s.questions).where(o.eq(s.questions.id, ids.q));
    await db.delete(s.users).where(o.inArray(s.users.id, [me, other]));
  });

  it("goes with its answers and doesn't use up a try; nobody else can do it", async () => {
    const a = await x.startAttempt(ids.practice, me);
    await expect(x.cancelAttempt(a.id, other)).rejects.toMatchObject({ code: "not_found" });
    expect(await attempts(ids.practice)).toHaveLength(1);
    await x.cancelAttempt(a.id, me);
    expect(await attempts(ids.practice)).toHaveLength(0);
    expect(await db.select().from(s.attemptAnswers).where(o.eq(s.attemptAnswers.attemptId, a.id))).toHaveLength(0);
    await expect(x.cancelAttempt(a.id, me)).rejects.toMatchObject({ code: "not_found" });
    // The exam allows one try: it is still there.
    const b = await x.startAttempt(ids.practice, me);
    expect(b.attemptNo).toBe(1);
    await x.submitAttempt(b.id, me);
    // Handed in: its result stays.
    await expect(x.cancelAttempt(b.id, me)).rejects.toMatchObject({ code: "closed" });
    expect(await attempts(ids.practice)).toHaveLength(1);
  });

  it("never a live exam", async () => {
    const a = await x.startAttempt(ids.live, me);
    await expect(x.cancelAttempt(a.id, me)).rejects.toMatchObject({ code: "closed" });
    expect(await attempts(ids.live)).toHaveLength(1);
  });
});
