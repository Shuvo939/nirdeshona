import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { packAnswers } from "@/lib/course-kit/parts-set";

const world = vi.hoisted(() => ({ user: null as null | { id: string; name: string } }));
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => world.user, sessionCheckFailed: async () => false }));
vi.mock("@/lib/edge", async (real) => ({ ...(await real<object>()), rateLimited: async () => false }));
vi.mock("@/lib/course-kit/facts", async (real) => {
  const f = await real<typeof import("@/lib/course-kit/facts")>();
  return { ...f, readFacts: f.factsNow, pageFacts: f.factsNow };
});

const tag = `itest-ict-papers-${Date.now()}`;
const req = (method: string, body?: unknown, url = "http://x/api") => new Request(url, { method, headers: { origin: "http://x", host: "x", "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });

/* HSC ICT's creative questions in the exam hall, against a real database: in parts, several, a real paper, the learner's own marks. */
describe.runIf(process.env.ITEST)("creative papers (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let list: typeof import("@/app/api/ict/papers/route");
  let one: typeof import("@/app/api/ict/papers/[id]/route");
  const at = (id: string) => ({ params: Promise.resolve({ id }) });
  const me = `${tag}-a`;

  beforeAll(async () => {
    s = await import("@/lib/db/schema");
    globalThis.__nirdeshonaDb = drizzle(postgres(process.env.DATABASE_URL!, { prepare: false, max: 5, fetch_types: false }), { schema: s, casing: "snake_case" }) as unknown as typeof globalThis.__nirdeshonaDb;
    ({ db } = await import("@/lib/db"));
    [list, one] = await Promise.all([import("@/app/api/ict/papers/route"), import("@/app/api/ict/papers/[id]/route")]);
    await db.insert(s.users).values({ id: me, name: me, email: `${me}@example.test` });
    world.user = { id: me, name: me };
  });
  afterAll(async () => {
    await db.delete(s.users).where(inArray(s.users.id, [me]));
  });
  const start = async (body: object) => list.POST(req("POST", body), {});
  const begin = async (body: object) => ((await (await start(body)).json()) as { id: string }).id;
  const read = async (id: string) => (await (await one.GET(req("GET"), at(id))).json()).paper;
  const hand = async (id: string, given: object) => (await one.POST(req("POST", { given }), at(id))).json();

  it("starts for enrolled learners only", async () => {
    expect((await start({ same: ["cq3-01"], minutes: null, show: "end" })).status).toBe(403);
    const [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, "ict"));
    await db.insert(s.enrollments).values({ courseId: course.id, userId: me });
    expect((await start({ same: ["cq3-01"], minutes: null, show: "end" })).status).toBe(200);
  });

  it("one question: no model answer before handing in, the ticked points are its marks", async () => {
    const id = await begin({ same: ["cq3-01"], minutes: null, show: "end" });
    expect(JSON.stringify(await read(id))).not.toMatch(/"(model|points)"/);
    const { paper } = await hand(id, { "cq3-01": packAnswers([{ t: "ক" }, {}, { g: [["A"], ["1"]] }, { n: 1 }]) });
    expect(paper.parts[0].res.parts).toHaveLength(4);
    expect((await one.PATCH(req("PATCH", { ticks: { "cq3-01": ["0.0", "2.0", "2.1", "9.9"] } }), at(id))).status).toBe(200);
    expect((await read(id)).result["cq3-01"]).toMatchObject({ marks: 10, self: 3 });
    expect((await one.PATCH(req("PATCH", { given: { "cq3-01": ["x"] } }), at(id))).status).toBe(409);
  });

  it("only the last two parts of two questions: seven marks each", async () => {
    const id = await begin({ own: "cq3.2~all~0~60~end~last" });
    const paper = await read(id);
    expect(paper.parts).toHaveLength(2);
    expect(paper.asked).toBe("last");
  });

  it("a real paper counts the best five of its questions", async () => {
    const id = await begin({ model: "board", n: 1 });
    const open = await read(id);
    expect(open.parts).toHaveLength(8);
    expect(Date.parse(open.expiresAt) - Date.parse(open.startedAt)).toBe(155 * 60_000);
    const slugs = open.parts.map((p: { slug: string }) => p.slug) as string[];
    await hand(id, Object.fromEntries(slugs.slice(0, 6).map((x) => [x, packAnswers([{ t: "ক" }, { t: "খ" }, {}, {}])])));
    const ticks = Object.fromEntries(slugs.slice(0, 6).map((x, i) => [x, i ? ["0.0", "1.0", "1.1"] : ["0.0"]]));
    expect((await one.PATCH(req("PATCH", { ticks }), at(id))).status).toBe(200);
    expect((await read(id)).choose).toBe(5);
    const { papers } = await (await list.GET(req("GET"), {})).json();
    // Three marks in each of the best five; the one with a single mark falls out.
    expect(papers[0]).toMatchObject({ score: 15, marks: 50 });
  });

  it("a check with another number of questions keeps the old best in proportion", async () => {
    const { recordLesson } = await import("./progress");
    await recordLesson(me, "ch1/test", { score: 15, total: 20, done: true });
    await recordLesson(me, "ch1/test", { score: 4, total: 15 });
    const [row] = await db.select().from(s.ictProgress).where(and(eq(s.ictProgress.userId, me), eq(s.ictProgress.lesson, "ch1/test")));
    expect(row).toMatchObject({ bestScore: 11, lastScore: 4, total: 15, tries: 2 });
  });
});
