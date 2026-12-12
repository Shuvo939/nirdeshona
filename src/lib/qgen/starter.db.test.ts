import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("starter bank coverage (local Postgres)", () => {
  it("counts questions per top chapter (topics below included) and pending job questions", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { starterUnits } = await import("./starter");
    const tag = `itest-${Date.now()}`;
    const [root] = await db.select({ id: s.levels.id }).from(s.levels).where(eq(s.levels.slug, "ssc"));
    const [lvl] = await db.insert(s.levels).values({ slug: tag, nameBn: tag, nameEn: tag, parentId: root?.id ?? null }).returning({ id: s.levels.id });
    if (!root) await db.update(s.levels).set({ slug: "ssc" }).where(eq(s.levels.id, lvl.id)); // empty test DB: make it the root
    const [sub, bare] = await db
      .insert(s.subjects)
      .values([
        { levelId: lvl.id, slug: "physics", nameBn: "পদার্থ", nameEn: `${tag} Physics` },
        { levelId: lvl.id, slug: "english-1st", nameBn: "ইংরেজি", nameEn: `${tag} English` },
      ])
      .returning({ id: s.subjects.id });
    const node = async (name: string, kind: "chapter" | "topic", parent: { id: string; path: string } | null, hidden = false) => {
      const [n] = await db.insert(s.chapters).values({ subjectId: sub.id, nameBn: name, kind, parentId: parent?.id ?? null, hidden }).returning({ id: s.chapters.id });
      const path = `${parent?.path ?? "/"}${n.id}/`;
      await db.update(s.chapters).set({ path }).where(eq(s.chapters.id, n.id));
      return { id: n.id, path };
    };
    const ch1 = await node("Motion", "chapter", null);
    const topic = await node("Speed", "topic", ch1);
    const ch2 = await node("Force", "chapter", null);
    await node("Old", "chapter", null, true);
    const q = (chapterId: string | null, status: "active" | "review" | "ai_checked" | "draft", n: number, subjectId = sub.id) =>
      [...Array(n)].map((_, i) => ({ type: "mcq_single" as const, stem: `${tag} ${chapterId} ${status} ${i}`, status, subjectId, chapterId }));
    await db.insert(s.questions).values([...q(ch1.id, "active", 3), ...q(topic.id, "review", 2), ...q(ch2.id, "ai_checked", 1), ...q(ch2.id, "draft", 4), ...q(null, "active", 5, bare.id)]);
    await db.insert(s.qgenJobs).values({ subjectId: sub.id, chapterId: ch2.id, types: ["mcq_single"], count: 20, made: 6, mix: { easy: 30, medium: 50, hard: 20 }, promptVersion: "t", status: "running" });
    try {
      const units = (await starterUnits()).filter((u) => u.subjectId === sub.id || u.subjectId === bare.id);
      const by = (id: string | null) => units.find((u) => u.chapterId === id && (id ? true : u.subjectId === bare.id))!;
      expect(units).toHaveLength(3); // two visible chapters + the subject without chapters
      expect(by(ch1.id)).toMatchObject({ active: 3, waiting: 2, pending: 0, target: 40, gap: 35 });
      expect(by(ch2.id)).toMatchObject({ active: 0, waiting: 1, pending: 14, gap: 25 });
      expect(by(null)).toMatchObject({ active: 5, target: 300, gap: 295, subjectSlug: "english-1st" });
    } finally {
      await db.delete(s.qgenJobs).where(eq(s.qgenJobs.subjectId, sub.id));
      await db.delete(s.questions).where(inArray(s.questions.subjectId, [sub.id, bare.id]));
      await db.delete(s.levels).where(eq(s.levels.id, lvl.id));
    }
  }, 120_000);
});
