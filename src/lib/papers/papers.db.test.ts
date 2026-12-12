import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

const tag = `itest-${Date.now()}`;
const att = (provider: string, model: string) => ({ provider, model, ok: true, status: null, error: null, latencyMs: 1, inputTokens: 2000, outputTokens: 800, restUntil: null });
vi.mock("@/lib/storage/r2", () => ({ getObject: async () => ({ body: new Blob(["%PDF-1.4 fake"]).stream() }) }));
vi.mock("@/lib/ai", () => ({
  AiBudgetError: class extends Error {},
  FILE_MAX_BYTES: 14 * 1024 * 1024,
  fileReaderConfigured: () => true,
  configuredProviders: () => ["gemini", "deepseek"],
  completeJsonWithFile: async () => ({
    provider: "gemini",
    model: "gemini-flash-lite-latest",
    latencyMs: 1,
    attempts: [att("gemini", "gemini-flash-lite-latest")],
    text: JSON.stringify({
      questions: [
        { number: "1", page: 1, kind: "mcq", stem: `${tag} বাংলাদেশের রাজধানী কোনটি?`, options: ["ক. ঢাকা", "খ. খুলনা", "গ. রাজশাহী", "ঘ. সিলেট"], correct: 0, keyOnPaper: true },
        { number: "2", page: 1, kind: "mcq", stem: `${tag} পদ্মা সেতুর দৈর্ঘ্য কত কিলোমিটার?`, options: ["৬.১৫", "৫.১৫", "৭.১৫", "৪.১৫"], correct: -1, keyOnPaper: false, unclear: true },
        { number: "3", page: 2, kind: "mcq", stem: `${tag} একটি ভাঙা প্রশ্ন`, options: ["একটি"], correct: -1 },
        { number: "4", page: 2, kind: "other", stem: "সৃজনশীল প্রশ্ন" },
      ],
    }),
  }),
  // The solver agrees with the printed key on 1 and supplies the key for 2.
  completeJson: async () => ({ provider: "deepseek", model: "deepseek-chat", latencyMs: 1, attempts: [att("deepseek", "deepseek-chat")], text: JSON.stringify({ answers: [{ n: 1, answer: 0, confidence: 0.95, issues: [] }, { n: 2, answer: 0, confidence: 0.9, issues: [] }] }) }),
}));

describe.runIf(process.env.ITEST)("past-paper importer (local Postgres, fake AI and storage)", () => {
  it("imports MCQs as review questions with an unverified past-paper source, then verifies on check", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const papers = await import("./index");
    const [sub] = await db.select({ id: s.subjects.id, levelId: s.subjects.levelId }).from(s.subjects).limit(1);
    const [imp] = await db
      .insert(s.paperImports)
      .values({ fileKey: "past-papers/2026/12/x.pdf", mime: "application/pdf", subjectId: sub.id, levelId: sub.levelId, exam: "SSC", authority: "dhaka", year: 2023, promptVersion: "paper-v1" })
      .returning({ id: s.paperImports.id });
    try {
      expect(await papers.processPaperImport(imp.id)).toBe("done");
      const [row] = await db.select().from(s.paperImports).where(eq(s.paperImports.id, imp.id));
      expect(row).toMatchObject({ status: "done", found: 3, made: 2, keyOnPaper: 1, dropped: 1, skipped: 1, calls: 2 });

      const qs = await db
        .select({ id: s.questions.id, stem: s.questions.stem, status: s.questions.status, sort: s.questions.sort, page: s.questionSources.page, kind: s.questionSources.kind, verifiedAt: s.questionSources.verifiedAt, verdict: s.questionAiMeta.verdict, notes: s.questionAiMeta.notes })
        .from(s.questionSources)
        .innerJoin(s.questions, eq(s.questions.id, s.questionSources.questionId))
        .innerJoin(s.questionAiMeta, eq(s.questionAiMeta.questionId, s.questions.id))
        .where(eq(s.questionSources.importId, imp.id));
      const capital = qs.find((q) => q.stem.includes("রাজধানী"))!;
      const bridge = qs.find((q) => q.stem.includes("পদ্মা"))!;
      expect(capital).toMatchObject({ status: "review", kind: "past_paper", page: 1, verifiedAt: null, verdict: "agree" });
      expect(bridge.verdict).toBe("unsure");
      expect(bridge.notes).toContain("prints no answer");
      expect(bridge.notes).toContain("hard to read");
      const opts = await db.select().from(s.questionOptions).where(eq(s.questionOptions.questionId, capital.id));
      expect(opts.map((o) => o.text)).toEqual(["ঢাকা", "খুলনা", "রাজশাহী", "সিলেট"]);

      // The check page lists them in printed order.
      const { reviewQueue } = await import("@/lib/exam/review-queue");
      const page = await reviewQueue({ importId: imp.id, page: 1 });
      expect(page.rows.map((r) => r.id)).toEqual([capital.id, bridge.id]);
      expect(page.rows[0].paperPage).toBe(1);

      // Running it again finds the same questions as exact copies.
      await db.update(s.paperImports).set({ status: "queued" }).where(eq(s.paperImports.id, imp.id));
      await papers.processPaperImport(imp.id);
      const [again] = await db.select().from(s.paperImports).where(eq(s.paperImports.id, imp.id));
      expect(again).toMatchObject({ made: 0, duplicates: 2 });
    } finally {
      const made = await db.select({ id: s.questionSources.questionId }).from(s.questionSources).where(eq(s.questionSources.importId, imp.id));
      if (made.length) await db.delete(s.questions).where(inArray(s.questions.id, made.map((m) => m.id)));
      await db.delete(s.paperImports).where(eq(s.paperImports.id, imp.id));
    }
  }, 120_000);
});
