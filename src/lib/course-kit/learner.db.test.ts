import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const world = vi.hoisted(() => ({ user: null as null | { id: string; name: string }, queries: 0 }));
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
// The session itself (one more read) is the same for every API of the site.
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => world.user, sessionCheckFailed: async () => false }));
vi.mock("@/lib/edge", async (real) => ({ ...(await real<object>()), rateLimited: async () => false }));
vi.mock("./facts", async (real) => {
  const f = await real<typeof import("./facts")>();
  return { ...f, readFacts: f.factsNow, pageFacts: f.factsNow };
});

const tag = `itest-learner-${Date.now()}`;
const post = (body: unknown) => new Request("http://x/api", { method: "POST", headers: { origin: "http://x", host: "x", "content-type": "application/json" }, body: JSON.stringify(body) });

/* How many times a course's API asks the database (docs/SCALE_BUILD.md, PR 6), against a real one; red when it grows. */
describe.runIf(process.env.ITEST)("a learner's state and progress (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  const people: string[] = [];

  beforeAll(async () => {
    s = await import("@/lib/db/schema");
    const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 5, fetch_types: false, debug: () => void world.queries++ });
    globalThis.__nirdeshonaDb = drizzle(client, { schema: s, casing: "snake_case" }) as unknown as typeof globalThis.__nirdeshonaDb;
    ({ db } = await import("@/lib/db"));
  });
  afterAll(async () => {
    await db.delete(s.users).where(inArray(s.users.id, people));
  });

  const counted = async <T>(job: () => Promise<T>) => {
    world.queries = 0;
    const got = await job();
    return { got, n: world.queries };
  };
  const person = async (name: string) => {
    const id = `${tag}-${name}`;
    people.push(id);
    await db.insert(s.users).values({ id, name, email: `${id}@example.test` });
    return (world.user = { id, name });
  };

  for (const kit of ["ict", "eng2"] as const) {
    it(`${kit}: one read for everything, few for saving, and each answer carries the new state`, async () => {
      const params = { params: Promise.resolve({ kit }) };
      const api = kit === "ict" ? "ict" : "course/[kit]";
      const me = (await import(`@/app/api/${api}/me/route`)) as { GET(r: Request, c: unknown): Promise<Response> };
      const progress = (await import(`@/app/api/${api}/progress/route`)) as { POST(r: Request, c: unknown): Promise<Response> };
      const { kitContent } = await import("./all");
      const { allLessons } = await import("./content");
      const [a, b] = allLessons(await kitContent(kit)).map((x) => x.key);
      const [course] = await db.select({ id: s.courses.id, status: s.courses.status }).from(s.courses).where(eq(s.courses.builtin, kit));
      const user = await person(kit);
      const state = async () => (await me.GET(new Request("http://x/api"), params)).json();

      expect(await state()).toMatchObject({ user, enrolled: false, completed: false, serial: null, done: 0, lessons: {}, prefs: null });
      expect((await progress.POST(post({ lesson: a, done: true }), params)).status).toBe(403);
      await db.insert(s.enrollments).values({ userId: user.id, courseId: course.id });

      const read = await counted(state);
      expect(read.got).toMatchObject({ enrolled: true, tier: "free", course: { id: course.id } });
      expect(read.n).toBe(1);

      // A result that also finishes the lesson; the same one again (its answer was lost) changes nothing.
      const result = { lesson: a, id: "try-000001", done: true, score: 9, total: 10, answers: [1, 2] };
      const saved = await counted(async () => (await progress.POST(post(result), params)).json());
      expect(saved.got).toMatchObject({ ok: true, me: { done: 1, doneToday: 1, streak: 1, activity: { check: 1 }, lessons: { [a]: { done: true, best: 9, tries: 1, answers: [1, 2] } } } });
      expect(saved.got.course).toEqual(course.status === "published" ? { courseDone: false, serial: null } : null);
      expect(saved.n).toBeLessThanOrEqual(8);
      const again = await (await progress.POST(post(result), params)).json();
      expect(again.me).toMatchObject({ activity: { check: 1 }, lessons: { [a]: { tries: 1 } } });
      expect((await (await progress.POST(post({ ...result, id: "try-000002", score: 4 }), params)).json()).me.lessons[a]).toMatchObject({ best: 9, last: 4, tries: 2 });

      // A half minute of small things in one go.
      const batch = [{ seen: b }, { lesson: b, part: "lab" }, { lesson: b, part: "written" }, { lesson: b, part: "lab" }, { activity: "lab", n: 3 }];
      const small = await counted(() => progress.POST(post({ batch }), params));
      expect(small.got.status).toBe(200);
      expect(small.n).toBeLessThanOrEqual(4);
      const now = await state();
      expect(now.activity.lab).toBe(3);
      expect([...now.lessons[b].parts].sort()).toEqual(["lab", "written"]);
      const [e] = await db.select().from(s.enrollments).where(eq(s.enrollments.userId, user.id));
      expect(e.lastLessonId).not.toBeNull();

      await db.insert(s.courseGrants).values({ userId: user.id, courseId: course.id, source: "admin" } as never);
      expect((await state()).tier).toBe("pro");
    });
  }

  it("is Pro with a plan that opens every course, and not with an ended one", async () => {
    const { courseTier } = await import("@/lib/courses/access");
    const user = await person("plan");
    const [course] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.builtin, "ict"));
    expect(await courseTier(user.id, course.id)).toBe("free");
    const [plan] = await db.insert(s.plans).values({ slug: `${tag}-all`, nameBn: "x", nameEn: "x", sort: 999 } as never).returning({ id: s.plans.id });
    try {
      const [sub] = await db.insert(s.subscriptions).values({ userId: user.id, planId: plan.id, status: "active", startsAt: new Date(Date.now() - 1000) } as never).returning({ id: s.subscriptions.id });
      // Not said in the plan: the built-in limit, none.
      expect(await courseTier(user.id, course.id)).toBe("free");
      await db.insert(s.planFeatures).values({ planId: plan.id, feature: "courses.pro", limit: null } as never);
      expect(await courseTier(user.id, course.id)).toBe("pro");
      await db.update(s.subscriptions).set({ endsAt: new Date(Date.now() - 500) }).where(eq(s.subscriptions.id, sub.id));
      expect(await courseTier(user.id, course.id)).toBe("free");
    } finally {
      await db.delete(s.subscriptions).where(eq(s.subscriptions.planId, plan.id));
      await db.delete(s.plans).where(eq(s.plans.id, plan.id));
    }
  });
});
