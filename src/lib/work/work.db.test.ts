import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/email", () => ({ queueEmail: async () => undefined }));

describe.runIf(process.env.ITEST)("work with us (local Postgres)", () => {
  it("lists open roles, takes applications, refuses closed roles and limits senders", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const lib = await import("./index");
    const { ApplyInput } = await import("./rules");
    const { dhakaToday, addDays } = await import("@/lib/circulars/rules");
    const tag = `itest-${Date.now()}`;
    const today = dhakaToday();
    const roles = await db
      .insert(s.openings)
      .values([
        { slug: `${tag}-open`, titleBn: `${tag} খোলা`, area: "questions", status: "open", summaryBn: "x" },
        { slug: `${tag}-past`, titleBn: `${tag} শেষ`, status: "open", applyUntil: addDays(today, -1), summaryBn: "x" },
        { slug: `${tag}-draft`, titleBn: `${tag} খসড়া`, status: "draft", summaryBn: "x" },
      ])
      .returning({ id: s.openings.id, slug: s.openings.slug });
    const id = (k: string) => roles.find((r) => r.slug === `${tag}-${k}`)!.id;
    const email = `${tag}@example.test`;
    const input = (extra: object) => ApplyInput.parse({ name: "Test", email, message: "আমি প্রশ্ন বানাতে চাই, দশ বছরের অভিজ্ঞতা আছে।", consent: "on", ...extra });
    try {
      const open = (await lib.listOpenOpenings(today)).map((r) => r.slug).filter((x) => x.startsWith(tag));
      expect(open).toEqual([`${tag}-open`]);
      expect(await lib.getOpening(`${tag}-draft`, false)).toBeNull();
      expect(await lib.getOpening(`${tag}-past`, false)).not.toBeNull(); // a shared link still explains a closed role

      const meta = { userId: null, ipHash: `ip-${tag}` };
      expect(await lib.submitApplication(input({ openingId: id("open"), area: "tech" }), meta)).toBe("ok");
      expect(await lib.submitApplication(input({ openingId: id("open") }), meta)).toBe("duplicate");
      expect(await lib.submitApplication(input({ openingId: id("past") }), meta)).toBe("closed");
      expect(await lib.submitApplication(input({ openingId: id("draft") }), meta)).toBe("closed");
      expect(await lib.submitApplication(input({}), meta)).toBe("ok"); // general application
      const [saved] = await db.select().from(s.jobApplications).where(eq(s.jobApplications.openingId, id("open")));
      expect(saved.area).toBe("questions"); // the role's area, not the form's
      expect(await lib.submitApplication(input({ email: `b-${email}` }), meta)).toBe("ok"); // same connection, 3rd today
      expect(await lib.submitApplication(input({ email: `c-${email}` }), meta)).toBe("rate_limited");
      const { total } = await lib.listApplications({ status: "new", openingId: id("open"), limit: 10, offset: 0 });
      expect(total).toBe(1);
    } finally {
      await db.delete(s.jobApplications).where(eq(s.jobApplications.ipHash, `ip-${tag}`));
      await db.delete(s.openings).where(inArray(s.openings.id, roles.map((r) => r.id)));
    }
  }, 60_000);
});
