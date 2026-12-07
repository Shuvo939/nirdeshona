import { eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const store = new Map<string, { text: string; meta: Record<string, string> }>();
vi.mock("@/lib/storage/r2", () => ({
  putText: async (_k: string, key: string, text: string, _m: string, meta: Record<string, string>) => void store.set(key, { text, meta }),
  getText: async (_k: string, key: string) => store.get(key)?.text ?? null,
}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("archive round trip (local Postgres)", () => {
  it("archives, reads, refuses tampering, restores", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const a = await import("./archive");
    const [exam] = await db.select().from(s.exams).limit(1);
    const [user] = await db.select().from(s.users).limit(1);
    const qs = await db.select().from(s.questions).limit(2);
    const old = new Date(Date.now() - 400 * 86_400_000);
    await db.update(s.exams).set({ mode: "practice" }).where(eq(s.exams.id, exam!.id));
    const [att] = await db.insert(s.examAttempts).values({ examId: exam!.id, userId: user!.id, attemptNo: 999, status: "graded", startedAt: old, expiresAt: old, submittedAt: old, layout: { questions: qs.map((q) => q.id), options: {} }, totalScore: 1, maxScore: 2 }).returning();
    const ans = await db.insert(s.attemptAnswers).values(qs.map((q, i) => ({ attemptId: att!.id, questionId: q.id, response: { text: `x${i}` }, score: i, maxScore: 1, status: "graded" as const, gradedBy: "ai" as const }))).returning();
    await db.insert(s.gradingResults).values({ answerId: ans[0]!.id, provider: "gemini", model: "m", promptVersion: "v1", score: 0, maxScore: 1 });

    const counts = await a.archiveCounts();
    expect(counts.due).toBeGreaterThan(0);
    expect(await a.archiveAttempt(att!.id)).toBe("archived");
    const [after] = await db.select().from(s.examAttempts).where(eq(s.examAttempts.id, att!.id));
    expect(after!.archivedAt).not.toBeNull();
    const [{ n }] = (await db.execute(sql`select count(*)::int as n from attempt_answers where attempt_id = ${att!.id}`)) as unknown as [{ n: number }];
    expect(n).toBe(0);
    const read = await a.archivedAnswers(after!);
    expect(read.map((r) => r.questionId).sort()).toEqual(qs.map((q) => q.id).sort());
    expect(await a.archiveAttempt(att!.id)).toBe("skipped");

    const entry = store.get(after!.archiveKey!)!;
    store.set(after!.archiveKey!, { ...entry, text: entry.text.replace("x0", "y0") });
    await expect(a.archivedAnswers(after!)).rejects.toThrow(/checksum/);
    store.set(after!.archiveKey!, entry);

    expect(await a.restoreAttempt(att!.id)).toEqual({ ok: true, answers: 2 });
    const back = await db.select().from(s.attemptAnswers).where(eq(s.attemptAnswers.attemptId, att!.id));
    expect(back).toHaveLength(2);
    const gr = await db.select().from(s.gradingResults).where(eq(s.gradingResults.answerId, ans[0]!.id));
    expect(gr[0]?.provider).toBe("gemini");
    await db.delete(s.examAttempts).where(eq(s.examAttempts.id, att!.id));
  });
});
