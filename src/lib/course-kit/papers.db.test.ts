import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const world = vi.hoisted(() => ({ user: null as null | { id: string; name: string } }));
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => world.user, sessionCheckFailed: async () => false }));
vi.mock("@/lib/edge", async (real) => ({ ...(await real<object>()), rateLimited: async () => false }));
vi.mock("./facts", async (real) => {
  const f = await real<typeof import("./facts")>();
  return { ...f, readFacts: f.factsNow, pageFacts: f.factsNow };
});

const tag = `itest-papers-${Date.now()}`;
const req = (method: string, body?: unknown, url = "http://x/api") => new Request(url, { method, headers: { origin: "http://x", host: "x", "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });

/* The exam hall against a real database: who may start, whose paper it is, whose clock counts, what is sent before handing in. */
describe.runIf(process.env.ITEST)("papers (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let list: typeof import("@/app/api/course/[kit]/papers/route");
  let one: typeof import("@/app/api/course/[kit]/papers/[id]/route");
  let answers: (slug: string) => string[];
  const kit = { params: Promise.resolve({ kit: "eng2" }) };
  const at = (id: string) => ({ params: Promise.resolve({ kit: "eng2", id }) });
  const people = [`${tag}-a`, `${tag}-b`];

  beforeAll(async () => {
    s = await import("@/lib/db/schema");
    globalThis.__nirdeshonaDb = drizzle(postgres(process.env.DATABASE_URL!, { prepare: false, max: 5, fetch_types: false }), { schema: s, casing: "snake_case" }) as unknown as typeof globalThis.__nirdeshonaDb;
    ({ db } = await import("@/lib/db"));
    [list, one] = await Promise.all([import("@/app/api/course/[kit]/papers/route"), import("@/app/api/course/[kit]/papers/[id]/route")]);
    const { SET_ITEMS, setSlug } = await import("@/lib/eng2/source");
    const { parseSet } = await import("@/lib/eng2/set-text");
    answers = (slug) => {
      for (const { sets, ...item } of SET_ITEMS) for (const x of sets) if (setSlug(item, x) === slug) return parseSet(x.text).gaps.map((g) => g.answers[0]);
      throw new Error(slug);
    };
    for (const id of people) await db.insert(s.users).values({ id, name: id, email: `${id}@example.test` });
  });
  afterAll(async () => {
    await db.delete(s.users).where(inArray(s.users.id, people));
  });
  const as = (i: number) => (world.user = { id: people[i], name: people[i] });
  const start = async (body: object) => list.POST(req("POST", body), kit);
  const begin = async (body: object) => ((await (await start(body)).json()) as { id: string }).id;
  const read = async (id: string) => (await one.GET(req("GET"), at(id))).json();

  it("starts for enrolled learners only", async () => {
    world.user = null;
    expect((await start({ check: 5, timed: true })).status).toBe(401);
    as(0);
    expect((await start({ check: 5, timed: true })).status).toBe(403);
    const [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, "eng2"));
    for (const userId of people) await db.insert(s.enrollments).values({ userId, courseId: course.id });
    expect((await start({ check: 60, timed: true })).status).toBe(404);
    expect((await start({ check: 5, timed: true })).status).toBe(200);
  });

  it("a check as the learner wants it: which question, how many, the clock's pace, results at the end without a clock", async () => {
    as(1);
    const { checkRounds } = await import("./sets");
    const eng2 = await (await import("./all")).kitContent("eng2");
    const rounds = checkRounds(eng2, 5)!;
    const { paper } = await read(await begin({ check: 5, timed: true, pace: 1.5, many: 2, round: 2 }));
    expect(paper.parts.map((p: { slug: string }) => p.slug)).toEqual([...rounds[2], ...rounds[0]]);
    expect(Date.parse(paper.expiresAt) - Date.parse(paper.startedAt)).toBe(Math.ceil(10 * 1.8 * 1.5) * 60_000);
    const free = (await read(await begin({ check: 5, timed: false, show: "end" }))).paper;
    expect(free).toMatchObject({ expiresAt: null, show: "end" });
    expect((await start({ check: 6, timed: true, round: 40 })).status).toBe(404);
    expect((await start({ check: 6, timed: true, many: 50 })).status).toBe(400);
  });

  it("called off while it is being written: gone without a trace; not somebody else's, and not once handed in", async () => {
    as(0);
    const id = await begin({ model: "whole", n: 1 });
    as(1);
    expect((await one.DELETE(req("DELETE"), at(id))).status).toBe(404);
    as(0);
    expect((await one.DELETE(req("DELETE"), at(id))).status).toBe(200);
    expect((await one.GET(req("GET"), at(id))).status).toBe(404);
    const next = await begin({ check: 6, timed: false });
    expect((await one.POST(req("POST", {}), at(next))).status).toBe(200);
    expect((await one.DELETE(req("DELETE"), at(next))).status).toBe(409);
    expect((await one.GET(req("GET"), at(next))).status).toBe(200);
  });

  it("a timed check: no answer before handing in, saved bit by bit, marked by the server, another question the next time", async () => {
    as(0);
    const id = await begin({ check: 5, timed: true });
    // Pressed twice: the same paper.
    expect(await begin({ check: 5, timed: true })).toBe(id);
    const { paper } = await read(id);
    expect(paper).toMatchObject({ kind: "check", ref: "m5/test", home: expect.any(String), show: "end", submittedAt: null, result: null });
    expect(Date.parse(paper.expiresAt) - Date.parse(paper.startedAt)).toBe(9 * 60_000);
    expect(paper.parts).toHaveLength(1);
    expect(paper.parts[0]).not.toHaveProperty("res");
    expect(JSON.stringify(paper)).not.toMatch(/"(answers|why|rule|rules|signal)"/);
    const slug = paper.parts[0].slug;
    const right = answers(slug);

    // One question's result is for papers that show it.
    expect((await one.POST(req("POST", { one: slug, given: { [slug]: right } }), at(id))).status).toBe(409);
    expect((await one.PATCH(req("PATCH", { given: { [slug]: right.slice(0, 3), "articles-01": ["a"] } }), at(id))).status).toBe(200);
    // Somebody else's paper isn't there.
    as(1);
    expect((await one.GET(req("GET"), at(id))).status).toBe(404);
    expect((await one.PATCH(req("PATCH", { given: { [slug]: ["x"] } }), at(id))).status).toBe(409);
    expect((await one.POST(req("POST", {}), at(id))).status).toBe(404);
    as(0);
    expect((await read(id)).paper.given).toEqual({ [slug]: right.slice(0, 3) });

    const done = await (await one.POST(req("POST", { given: { [slug]: [...right.slice(0, 8), "zzz", ""] } }), at(id))).json();
    expect(done.paper.result[slug]).toEqual({ right: 8, total: 10, score: 4, marks: 5 });
    expect(done.paper.parts[0].res.gaps).toHaveLength(10);
    expect(done.me.lessons["m5/test"]).toMatchObject({ done: true, best: 8, total: 10, tries: 1 });
    // Handed in: nothing changes any more, and it counts once.
    expect((await one.PATCH(req("PATCH", { given: { [slug]: right } }), at(id))).status).toBe(409);
    expect((await (await one.POST(req("POST", { given: { [slug]: right } }), at(id))).json()).me.lessons["m5/test"].tries).toBe(1);

    const next = await begin({ check: 5, timed: true });
    expect((await read(next)).paper.parts[0].slug).not.toBe(slug);
  });

  it("the browser can't save such a check itself", async () => {
    as(0);
    const { POST } = await import("@/app/api/course/[kit]/progress/route");
    expect((await POST(req("POST", { lesson: "m5/test", score: 10, total: 10, done: true }), kit)).status).toBe(404);
  });

  it("after the last second only what was saved counts, also when nobody comes back", async () => {
    as(1);
    const id = await begin({ check: 5, timed: true });
    const slug = (await read(id)).paper.parts[0].slug;
    await one.PATCH(req("PATCH", { given: { [slug]: answers(slug).slice(0, 2) } }), at(id));
    await db.update(s.kitPapers).set({ expiresAt: new Date(Date.now() - 120_000) }).where(eq(s.kitPapers.id, id));
    expect((await one.PATCH(req("PATCH", { given: { [slug]: answers(slug) } }), at(id))).status).toBe(409);
    expect((await read(id)).paper).toMatchObject({ submittedAt: expect.any(String), result: { [slug]: { right: 2, score: 1 } } });
  });

  it("practice shows each result at once and closes that question", async () => {
    as(1);
    const id = await begin({ check: 17, timed: false });
    const { paper } = await read(id);
    expect(paper).toMatchObject({ expiresAt: null, show: "each" });
    expect(paper.parts).toHaveLength(3);
    const [a, b] = paper.parts.map((p: { slug: string }) => p.slug);
    const r = await (await one.POST(req("POST", { one: a, given: { [a]: answers(a) } }), at(id))).json();
    expect(r).toMatchObject({ mark: { right: 10, score: 5 }, rules: expect.any(Object) });
    await one.PATCH(req("PATCH", { given: { [a]: ["x"], [b]: ["y"] } }), at(id));
    const now = (await read(id)).paper;
    expect(now.given[a]).toEqual(answers(a));
    expect(now.parts.map((p: object) => "res" in p)).toEqual([true, false, false]);
    expect((await (await one.POST(req("POST", {}), at(id))).json()).paper.result[a].score).toBe(5);
  });

  it("writing: a few lines are no text; the learner's own marks come after", async () => {
    as(0);
    const id = await begin({ check: 13, timed: false });
    const { paper } = await read(id);
    const slug = paper.parts[0].slug;
    expect(paper.parts[0].paper.write.ideas.length).toBeGreaterThan(0);
    const got = await (await one.POST(req("POST", { given: { [slug]: ["Dear Sir, I want a library in our college soon."] } }), at(id))).json();
    expect(got.paper.result[slug]).toMatchObject({ right: 0, score: null, marks: 8 });
    expect(got.paper.parts[0].res.models.top.text.length).toBeGreaterThan(100);
    await one.PATCH(req("PATCH", { self: { [slug]: 20 } }), at(id));
    expect((await read(id)).paper.result[slug].self).toBe(8);
    const papers = (await (await list.GET(req("GET", undefined, "http://x/api?ref=m13/test"), kit)).json()).papers;
    expect(papers).toMatchObject([{ id, open: false, score: 8, marks: 8 }]);
  });

  it("the old check of thirty questions keeps its best in proportion", async () => {
    as(1);
    await db.insert(s.kitProgress).values({ userId: people[1], course: "eng2", lesson: "m1/test", bestScore: 21, lastScore: 21, total: 30, tries: 1, history: [], parts: [], done: new Date() } as never);
    const id = await begin({ check: 1, timed: false });
    const slug = (await read(id)).paper.parts[0].slug;
    const { me } = await (await one.POST(req("POST", { given: { [slug]: answers(slug).slice(0, 4) } }), at(id))).json();
    expect(me.lessons["m1/test"]).toMatchObject({ done: true, best: 7, total: 10, last: 4, tries: 2 });
  });

  it("an exam of one's own: what was chosen, no kept set, wrong ones again, the same for a friend", async () => {
    as(0);
    const slugs = async (id: string) => (await read(id)).paper.parts.map((p: { slug: string }) => p.slug) as string[];
    expect((await start({ own: "verbs.2~all~0~0" })).status).toBe(400);
    expect((await start({ own: "nothing.2~all~0~0~end" })).status).toBe(404);
    expect((await start({ own: "verbs.1~wrong~0~0~end" })).status).toBe(404);
    const id = await begin({ own: "articles.1-verbs.2~new~0~25~end", title: "Mine" });
    const { paper } = await read(id);
    expect(paper).toMatchObject({ kind: "own", title: "Mine", show: "end", ref: null });
    expect(Date.parse(paper.expiresAt) - Date.parse(paper.startedAt)).toBe(25 * 60_000);
    const [a, b, d] = await slugs(id);
    expect([a, b, d].map((x) => x.split("-")[0])).toEqual(["articles", "verbs", "verbs"]);
    for (const x of [a, b, d]) expect(Number(x.split("-")[1])).toBeLessThanOrEqual(20);
    const done = await (await one.POST(req("POST", { given: { [b]: answers(b), [d]: answers(d).slice(0, 5) } }), at(id))).json();
    // Each question counts as its practice set; what was left empty doesn't.
    expect(done.me.lessons[`set5/${b}`]).toMatchObject({ best: 10, total: 10 });
    expect(done.me.lessons[`set1/${a}`]).toBeUndefined();
    expect(done.me.lessons["m5/test"].tries).toBe(1);
    expect(await slugs(await begin({ wrong: id }))).toEqual([a, d]);
    expect(await slugs(await begin({ own: "verbs.5~wrong~0~0~each" }))).toEqual([d]);

    as(1);
    expect((await start({ wrong: id })).status).toBe(404);
    expect(await slugs(await begin({ same: [a, b, d], minutes: 25, show: "end" }))).toEqual([a, b, d]);
    // Kept for the checks: not to be had by its name.
    expect((await start({ same: ["verbs-25"], minutes: null, show: "end" })).status).toBe(404);
    expect((await start({ model: "whole", n: 60 })).status).toBe(404);
  });

  it("an own exam opens nothing that is Pro", async () => {
    as(1);
    const [was] = await db.select().from(s.courses).where(eq(s.courses.builtin, "eng2"));
    // The course's facts are remembered for a minute: each change is looked at from a later one.
    const clock = vi.spyOn(Date, "now");
    const later = (minutes: number) => clock.mockReturnValue(new Date().getTime() + minutes * 60_000);
    try {
      later(2);
      await db.update(s.courses).set({ access: "mixed", proFeatures: ["tests"], freeSets: 2 }).where(eq(s.courses.id, was.id));
      for (let i = 0; i < 4; i++) {
        const { paper } = await read(await begin({ own: "verbs.10-articles.10~all~0~0~end" }));
        expect(paper.parts).toHaveLength(4);
        for (const p of paper.parts) expect(Number(p.slug.split("-")[1])).toBeLessThanOrEqual(2);
      }
      expect((await start({ same: ["verbs-01", "verbs-03"], minutes: null, show: "end" })).status).toBe(402);
      expect((await start({ same: ["verbs-01"], minutes: null, show: "end" })).status).toBe(200);
      later(4);
      await db.update(s.courses).set({ freeSets: 0 }).where(eq(s.courses.id, was.id));
      expect((await start({ own: "verbs.1~all~0~0~end" })).status).toBe(402);
    } finally {
      clock.mockRestore();
      await db.update(s.courses).set({ access: was.access, proFeatures: was.proFeatures, freeSets: was.freeSets }).where(eq(s.courses.id, was.id));
    }
  });
});
