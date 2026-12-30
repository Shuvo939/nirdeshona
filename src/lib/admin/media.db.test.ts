import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const gone: string[] = [];
vi.mock("@/lib/storage/r2", async (orig) => ({ ...(await orig<typeof import("@/lib/storage/r2")>()), deleteObject: async (_: string, key: string) => void gone.push(key) }));

const run = process.env.DATABASE_URL && process.env.ITEST === "1" ? describe : describe.skip;

run("which files are in use", () => {
  const tag = randomUUID().slice(0, 8);
  const user = `media-${tag}`;
  const key = (n: string) => `${n}/2026/01/${tag}.jpg`;
  const shot = (n: string) => `quotes/2026/01/${tag}-${n}.jpg`;
  let D: typeof import("@/lib/db"), S: typeof import("@/lib/db/schema"), M: typeof import("./media"), O: typeof import("drizzle-orm");
  beforeAll(async () => {
    [D, S, M, O] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema"), import("./media"), import("drizzle-orm")]);
    await D.db.insert(S.users).values({ id: user, name: "Media", email: `${user}@example.test`, emailVerified: true });
    await D.db.insert(S.profiles).values({ userId: user, coverKey: key("covers") }).onConflictDoUpdate({ target: S.profiles.userId, set: { coverKey: key("covers") } });
    await D.db.insert(S.quotes).values({ locale: "bn", text: `ছবি ${tag}`, author: "পরীক্ষা", status: "draft", shareImage: shot("used") });
    const old = new Date("2026-01-01");
    const share = { bucket: "public" as const, mime: "image/jpeg", size: 1, width: 1200, height: 630 };
    await D.db.insert(S.media).values([
      { bucket: "public", key: key("covers"), mime: "image/jpeg", size: 1 },
      { ...share, key: shot("used"), createdAt: old },
      { ...share, key: shot("left"), createdAt: old },
      { ...share, key: shot("new") },
      { ...share, key: shot("person"), width: 800, createdAt: old },
    ]);
  });
  afterAll(async () => {
    await D.db.delete(S.media).where(O.like(S.media.key, `%${tag}%`));
    await D.db.delete(S.quotes).where(O.eq(S.quotes.text, `ছবি ${tag}`));
    await D.db.delete(S.users).where(O.eq(S.users.id, user));
  });

  it("a profile's cover and a quote's share picture are in use, and say where", async () => {
    const rows = (await M.listMedia({ q: tag, type: "all", sort: "newest", page: 1 })).rows;
    const of = (k: string) => rows.find((r) => r.key === k)?.usedIn;
    expect(of(key("covers"))).toEqual(["profile picture or cover"]);
    expect(of(shot("used"))).toEqual(["quote's share picture"]);
    expect(of(shot("left"))).toEqual([]);
    expect((await M.mediaWhere(key("covers")))[0]).toMatchObject({ title: "Media", href: `/admin/users/${user}` });
  });

  it("removes only old machine-drawn pictures no quote has", async () => {
    await M.sweepQuotePictures(1000);
    expect(gone.filter((k) => k.includes(tag))).toEqual([shot("left")]);
  });

  it("a swapped file is followed everywhere", async () => {
    await M.moveRefs(D.db, key("covers"), key("swapped"));
    const [p] = await D.db.select({ c: S.profiles.coverKey }).from(S.profiles).where(O.eq(S.profiles.userId, user));
    expect(p.c).toBe(key("swapped"));
  });
});
