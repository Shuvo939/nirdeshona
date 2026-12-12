import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("institution quiz report (local Postgres)", () => {
  it("lists every student member with their best result and refuses another institution's quiz", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { quizReport } = await import("./index");
    const tag = `itest${Date.now()}`;
    const people = await db.select({ id: s.users.id, name: s.users.name }).from(s.users).limit(4);
    expect(people.length).toBeGreaterThanOrEqual(4);
    const [teacher, a, b, c] = people;
    const [inst] = await db.insert(s.institutions).values({ slug: tag, name: tag, studentCode: `${tag}S`.slice(-10), teacherCode: `${tag}T`.slice(-10) }).returning();
    const [other] = await db.insert(s.institutions).values({ slug: `${tag}-o`, name: `${tag}-o`, studentCode: `${tag}X`.slice(-10), teacherCode: `${tag}Y`.slice(-10) }).returning();
    await db.insert(s.institutionMembers).values([
      { institutionId: inst.id, userId: teacher.id, role: "teacher" },
      { institutionId: inst.id, userId: a.id, role: "student" },
      { institutionId: inst.id, userId: b.id, role: "student" },
      { institutionId: inst.id, userId: c.id, role: "student" },
    ]);
    const [exam] = await db.insert(s.exams).values({ slug: tag, title: tag, mode: "live", status: "closed", institutionId: inst.id, passMarks: 10 }).returning();
    const [foreign] = await db.insert(s.exams).values({ slug: `${tag}-f`, title: `${tag}-f`, institutionId: other.id }).returning();
    const now = new Date();
    const attempt = (userId: string, no: number, status: "graded" | "submitted", score: number) => ({ examId: exam.id, userId, attemptNo: no, status, expiresAt: now, submittedAt: now, layout: { questions: [], options: {} }, totalScore: score, maxScore: 20 });
    await db.insert(s.examAttempts).values([attempt(a.id, 1, "graded", 8), attempt(a.id, 2, "graded", 16), attempt(b.id, 1, "submitted", 0), attempt(teacher.id, 1, "graded", 20)]);
    try {
      const r = await quizReport(inst.id, exam.id);
      expect(r).not.toBeNull();
      const byId = new Map(r!.rows.map((x) => [x.userId, x]));
      expect(r!.rows.length).toBe(3); // students only; the teacher's attempt is left out
      expect(byId.get(a.id)).toMatchObject({ status: "graded", rank: 1, score: 16, pct: 80, passed: true, attempts: 2 });
      expect(byId.get(b.id)).toMatchObject({ status: "pending", rank: null });
      expect(byId.get(c.id)).toMatchObject({ status: "absent", attempts: 0 });
      expect(r!.summary).toMatchObject({ students: 3, took: 2, graded: 1, absent: 1, avgPct: 80, passed: 1 });
      expect(await quizReport(inst.id, foreign.id)).toBeNull();
    } finally {
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.exams).where(eq(s.exams.id, foreign.id));
      await db.delete(s.institutionMembers).where(eq(s.institutionMembers.institutionId, inst.id));
      await db.delete(s.institutions).where(eq(s.institutions.id, inst.id));
      await db.delete(s.institutions).where(eq(s.institutions.id, other.id));
    }
  });
});
