import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("PDF assistant (local Postgres, AI mocked)", () => {
  it("answers from the excerpts, strips personal details, counts answers and blocks during a live exam", { timeout: 60_000 }, async () => {
    let reply = '{"answer":"সালোকসংশ্লেষণে উদ্ভিদ খাদ্য তৈরি করে (p. 4)।","pages":[4,12]}';
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: reply, latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), configuredProviders: () => ["mock"], completeJson: ai }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const { askPdf } = await import("./index");
    const id = `itest-pdf-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "PDF test", email: `${id}@example.invalid`, emailVerified: true });
    const [exam] = await db.insert(s.exams).values({ slug: id, title: "PDF test" }).returning({ id: s.exams.id });
    const input = { question: "সালোকসংশ্লেষণ কী?", fileName: "biology.pdf", chunks: [{ page: 4, text: "সালোকসংশ্লেষণ হলো খাদ্য তৈরির প্রক্রিয়া। লেখকের ফোন 01712345678।" }], history: [], lang: "bn" as const };
    try {
      const first = await askPdf(id, input);
      expect(first).toEqual({ ok: true, answer: "সালোকসংশ্লেষণে উদ্ভিদ খাদ্য তৈরি করে (p. 4)।", pages: [4], remaining: 4 });
      const sent = (ai.mock.calls[0] as unknown as [{ system: string }])[0].system;
      expect(sent).toContain("[p. 4]");
      expect(sent).not.toContain("01712345678");

      reply = "garbage";
      expect(await askPdf(id, input)).toEqual({ ok: false, error: "unavailable" });
      reply = '{"answer":"ঠিক আছে","pages":[]}';
      const second = await askPdf(id, input);
      expect(second.ok && second.remaining).toBe(3);

      await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, expiresAt: new Date(Date.now() + 3_600_000), layout: { questions: [], options: {} } });
      expect(await askPdf(id, input)).toEqual({ ok: false, error: "exam" });
      expect(ai).toHaveBeenCalledTimes(3);
    } finally {
      await db.delete(s.usageCounters).where(and(eq(s.usageCounters.userId, id), eq(s.usageCounters.feature, "ai.pdf")));
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});
