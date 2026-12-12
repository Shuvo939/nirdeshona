import { inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("notices and special days (local Postgres)", () => {
  it("lists published notices, hides drafts from readers, and builds the top strip", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const lib = await import("./index");
    const { dhakaToday, addDays } = await import("@/lib/circulars/rules");
    const tag = `itest-${Date.now()}`;
    const today = dhakaToday();
    const [y, m, d] = today.split("-").map(Number);
    const old = new Date(Date.now() - 86_400_000);
    const rows = await db
      .insert(s.notices)
      .values([
        { slug: `${tag}-pinned`, titleBn: `${tag} পিন`, status: "published", pinned: true, publishedAt: old },
        { slug: `${tag}-strip`, titleBn: `${tag} স্ট্রিপ`, status: "published", banner: true, bannerUntil: today, publishedAt: new Date() },
        { slug: `${tag}-ended`, titleBn: `${tag} শেষ`, status: "published", banner: true, bannerUntil: addDays(today, -1), publishedAt: new Date(Date.now() + 1000) },
        { slug: `${tag}-draft`, titleBn: `${tag} খসড়া`, status: "draft", banner: true },
      ])
      .returning({ id: s.notices.id });
    const days = await db
      .insert(s.specialDays)
      .values([
        { month: m, day: d, year: y, titleBn: `${tag} এ বছর` },
        { month: m, day: d, year: y, titleBn: `${tag} লুকানো`, hidden: true },
      ])
      .returning({ id: s.specialDays.id });
    try {
      const { rows: list } = await lib.listNotices({ limit: 200, offset: 0 });
      const mine = list.filter((n) => n.slug.startsWith(tag)).map((n) => n.slug.replace(`${tag}-`, ""));
      expect(mine[0]).toBe("pinned");
      expect(mine).not.toContain("draft");
      expect(await lib.getNotice(`${tag}-draft`, false)).toBeNull();
      expect((await lib.getNotice(`${tag}-draft`, true))?.status).toBe("draft");

      lib.forgetStrip();
      const strip = await lib.siteStrip();
      expect(strip.today).toBe(today);
      expect(strip.banner?.slug).toBe(`${tag}-strip`); // the ended one is newer but past its last day
      expect(strip.days.find((x) => x.date === today)?.titleBn).toBe(`${tag} এ বছর`);
      expect(strip.days.every((x) => x.date >= addDays(today, -1) && x.date <= addDays(today, 3))).toBe(true);
    } finally {
      await db.delete(s.notices).where(inArray(s.notices.id, rows.map((r) => r.id)));
      await db.delete(s.specialDays).where(inArray(s.specialDays.id, days.map((r) => r.id)));
      lib.forgetStrip();
    }
  });
});
