import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("question pack import (local Postgres)", () => {
  it("imports a pack once: syllabus nodes, passage parts with MCQs, exam, sources", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray, like } = await import("drizzle-orm");
    const { readPack } = await import("./schema");
    const { importPack, packImported } = await import("./write");
    const { gradeByRules } = await import("@/lib/grading/rules");
    const tag = `itest-pack-${Date.now()}`;
    const [level] = await db.insert(s.levels).values({ slug: tag, nameBn: "টেস্ট", nameEn: "Test" }).returning();
    const [subject] = await db.insert(s.subjects).values({ levelId: level.id, slug: "english", nameBn: "ইংরেজি", nameEn: "English" }).returning();
    const read = readPack({
      slug: tag,
      title: "Pack test",
      language: "en",
      level: tag,
      subject: "english",
      path: ["English 1st Paper", "Reading"],
      publish: true,
      exam: { minutes: 20, passPercent: 40 },
      questions: [
        { type: "passage", q: "Rana lives in a village.", parts: [{ type: "mcq", q: "Where does Rana live?", options: ["town", "village"], answer: 1 }, { type: "fill", q: "Rana lives in a ___.", answer: ["village"] }] },
        { type: "mcq", q: "Choose the article: ___ apple", options: ["a", "an"], answer: 1, path: ["English 2nd Paper", "Articles"] },
      ],
    });
    if ("errors" in read) throw new Error(read.errors.join("; "));
    try {
      const first = await importPack(db, read.pack, read.rows, null);
      expect(first).toMatchObject({ status: "imported", questions: 2, answerable: 3, examSlug: tag, nodes: 4 });
      expect(await packImported(db, tag)).toBe(true);
      expect((await importPack(db, read.pack, read.rows, null)).status).toBe("exists");

      const nodes = await db.select().from(s.chapters).where(eq(s.chapters.subjectId, subject.id));
      expect(nodes.find((n) => n.nameEn === "English 1st Paper")?.kind).toBe("paper");
      expect(nodes.find((n) => n.nameEn === "Reading")?.path).toMatch(/^\/[^/]+\/[^/]+\/$/);

      const [exam] = await db.select().from(s.exams).where(eq(s.exams.slug, tag));
      expect(exam).toMatchObject({ status: "open", durationMinutes: 20, passMarks: 1.2, shuffleQuestions: false });
      const top = await db.select().from(s.examQuestions).where(eq(s.examQuestions.examId, exam.id));
      expect(top).toHaveLength(2);

      const qs = await db.select().from(s.questions).where(eq(s.questions.subjectId, subject.id));
      const part = qs.find((q) => q.stem === "Where does Rana live?")!;
      expect(part.parentId).toBeTruthy();
      expect(part.status).toBe("active");
      const opts = await db.select().from(s.questionOptions).where(eq(s.questionOptions.questionId, part.id));
      const right = opts.find((o) => o.isCorrect)!;
      expect(gradeByRules({ type: part.type, marks: 1, negativeMarks: 0, options: opts, key: null }, { optionIds: [right.id] }).score).toBe(1);
      const sources = await db.select().from(s.questionSources).where(like(s.questionSources.note, `pack:${tag}`));
      expect(sources).toHaveLength(2);

      // Version 2 replaces it: earlier questions retired, earlier exam archived, the slug moves to the new exam.
      const v2 = readPack({ slug: tag, title: "Pack test v2", language: "en", level: tag, subject: "english", version: 2, publish: true, exam: { minutes: 10 }, questions: [{ type: "cloze", q: "He is {an} honest man in {the} village.", mode: "drag", extra: ["a"] }] });
      if ("errors" in v2) throw new Error(v2.errors.join("; "));
      expect(await packImported(db, tag, 2)).toBe(false);
      expect(await importPack(db, v2.pack, v2.rows, null)).toMatchObject({ status: "imported", questions: 1 });
      const after = await db.select().from(s.questions).where(eq(s.questions.subjectId, subject.id));
      expect(after.filter((q) => q.status === "active").map((q) => q.stem)).toEqual(["He is [[1]] honest man in [[2]] village."]);
      expect(after.find((q) => q.status === "active")?.display).toMatchObject({ kind: "cloze", mode: "drag" });
      expect(after.find((q) => q.id === part.id)?.status).toBe("retired");
      const exams = await db.select().from(s.exams).where(like(s.exams.slug, `${tag}%`));
      expect(exams.find((e) => e.slug === tag)?.title).toBe("Pack test v2");
      expect(exams.find((e) => e.slug !== tag)?.status).toBe("archived");
    } finally {
      await db.delete(s.exams).where(like(s.exams.slug, `${tag}%`));
      const ids = (await db.select({ id: s.questions.id }).from(s.questions).where(eq(s.questions.subjectId, subject.id))).map((r) => r.id);
      if (ids.length) {
        await db.delete(s.questions).where(inArray(s.questions.parentId, ids));
        await db.delete(s.questions).where(inArray(s.questions.id, ids));
      }
      await db.delete(s.levels).where(eq(s.levels.id, level.id));
    }
  });
});
