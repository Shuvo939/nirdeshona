import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const run = process.env.ITEST === "1";

describe.skipIf(!run)("liking one's own post (db)", async () => {
  const { db } = await import("@/lib/db");
  const { forumThreads, users } = await import("@/lib/db/schema");
  const { vote } = await import("./index");
  const uid = "own-like-a";
  let post = "";
  let question = "";

  beforeAll(async () => {
    await db.delete(users).where(eq(users.id, uid));
    await db.insert(users).values({ id: uid, name: "A", email: "own-like-a@example.test", emailVerified: true });
    const rows = await db
      .insert(forumThreads)
      .values([
        { kind: "post", authorId: uid, body: "my post", locale: "bn" },
        { kind: "question", authorId: uid, title: "my question?", body: "why", locale: "bn" },
      ])
      .returning({ id: forumThreads.id, kind: forumThreads.kind });
    post = rows.find((r) => r.kind === "post")!.id;
    question = rows.find((r) => r.kind === "question")!.id;
  });
  afterAll(async () => {
    await db.delete(forumThreads).where(inArray(forumThreads.id, [post, question]));
    await db.delete(users).where(eq(users.id, uid));
  });

  it("allows a like on one's own post", async () => {
    expect(await vote(uid, "thread", post, 1)).toEqual({ ok: true, delta: 1 });
    expect(await vote(uid, "thread", post, 0)).toEqual({ ok: true, delta: -1 });
  });
  it("still refuses votes on one's own question", async () => {
    expect(await vote(uid, "thread", question, 1)).toEqual({ ok: false, error: "own" });
  });
});
