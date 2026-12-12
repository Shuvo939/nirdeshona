import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("exam patterns (local Postgres)", () => {
  it("makes fixed and random exams from a pattern, with sections and shortfalls", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const pat = await import("./index");
    const tag = `itest-${Date.now()}`;
    const [u] = await db.select({ id: s.users.id }).from(s.users).limit(1);
    const uid = u.id;
    const [lvl] = await db.insert(s.levels).values({ slug: tag, nameBn: tag, nameEn: tag }).returning({ id: s.levels.id });
    const [subA, subB] = await db
      .insert(s.subjects)
      .values([
        { levelId: lvl.id, slug: "a", nameBn: "ক", nameEn: "A" },
        { levelId: lvl.id, slug: "b", nameBn: "খ", nameEn: "B" },
      ])
      .returning({ id: s.subjects.id });
    const [ch] = await db.insert(s.chapters).values({ subjectId: subA.id, nameBn: "অধ্যায় ১", path: "" }).returning({ id: s.chapters.id });
    await db.update(s.chapters).set({ path: `/${ch.id}/` }).where(eq(s.chapters.id, ch.id));
    const mk = (subjectId: string, n: number, chapterId: string | null = null) =>
      [...Array(n)].map((_, i) => ({ type: "mcq_single" as const, stem: `${tag} ${subjectId.slice(0, 4)} ${i}`, status: "active" as const, subjectId, chapterId, difficulty: (["easy", "medium", "hard"] as const)[i % 3] }));
    await db.insert(s.questions).values([...mk(subA.id, 12, ch.id), ...mk(subB.id, 4)]);
    const [p] = await db
      .insert(s.examPatterns)
      .values({
        name: tag,
        levelId: lvl.id,
        durationMinutes: 20,
        negativePerWrong: 0.25,
        preset: "bcs",
        sections: [
          { title: "A", subjectId: subA.id, chapterId: ch.id, count: 4, marks: 1, mix: { easy: 50, medium: 50, hard: 0 } },
          { title: "B", subjectId: subB.id, chapterId: null, count: 5, marks: 2, mix: null },
        ],
      })
      .returning({ id: s.examPatterns.id });
    const examIds: string[] = [];
    try {
      const fixed = await pat.generateFromPattern(p.id, { title: `${tag} fixed`, kind: "fixed", poolFactor: 3, mode: "practice" }, uid);
      if ("error" in fixed) throw new Error(fixed.error);
      examIds.push(fixed.examId);
      expect(fixed.shortfalls).toEqual([{ section: "B", wanted: 5, found: 4 }]);
      const fq = await db.select().from(s.examQuestions).where(eq(s.examQuestions.examId, fixed.examId));
      expect(fq.filter((q) => q.section === 0)).toHaveLength(4);
      expect(fq.filter((q) => q.section === 1).every((q) => q.marksOverride === 2)).toBe(true);
      const [fe] = await db.select().from(s.exams).where(eq(s.exams.id, fixed.examId));
      expect(fe).toMatchObject({ status: "draft", preset: "bcs", negativePerWrong: 0.25, patternId: p.id, drawPlan: null, lockAnswers: true });

      const rnd = await pat.generateFromPattern(p.id, { title: `${tag} random`, kind: "random", poolFactor: 3, mode: "practice" }, uid);
      if ("error" in rnd) throw new Error(rnd.error);
      examIds.push(rnd.examId);
      const [re] = await db.select().from(s.exams).where(eq(s.exams.id, rnd.examId));
      // Section A has 12 for a pool of 12; section B only 4 of its 5.
      expect(re.drawPlan).toEqual([4, 4]);
      expect(re.drawCount).toBe(8);
      const rq = await db.select().from(s.examQuestions).where(eq(s.examQuestions.examId, rnd.examId));
      expect(rq.filter((q) => q.section === 0)).toHaveLength(12);

      expect(await pat.sectionSupply([{ title: "A", subjectId: subA.id, chapterId: ch.id, count: 1, marks: 1, mix: null }])).toEqual([12]);

      const chapter = await pat.generateChapterTests({ subjectId: subA.id, count: 10, durationMinutes: 15, locale: "bn" }, uid);
      expect(chapter.made).toBe(1);
      const again = await pat.generateChapterTests({ subjectId: subA.id, count: 10, durationMinutes: 15, locale: "bn" }, uid);
      expect(again).toMatchObject({ made: 0, existed: 1 });
      const made = await db.select({ id: s.exams.id }).from(s.exams).where(eq(s.exams.chapterId, ch.id));
      examIds.push(...made.map((m) => m.id));
    } finally {
      if (examIds.length) await db.delete(s.exams).where(inArray(s.exams.id, examIds));
      await db.delete(s.examPatterns).where(eq(s.examPatterns.id, p.id));
      await db.delete(s.questions).where(inArray(s.questions.subjectId, [subA.id, subB.id]));
      await db.delete(s.levels).where(eq(s.levels.id, lvl.id));
    }
  }, 120_000);
});
