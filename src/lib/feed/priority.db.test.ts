import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { UseKind } from "./priority-rules";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {}, unstable_cache: (f: unknown) => f }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: {}, ctx: { waitUntil: () => {} } }) }));

/** Needs a scratch database: ITEST=1 (see .github/workflows/ci.yml). */
describe.runIf(process.env.ITEST)("priorities from use", () => {
  const run = randomUUID().slice(0, 8);
  const ids: string[] = [];
  let db: typeof import("@/lib/db").db;
  let s: typeof import("@/lib/db/schema");
  let P: typeof import("./priority");
  const row = async (i: number) => (await db.select().from(s.feedPriority).where(eq(s.feedPriority.itemId, `s:${ids[i]}`)))[0];
  const uses = (i: number) => db.select().from(s.feedUses).where(eq(s.feedUses.itemId, `s:${ids[i]}`));
  const use = (who: string, i: number, ...kinds: UseKind[]) => P.recordUses({ guest: `g:${who}${run}` }, kinds.map((kind) => ({ item: `s:${ids[i]}`, kind })));
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    P = await import("./priority");
    const { quoteStarts } = await import("@/lib/quotes/starts");
    for (let i = 0; i < 5; i++) ids.push((await db.insert(s.quotes).values({ text: `একই রকম একটা বাণী ${run} ${i}`, author: `প্রায়োরিটি ${run} ${i}`, tags: ["love"], status: "published" }).returning({ id: s.quotes.id }))[0].id);
    expect(await quoteStarts(db, ids)).toBe(5);
    expect(await quoteStarts(db, ids)).toBe(0);
  }, 60_000);
  afterAll(async () => {
    await db.delete(s.feedUses).where(inArray(s.feedUses.itemId, ids.map((id) => `s:${id}`)));
    await db.delete(s.feedPriority).where(inArray(s.feedPriority.itemId, ids.map((id) => `s:${id}`)));
    await db.delete(s.quotes).where(like(s.quotes.author, `প্রায়োরিটি ${run}%`));
  });

  it("the shared one rises, the passed one falls, and one person's many taps are one voice", { timeout: 120_000 }, async () => {
    for (let n = 0; n < 24; n++) {
      await use(`a${n}`, 0, "shown", ...(n < 10 ? (["share"] as const) : []));
      for (let k = 0; k < 3; k++) await use(`a${n}`, 1, "shown");
    }
    for (let k = 0; k < 15; k++) await use("one", 2, "shown", "share", "copy", "picture");
    await P.refreshPriorities("quote");
    const [up, down, one, still] = [await row(0), await row(1), await row(2), await row(3)];
    expect(up.score).toBeGreaterThan(up.start + 5);
    expect(down.score).toBeLessThan(down.start - 5);
    expect(up.used).toMatchObject({ share: 10 });
    expect(Math.abs(one.score - one.start)).toBeLessThan(13);
    expect(one.people).toBeLessThan(1.1);
    expect(still.score).toBe(still.start);
    // Rows of one person on two quotes share nothing that ties them together.
    const [w1, w2] = [await uses(0), await uses(1)].map((l) => l.map((r) => r.who));
    expect(w1.some((w) => w2.includes(w))).toBe(false);
  });

  it("staff can change the start and pin, and the rules keep to it", { timeout: 60_000 }, async () => {
    const { quoteStarts } = await import("@/lib/quotes/starts");
    expect(await P.setPriority("quote", ids[4], { start: 9 })).toBe(true);
    expect(await P.setPriority("quote", ids[4], { pin: "top" })).toBe(true);
    await quoteStarts(db, ids);
    expect(await row(4)).toMatchObject({ start: 9, score: 9, pin: "top", byStaff: true });
    const { browseQuotes } = await import("@/lib/quotes/queries");
    const list = await browseQuotes({ locale: "bn", sort: "popular", q: run, limit: 10 });
    expect(list[0].id).toBe(ids[4]);
    expect(list.findIndex((q) => q.id === ids[0])).toBeLessThan(list.findIndex((q) => q.id === ids[1]));
    // The mix pages on without repeating anything.
    const page = (offset: number) => browseQuotes({ locale: "bn", sort: "mix", seed: "x1", q: run, limit: 3, offset });
    const all = [...(await page(0)).slice(0, 2), ...(await page(2)).slice(0, 2), ...(await page(4)).slice(0, 2)].map((q) => q.id);
    expect(new Set(all)).toEqual(new Set(ids));
  });

  it("counts nothing for things without a priority", async () => {
    expect(await P.recordUses({ guest: "g:x" }, [{ item: `s:${randomUUID()}`, kind: "share" }])).toBe(0);
  });
});
