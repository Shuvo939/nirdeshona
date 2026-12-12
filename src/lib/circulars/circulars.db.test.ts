import { inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const sent: { userId: string; title: string; href?: string | null }[] = [];
vi.mock("@/lib/community/notify", () => ({ notify: async (userId: string, n: { title: string; href?: string | null }) => void sent.push({ userId, title: n.title, href: n.href }) }));

describe.runIf(process.env.ITEST)("circulars (local Postgres)", () => {
  it("lists by view, saves, and reminds once before the deadline and the exam", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const lib = await import("./index");
    const tag = `itest-${Date.now()}`;
    const today = "2026-12-12";
    const [u] = await db.select({ id: s.users.id }).from(s.users).limit(1);
    const rows = await db
      .insert(s.circulars)
      .values([
        { slug: `${tag}-open`, titleBn: `${tag} খোলা`, organization: tag, applyFrom: "2026-12-01", applyUntil: "2026-12-14", examDate: "2026-12-13", status: "published", sourceUrl: "https://example.gov.bd" },
        { slug: `${tag}-soon`, titleBn: `${tag} শিগগির`, organization: tag, kind: "admission", applyFrom: "2026-12-20", applyUntil: "2027-01-05", status: "published" },
        { slug: `${tag}-closed`, titleBn: `${tag} শেষ`, organization: tag, applyUntil: "2026-11-30", status: "published" },
        { slug: `${tag}-draft`, titleBn: `${tag} খসড়া`, organization: tag, applyUntil: "2026-12-30", status: "draft" },
      ])
      .returning({ id: s.circulars.id, slug: s.circulars.slug });
    const id = (k: string) => rows.find((r) => r.slug === `${tag}-${k}`)!.id;
    try {
      const slugs = async (view: "open" | "upcoming" | "exams" | "closed", kind: "job" | "admission" | null = null) =>
        (await lib.listCirculars({ view, kind, q: tag, limit: 50, offset: 0, today })).rows.map((r) => r.c.slug.replace(`${tag}-`, ""));
      expect(await slugs("open")).toEqual(["open"]);
      expect(await slugs("upcoming")).toEqual(["soon"]);
      expect(await slugs("upcoming", "job")).toEqual([]);
      expect(await slugs("exams")).toEqual(["open"]);
      expect(await slugs("closed")).toEqual(["closed"]);
      expect(await lib.getCircular(`${tag}-draft`)).toBeNull();
      expect((await lib.getCircular(`${tag}-draft`, true))?.c.status).toBe("draft");

      expect(await lib.toggleFollow(u.id, id("draft"))).toBeNull();
      expect(await lib.toggleFollow(u.id, id("open"))).toBe(true);
      expect(await lib.toggleFollow(u.id, id("closed"))).toBe(true);
      expect((await lib.mySaved(u.id, today)).map((r) => r.c.id)).toContain(id("open"));
      expect((await lib.mySaved(u.id, today)).map((r) => r.c.id)).not.toContain(id("closed"));

      // 09:07 Dhaka on 12 Dec: deadline in 2 days → reminder; exam tomorrow → reminder.
      const at = new Date("2026-12-12T03:07:00Z");
      const first = await lib.runCircularReminders(at);
      expect(sent.filter((x) => x.href === `/circulars/${tag}-open`)).toHaveLength(2);
      expect(first).not.toBe("skipped");
      await lib.runCircularReminders(at);
      expect(sent.filter((x) => x.href === `/circulars/${tag}-open`)).toHaveLength(2); // once each
      expect(await lib.runCircularReminders(new Date("2026-12-12T15:07:00Z"))).toBe("skipped");
      expect(await lib.toggleFollow(u.id, id("open"))).toBe(false);
    } finally {
      await db.delete(s.circulars).where(inArray(s.circulars.id, rows.map((r) => r.id)));
    }
  }, 120_000);
});
