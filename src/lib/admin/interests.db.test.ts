import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", async (orig) => ({ ...(await orig<typeof import("next/cache")>()), unstable_cache: (fn: unknown) => fn }));

describe.runIf(process.env.ITEST === "1")("what members read about, for staff", () => {
  const ids = [1, 2, 3].map((n) => `rising-${n}-${process.pid}`);
  const topic = `#rising-test-${process.pid}`;
  const rare = `#rare-test-${process.pid}`;

  beforeAll(async () => {
    const { db } = await import("@/lib/db");
    const { users, feedInterests, auditLog } = await import("@/lib/db/schema");
    await db.insert(users).values(ids.map((id) => ({ id, name: "Rising", email: `${id}@example.test` })));
    await db.insert(feedInterests).values([...ids.map((userId) => ({ userId, key: `t:${topic}`, score: 50 })), ...ids.slice(0, 2).map((userId) => ({ userId, key: `t:${rare}`, score: 50 }))]);
    await db.insert(auditLog).values(["grade.review", "grade.review", "blog.approve", "user.note"].map((action) => ({ actorId: ids[0]!, action })));
  });
  afterAll(async () => {
    const { db } = await import("@/lib/db");
    const { users, auditLog } = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    await db.delete(auditLog).where(inArray(auditLog.actorId, ids));
    await db.delete(users).where(inArray(users.id, ids));
  });

  it("shows a topic only from three members, as a count", { timeout: 30_000 }, async () => {
    const { risingTopics } = await import("./interests");
    const rows = await risingTopics(500);
    expect(rows.find((r) => r.key === topic)).toMatchObject({ people: 3, fresh: 3 });
    expect(rows.some((r) => r.key === rare)).toBe(false);
    expect(JSON.stringify(rows)).not.toContain(ids[0]);
  });

  it("knows which queues a person works on", { timeout: 30_000 }, async () => {
    const { myQueues } = await import("./interests");
    expect(await myQueues(ids[0]!)).toEqual({ review: 2, blog: 1 });
  });
});
