import { inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("AI tutor retrieval (local Postgres)", () => {
  it("finds published articles by stemmed words and builds their links", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { findPassages } = await import("./index");
    const { inLiveExam } = await import("@/lib/exam/in-live");
    const tag = `itest${Date.now()}`;
    const [section] = await db.select({ id: s.sections.id, slug: s.sections.slug }).from(s.sections).limit(1);
    const rows = await db
      .insert(s.articles)
      .values([
        { sectionId: section.id, locale: "bn", slug: `${tag}-a`, title: `ঝিঙেফুলতত্ত্ব ${tag}`, body: "ভূমিকা।\n\nঝিঙেফুলতত্ত্বের মূল কথা হলো আলো থেকে খাদ্য তৈরি।\n\nশেষ কথা।", status: "published" },
        { sectionId: section.id, locale: "bn", slug: `${tag}-b`, title: `খসড়া ${tag}`, body: "ঝিঙেফুলতত্ত্ব খসড়া", status: "draft" },
      ])
      .returning({ id: s.articles.id });
    try {
      const found = await findPassages("ঝিঙেফুলতত্ত্বের মূল কথা কী?", "bn");
      const mine = found.filter((p) => p.path.includes(tag));
      expect(mine).toHaveLength(1);
      expect(mine[0].path).toBe(`/bn/${section.slug}/general/${tag}-a`);
      expect(mine[0].text).toContain("আলো থেকে খাদ্য");
      expect(await findPassages("কী?", "bn")).toEqual([]);
      const [user] = await db.select({ id: s.users.id }).from(s.users).limit(1);
      expect(typeof (await inLiveExam(user.id))).toBe("boolean");
    } finally {
      await db.delete(s.articles).where(inArray(s.articles.id, rows.map((r) => r.id)));
    }
  });
});

describe.runIf(process.env.ITEST)("AI tutor quota (local Postgres, AI mocked)", () => {
  it("answers, counts uses and stops at the daily quota", { timeout: 60_000 }, async () => {
    vi.resetModules();
    vi.doMock("@/lib/ai", async (orig) => {
      const real = await orig<typeof import("@/lib/ai")>();
      return {
        ...real,
        configuredProviders: () => ["mock"],
        completeJson: vi.fn(async () => ({ provider: "mock", model: "m", text: '{"answer":"আলো থেকে খাদ্য তৈরি হয়।","sources":[1, 7]}', latencyMs: 1, attempts: [] })),
      };
    });
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const { askTutor } = await import("./index");
    const { FEATURES } = await import("@/lib/plans");
    const id = `itest-tutor-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Tutor test", email: `${id}@example.invalid`, emailVerified: true });
    try {
      const free = FEATURES["ai.tutor"].free!;
      const first = await askTutor({ userId: id, question: "সালোকসংশ্লেষণ কী?", history: [], lang: "bn" });
      expect(first.ok).toBe(true);
      if (first.ok) {
        expect(first.answer).toContain("খাদ্য");
        expect(first.remaining).toBe(free - 1);
        expect(first.sources.length).toBeLessThanOrEqual(1); // source 7 doesn't exist
      }
      for (let i = 1; i < free; i++) expect((await askTutor({ userId: id, question: "আবার বলো সালোকসংশ্লেষণ", history: [], lang: "bn" })).ok).toBe(true);
      const over = await askTutor({ userId: id, question: "আরেকটা প্রশ্ন সালোকসংশ্লেষণ", history: [], lang: "bn" });
      expect(over).toEqual({ ok: false, error: "quota", remaining: 0 });
    } finally {
      await db.delete(s.usageCounters).where(and(eq(s.usageCounters.userId, id), eq(s.usageCounters.feature, "ai.tutor")));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});
