import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

const q = (stem: string) => ({ type: "mcq_single", stem, options: ["মাইটোকন্ড্রিয়া", "রাইবোজোম", "নিউক্লিয়াস", "গলজি বস্তু"], correct: 0, explanation: "মাইটোকন্ড্রিয়া শক্তি তৈরি করে।" });

describe.runIf(process.env.ITEST)("quiz maker (local Postgres, AI mocked)", () => {
  it("makes a quiz, strips personal details, counts only usable replies and blocks during a live exam", { timeout: 60_000 }, async () => {
    let reply = JSON.stringify({ questions: [q("কোষের শক্তিঘর কোনটি?"), q("কোন অঙ্গাণু ATP তৈরি করে?"), q("শ্বসনের শেষ ধাপ কোথায় হয়?")] });
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: reply, latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), configuredProviders: () => ["mock"], completeJson: ai }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const { makeQuiz } = await import("./index");
    const id = `itest-qm-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Quiz maker test", email: `${id}@example.invalid`, emailVerified: true });
    const text = "কোষ জীবনের গঠনগত ও কার্যগত একক। মাইটোকন্ড্রিয়া কোষের শক্তিঘর, এখানে শ্বসনের মাধ্যমে ATP তৈরি হয়। রাইবোজোম প্রোটিন তৈরি করে, নিউক্লিয়াস কোষের নিয়ন্ত্রণকেন্দ্র, গলজি বস্তু প্রোটিন প্যাকেট করে পাঠায়। আমার ফোন 01712345678, যোগাযোগ করুন। লাইসোজোম কোষের আবর্জনা পরিষ্কার করে, প্লাস্টিড উদ্ভিদকোষে খাদ্য তৈরি করে।";
    const [exam] = await db.insert(s.exams).values({ slug: id, title: "QM test" }).returning({ id: s.exams.id });
    try {
      expect(await makeQuiz(id, { text: "খুব ছোট লেখা", count: 5, lang: "bn" })).toEqual({ ok: false, error: "too_short" });

      const first = await makeQuiz(id, { text, count: 5, lang: "bn" });
      expect(first.ok && first.questions.length).toBe(3);
      expect(first.ok && first.remaining).toBe(9);
      const sent = (ai.mock.calls[0] as unknown as [{ user: string }])[0].user;
      expect(sent).toContain("মাইটোকন্ড্রিয়া");
      expect(sent).not.toContain("01712345678");

      reply = JSON.stringify({ questions: [q("কোষের শক্তিঘর কোনটি?")] });
      expect(await makeQuiz(id, { text, count: 5, lang: "bn" })).toEqual({ ok: false, error: "empty" });
      reply = JSON.stringify({ questions: [q("কোষের শক্তিঘর কোনটি?"), q("কোন অঙ্গাণু ATP তৈরি করে?"), q("শ্বসনের শেষ ধাপ কোথায় হয়?")] });
      const second = await makeQuiz(id, { text, count: 5, lang: "bn" });
      expect(second.ok && second.remaining).toBe(8);

      await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, expiresAt: new Date(Date.now() + 3_600_000), layout: { questions: [], options: {} } });
      expect(await makeQuiz(id, { text, count: 5, lang: "bn" })).toEqual({ ok: false, error: "exam" });
      expect(ai).toHaveBeenCalledTimes(3);
    } finally {
      await db.delete(s.usageCounters).where(and(eq(s.usageCounters.userId, id), eq(s.usageCounters.feature, "ai.quizmaker")));
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});
