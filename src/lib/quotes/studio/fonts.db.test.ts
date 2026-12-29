import { randomUUID } from "node:crypto";

import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/** Needs a database: ITEST=1. */
describe.skipIf(!process.env.ITEST)("fonts added in the admin", () => {
  const id = `x-t${randomUUID().slice(0, 8)}`;
  const f = { id, nameBn: "পরীক্ষা", nameEn: "Test", kind: "hand" as const, fileKey: "quote-fonts/2026/12/a.woff2", maker: "Somebody", licence: "OFL 1.1", proof: "https://example.com", line: 150, scale: 90 };
  const clean = { missing: [], loose: [], alike: [] };
  let db: (typeof import("@/lib/db"))["db"], s: typeof import("@/lib/db/schema"), F: typeof import("./fonts"), P: typeof import("@/lib/feed/priority");
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    F = await import("./fonts");
    P = await import("@/lib/feed/priority");
  }, 60_000);
  afterAll(async () => {
    await db.delete(s.quoteFonts).where(eq(s.quoteFonts.id, id));
    await db.delete(s.feedUses).where(inArray(s.feedUses.itemId, [`l:f:${id}`]));
  });
  const live = async () => (await F.studioFonts()).find((x) => x.id === id);

  it("is on only after a clean test of that very file", { timeout: 60_000 }, async () => {
    await F.saveFont(f);
    expect(await F.switchFont(id, true)).toBe(false);
    expect(await F.keepFontTest(id, "quote-fonts/another.woff2", clean)).toBe(false);
    await F.keepFontTest(id, f.fileKey, { ...clean, loose: ["ক্ত"] });
    expect(await F.switchFont(id, true)).toBe(false);
    await F.keepFontTest(id, f.fileKey, clean);
    expect(await F.switchFont(id, true)).toBe(true);
    expect(await live()).toMatchObject({ line: 1.5, scale: 0.9, url: `/api/media/${f.fileKey}` });
    await F.saveFont({ ...f, nameEn: "Test 2" });
    expect(await live()).toMatchObject({ en: "Test 2" });
    await F.saveFont({ ...f, fileKey: "quote-fonts/2026/12/b.woff2" });
    expect(await live()).toBeUndefined();
    expect(await F.switchFont(id, true)).toBe(false);
  });
  it("looks are counted by people, not by taps", { timeout: 60_000 }, async () => {
    const use = (who: string) => P.recordUses({ guest: `g:${who}${id}` }, [{ item: `l:f:${id}`, kind: "picture" }]);
    for (const w of ["a", "a", "a", "b"]) await use(w);
    expect((await F.lookCounts()).fonts.find((x) => x.id === id)?.n).toBe(2);
    expect(await P.recordUses({ guest: "g:x" }, [{ item: "l:t:nope", kind: "picture" }])).toBe(0);
  });
});
