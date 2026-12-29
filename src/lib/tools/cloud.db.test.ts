import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

import { newDoc } from "./cv/model";

describe.runIf(process.env.ITEST)("documents kept in the account (local Postgres)", () => {
  it("the later copy stays, photos never go up, a removed one does not come back by itself", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { cloudDocs, dropCloudDoc, putCloudDoc } = await import("./cloud");
    const [a, b] = ["a", "b"].map((x) => `itest-docs-${x}-${Date.now()}`);
    await db.insert(s.users).values([a, b].map((id) => ({ id, name: "Docs test", email: `${id}@example.invalid`, emailVerified: true })));
    const doc = (id: string, at: number, name: string) => ({ ...newDoc("cv", "bn"), id, at, person: { ...newDoc("cv", "bn").person, name, photo: "data:image/jpeg;base64,abcd" } });
    try {
      const t = Date.now() - 60_000;
      expect(await putCloudDoc(a, doc("aaaa", t, "one"))).toBe("ok");
      expect(await putCloudDoc(a, doc("aaaa", t - 5000, "older"))).toBe("ok");
      const [one] = await cloudDocs(a);
      expect(one).toMatchObject({ id: "aaaa", at: t, doc: { person: { name: "one", photo: "" } } });
      expect(await cloudDocs(b)).toEqual([]);
      await dropCloudDoc(b, "aaaa");
      expect((await cloudDocs(a))[0].doc).not.toBeNull();

      await dropCloudDoc(a, "aaaa");
      expect((await db.select({ data: s.toolDocs.data }).from(s.toolDocs).where(inArray(s.toolDocs.userId, [a])))[0].data).toBeNull();
      await putCloudDoc(a, doc("aaaa", Date.now(), "again"));
      expect((await cloudDocs(a))[0].doc).toBeNull();
      await putCloudDoc(a, doc("aaaa", t, "again"), true);
      expect((await cloudDocs(a))[0].doc?.person.name).toBe("again");

      expect(await putCloudDoc(a, { kind: "poem" })).toBe("invalid");
      for (let i = 0; i < 19; i++) expect(await putCloudDoc(a, doc(`many${i}`, t, "x"))).toBe("ok");
      expect(await putCloudDoc(a, doc("onemore", t, "x"))).toBe("full");
      expect(await putCloudDoc(a, doc("many1", t + 1, "y"))).toBe("ok");
    } finally {
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});
