import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("question bank housekeeping (local Postgres)", () => {
  it("finds exact and near duplicates and keeps edit history", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const bank = await import("./bank");
    const tag = `itest-${Date.now()}`;
    const stem = `${tag} বাংলাদেশের রাজধানীর নাম কী এবং এটি কোন নদীর তীরে অবস্থিত?`;
    const rows = await db
      .insert(s.questions)
      .values([
        { type: "mcq_single", stem, status: "active" },
        { type: "mcq_single", stem: `${stem} `, status: "active" },
        { type: "mcq_single", stem: `${tag} বাংলাদেশের রাজধানীর নাম কী এবং এটি কোন নদীর পাড়ে অবস্থিত?`, status: "draft" },
      ])
      .returning({ id: s.questions.id });
    const ids = rows.map((r) => r.id);
    try {
      await db.insert(s.questionOptions).values(ids.flatMap((id) => ["ঢাকা", "খুলনা"].map((text, i) => ({ questionId: id, text, isCorrect: i === 0, sort: i }))));
      expect(await bank.fillMissingHashes()).toBeGreaterThanOrEqual(3);

      const d = await bank.findDuplicates({ stem, options: ["খুলনা", "ঢাকা"] });
      expect(d.exact.map((e) => e.id).sort()).toEqual(ids.slice(0, 2).sort());
      expect(d.near.map((e) => e.id)).toContain(ids[2]);
      // Itself is not a duplicate of itself.
      const self = await bank.findDuplicates({ id: ids[0], stem, options: ["ঢাকা", "খুলনা"] });
      expect(self.exact.map((e) => e.id)).toEqual([ids[1]]);

      const [user] = await db.select({ id: s.users.id, name: s.users.name }).from(s.users).limit(1);
      await db.transaction((tx) => bank.saveRevision(tx, ids[0], user!.id, "first fix"));
      const [h] = await bank.revisionsOf(ids[0]);
      expect(h.version).toBe(1);
      expect(h.reason).toBe("first fix");
      expect(h.by).toBe(user!.name);
      expect(h.snapshot.options.map((o) => o.text)).toEqual(["ঢাকা", "খুলনা"]);
    } finally {
      await db.delete(s.questions).where(inArray(s.questions.id, ids));
      const left = await db.select({ id: s.questionRevisions.id }).from(s.questionRevisions).where(eq(s.questionRevisions.questionId, ids[0]));
      expect(left).toHaveLength(0);
    }
  }, 60_000);
});
