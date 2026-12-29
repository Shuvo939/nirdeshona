import { globSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { loadProPart } from "@/app/actions/course-part";
import { partOf } from "@/components/course-kit/parts";

import { kitContent } from "./all";
import { allLessons, lessonKeyIn, type KitContent } from "./content";
import { API_DOORS, PAGE_DOORS, type ApiDoor } from "./doors";
import { KIT_LIST, type Kit } from "./kit";
import { sentBy } from "./walk";

/*
 * Every course of the kit, tried from outside: signed out, a free member, one who bought it, an empty paper, the database down.
 * It goes by KIT_LIST and by the files that are there, so a new course, page, set or API is tried the moment it exists.
 */
type Who = "guest" | "free" | "paid" | "unsure";
const world = vi.hoisted(() => ({ kit: null as null | { id: string; course: Record<string, unknown>; lessons: Record<string, unknown>[] }, down: false, who: "guest" as string }));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: () => { throw new Error("redirect"); }, permanentRedirect: () => { throw new Error("moved"); } }));
vi.mock("@/lib/courses", () => ({ enroll: async () => {}, completeLesson: async () => ({ ok: false }), touchLesson: async () => {}, getEnrollment: async () => null }));
vi.mock("@/lib/courses/news", () => ({ newestNews: async () => null }));
vi.mock("@/lib/settings", () => ({ setting: async () => 0, settings: async () => ({}) }));
vi.mock("@/lib/courses/access", async () => ({
  ...(await import("@/lib/courses/access-rules")),
  courseTier: async () => {
    if (world.who === "unsure") throw new Error("database down");
    return world.who === "paid" ? "pro" : "free";
  },
}));
vi.mock("@/lib/db", () => {
  // The course row, its lessons; anything else is empty.
  const answer = (fields: Record<string, unknown> | undefined) => {
    if (world.down) throw new Error("database down");
    return fields && "access" in fields ? [world.kit!.course] : fields && "preview" in fields ? world.kit!.lessons : [];
  };
  const chain = (fields?: Record<string, unknown>): unknown => new Proxy(() => {}, { get: (_t, k) => (k === "then" ? (ok: (v: unknown) => void, no: (e: unknown) => void) => Promise.resolve().then(() => answer(fields)).then(ok, no) : () => chain(fields)), apply: () => chain(fields) });
  return { db: { select: (f: Record<string, unknown>) => chain(f), insert: () => chain(), update: () => chain(), execute: async () => [] } };
});
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => (world.who === "guest" ? null : { id: "u", name: "U", role: "student", roles: [] }), sessionCheckFailed: async () => false, requireUser: async () => ({ id: "u" }) }));
vi.mock("@/lib/edge", async (real) => ({ ...(await real<object>()), rateLimited: async () => false }));
vi.mock("@/lib/ict/bank", () => ({ ictBank: async () => ({ subjectId: "s", chapters: {} }), ictPapers: async () => [] }));

const at = (file: string) => import(/* @vite-ignore */ pathToFileURL(file).href);
let clock = Date.now();
/** The course as staff have set it. `pro`: which lessons. */
function set(k: KitContent, access: "free" | "pro" | "mixed", pro: (i: number) => boolean = () => false, proTools: string[] = []) {
  world.kit = {
    id: k.kit.id,
    course: { id: "c", slug: k.kit.slug, status: "published", access, proTools, freeSets: 2, priceBdt: 100, compareBdt: null, certificate: true },
    lessons: k.units.flatMap((u) => u.lessons.map((l) => `${k.kit.unit}${u.n}/${l.row ?? l.slug}`)).map((key, i) => ({ id: String(i), key, pro: pro(i), preview: false })),
  };
  forget();
}
/** The gate remembers a course for a minute. */
const forget = () => vi.setSystemTime((clock += 61_000));

const placeOf = (kit: Kit, f: string) => f.replace(/\\/g, "/").split(`(learn)${kit.path}`)[1].replace(/^\//, "").replace(/\/?page\.tsx$/, "");
type PageFile = { default: (p: { params: Promise<object>; searchParams: Promise<object> }) => Promise<ReactNode>; generateStaticParams?: () => Record<string, string>[]; generateMetadata?: (p: { params: Promise<object> }) => Promise<unknown> };
async function pagesOf(kit: Kit) {
  const files = globSync(`src/app/?lang?/(learn)${kit.path}/**/page.tsx`);
  const all = await Promise.all(files.map(async (f) => ({ place: placeOf(kit, f), page: (await at(f)) as PageFile })));
  // Pages without a list of addresses are made for one person, from their own things (the runner's own test, projects, progress).
  return all.filter((x) => x.page.generateStaticParams).map((x) => ({ ...x, params: x.page.generateStaticParams!().filter((p) => p.lang === "bn") }));
}
type Pages = Awaited<ReturnType<typeof pagesOf>>;
const make = async (x: Pages[number], params: object) => {
  const p = { params: Promise.resolve(params), searchParams: Promise.resolve({}) };
  const sent = await sentBy(x.page.default(p));
  return sentBy((await x.page.generateMetadata?.(p)) as ReactNode, sent);
};
const long = (s: string) => s.trim().length >= 24;
/** Texts of a part as they would go out; long ones only (a label is not a secret). */
async function textsOf(k: KitContent, name: string) {
  const part = await partOf(k, name);
  if (!part) throw new Error(`${k.kit.id}: no part ${name}`);
  const { kitCourse } = await import("./access");
  return [...(await sentBy(part.view("bn", { course: await kitCourse(k), tier: "pro" })))].filter(long);
}
/** The name of every part that can be Pro. */
async function partsOf(k: KitContent, pages: Pages) {
  const sets = (await k.sets?.())?.list ?? [];
  return {
    lessons: allLessons(k).map((x) => `lesson:${x.key}`),
    sets: sets.filter((s) => s.n > 2).map((s) => `set:${s.slug}`),
    freeSets: sets.filter((s) => s.n <= 2).map((s) => `set:${s.slug}`),
    units: k.units.flatMap((u) => [...(u.lessons.length ? [`check:${u.n}`] : []), ...(u.cq?.length ? [`cq:${u.n}`] : []), ...(u.short?.length ? [`short:${u.n}`] : [])]),
    challenges: (pages.find((p) => p.place === "challenges/[key]")?.params ?? []).map((p) => `challenge:${p.key}`),
  };
}
/** What anybody may see: names, aims, the first block of a lesson, a challenge's task. */
async function open(k: KitContent, pages: Pages) {
  const out = await sentBy(k.labels("bn") as unknown as ReactNode);
  for (const s of (await k.sets?.())?.list ?? []) {
    out.add(s.title);
    if (s.n <= 2) for (const t of await textsOf(k, `set:${s.slug}`)) out.add(t);
  }
  for (const u of k.units) {
    await sentBy({ ...u, cq: null, short: null, lessons: null } as unknown as ReactNode, out);
    for (const l of u.lessons) {
      await sentBy({ ...l, blocks: null, checks: null, mistakes: null, task: null } as unknown as ReactNode, out);
      const { Blocks } = await import("@/components/course-kit/blocks");
      await sentBy(Blocks({ blocks: l.blocks.slice(0, 1), locale: "bn", L: k.labels("bn"), lesson: lessonKeyIn(k.kit, u, l) }) as ReactNode, out);
    }
  }
  // A challenge's task is its page's description; its tests, hints and answer are not.
  for (const p of pages.filter((x) => x.place === "challenges/[key]")) for (const q of p.params) await sentBy((await p.page.generateMetadata!({ params: Promise.resolve(q) })) as ReactNode, out);
  for (const p of pages.filter((x) => PAGE_DOORS[x.place] === "all")) for (const q of p.params) for (const s of await make(p, q)) out.add(s);
  return out;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  Object.assign(world, { down: false, who: "guest" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const send = (body: unknown) => new Request("https://nirdeshona.com/api", { method: "POST", headers: { origin: "https://nirdeshona.com", host: "nirdeshona.com", "content-type": "application/json" }, body: JSON.stringify(body) });

/** One good request for every API that asks the gate, on something Pro. A new one without a line here fails. */
const TRY: Partial<Record<ApiDoor, (k: KitContent) => unknown>> = {
  "progress POST": (k) => ({ lesson: allLessons(k)[0].key, done: true }),
  "terms GET": () => null,
  "test POST": () => ({ kind: "model", locale: "bn" }),
  "challenge POST": () => ({ key: "hello-world", code: "x" }),
  "projects POST": () => ({ title: "t", kind: "c", files: [{ name: "main.c", code: "x" }] }),
  "projects/[id] PATCH": () => ({ title: "t" }),
};

for (const kit of KIT_LIST)
  describe(kit.slug, async () => {
    const k = await kitContent(kit.id);
    const pages = await pagesOf(kit);
    const parts = await partsOf(k, pages);
    const locked = [...parts.lessons, ...parts.sets, ...parts.units, ...parts.challenges];
    const files = globSync(`${kit.api === "/api/ict" ? "src/app/api/ict" : "src/app/api/course/?kit?"}/**/route.ts`).map((f) => ({ f, name: f.replace(/\\/g, "/").replace(/^src\/app\/api\/(ict|course\/\[kit\])\//, "").replace(/\/route\.ts$/, "") }));
    const ctx = { params: Promise.resolve({ kit: kit.id, id: "00000000-0000-4000-8000-000000000000" }) };
    const callers = (await Promise.all(files.map(async ({ f, name }) => Object.entries((await at(f)) as Record<string, (r: Request, c: unknown) => Promise<Response>>).filter(([m]) => `${name} ${m}` in API_DOORS).map(([m, call]) => ({ door: `${name} ${m}` as ApiDoor, call }))))).flat();
    const gated = callers.filter((c) => API_DOORS[c.door] === "gate" && c.door !== "sets POST");

    let kept: Set<string> | null = null;
    /** Every long text of the course that a Pro course must keep to itself. */
    const secrets = async () => {
      if (kept) return kept;
      set(k, "pro");
      const free = await open(k, pages);
      const out = new Set<string>();
      for (const name of locked) for (const s of await textsOf(k, name)) if (!free.has(s)) out.add(s);
      return (kept = out);
    };

    it("a Pro course: no page carries anything of what is Pro", async () => {
      set(k, "pro");
      const secret = await secrets();
      expect(secret.size).toBeGreaterThan(300);
      const leaks: string[] = [];
      for (const p of pages) for (const q of p.params) for (const s of await make(p, q).catch((e: Error) => { if (e.message === "moved") return []; throw e; })) if (secret.has(s)) leaks.push(`${p.place} ${JSON.stringify(q)}: ${s.slice(0, 80)}`);
      expect(leaks.slice(0, 5)).toEqual([]);
    });

    it("a mixed course: only its open lessons are in the pages", async () => {
      set(k, "mixed", (i) => i % 2 === 1, ["tests", "challenges"]);
      const free = await open(k, pages);
      const lessons = parts.lessons;
      for (const [i, name] of lessons.entries()) if (i % 2 === 0) for (const s of await textsOf(k, name)) free.add(s);
      const secret = new Set<string>();
      for (const name of [...lessons.filter((_, i) => i % 2 === 1), ...parts.sets, ...parts.units, ...parts.challenges]) for (const s of await textsOf(k, name)) if (!free.has(s)) secret.add(s);
      const leaks: string[] = [];
      for (const p of pages) for (const q of p.params) for (const s of await make(p, q).catch((e: Error) => { if (e.message === "moved") return []; throw e; })) if (secret.has(s)) leaks.push(`${p.place} ${JSON.stringify(q)}: ${s.slice(0, 80)}`);
      expect(leaks.slice(0, 5)).toEqual([]);
    });

    it("a free course: everything is in its pages, as before", async () => {
      set(k, "free");
      for (const p of pages.filter((x) => ["tests/[set]", "challenges/[key]", "[chapter]", "[chapter]/test"].includes(x.place))) {
        const q = p.params[p.params.length - 1];
        const sent = await make(p, q);
        const n = k.units.find((u) => u.slug === q.chapter)?.n;
        const name = q.set ? `set:${q.set}` : q.key ? `challenge:${q.key}` : p.place === "[chapter]" ? parts.units.find((x) => x === `cq:${n}` || x === `short:${n}`) : `check:${n}`;
        if (name) for (const s of await textsOf(k, name)) expect(sent.has(s), `${p.place}: ${s.slice(0, 60)}`).toBe(true);
      }
    });

    it("the database down: a page that may hold something Pro is not made, or made without it", async () => {
      const secret = await secrets();
      set(k, "pro");
      world.down = true;
      for (const p of pages.filter((x) => PAGE_DOORS[x.place] === "gate")) {
        const sent = await make(p, p.params[0]).catch((e: Error) => e);
        if (!(sent instanceof Error)) expect([...sent].filter((s) => secret.has(s)), p.place).toEqual([]);
        if (["[chapter]/[lesson]", "[chapter]/test", "tests/[set]", "challenges/[key]"].includes(p.place)) expect(sent, p.place).toBeInstanceOf(Error);
      }
    });

    it("Pro parts are handed out only to those who bought it", async () => {
      set(k, "pro");
      const ask = async (who: Who, name: string) => {
        world.who = who;
        return loadProPart("bn", kit.id, name);
      };
      for (const name of locked) {
        expect(await ask("guest", name), name).toBeNull();
        expect(await ask("free", name), name).toBeNull();
        expect(await ask("unsure", name), name).toBe("later");
        const got = await ask("paid", name);
        expect(got && got !== "later", name).toBe(true);
      }
      forget();
      world.down = true;
      for (const who of ["free", "paid"] as const) expect(await ask(who, locked[0])).toBe("later");
    });

    it("every API that asks the gate", async () => {
      set(k, "pro");
      expect(gated.map((c) => c.door).filter((d) => !TRY[d])).toEqual([]);
      const secret = new Set((await textsOf(k, parts.lessons[0])).filter((s) => s.length > 40));
      for (const { door, call } of gated) {
        const go = async (who: Who, down = false) => {
          Object.assign(world, { who, down });
          forget();
          const r = await call(send(TRY[door]!(k)), ctx).catch(() => new Response(null, { status: 500 }));
          world.down = false;
          return r;
        };
        if (door === "terms GET") {
          // The same for everyone: the Pro lessons aren't in it.
          const body = await (await go("paid")).text();
          for (const s of secret) expect(body.includes(JSON.stringify(s).slice(1, -1)), `${door}: ${s.slice(0, 60)}`).toBe(false);
          expect((await go("guest", true)).ok).toBe(false);
          continue;
        }
        expect((await go("guest")).status, `${door} signed out`).toBe(401);
        const no = await go("free");
        expect([no.status, await no.json()], `${door} free member`).toEqual([402, { error: "pro" }]);
        expect((await go("unsure")).status, `${door} plan can't be read`).toBe(503);
        expect((await go("paid", true)).status, `${door} database down`).toBe(503);
        expect([402, 503], `${door} bought`).not.toContain((await go("paid")).status);
      }
    });

    const sets = callers.find((c) => c.door === "sets POST");
    it.skipIf(!k.sets || !sets)("practice sets: a Pro one gives nothing back, not even for an empty paper", async () => {
      const { list } = await k.sets!();
      const hand = async (slug: string, given: string[] = []) => {
        const r = await sets!.call(send({ set: slug, given }), ctx);
        return { status: r.status, body: (await r.json()) as object, cache: r.headers.get("cache-control") };
      };
      set(k, "pro");
      for (const s of list) {
        for (const who of ["guest", "free"] as const) {
          world.who = who;
          const r = await hand(s.slug);
          if (s.n <= 2) expect(r.status, `${s.slug} is one of the free ones`).toBe(200);
          else expect([r.status, r.body], s.slug).toEqual([402, { error: "pro" }]);
        }
        world.who = "paid";
        const r = await hand(s.slug, ["x"]);
        expect([r.status, r.cache], s.slug).toEqual([200, "private, no-store"]);
      }
      const shut = list.find((s) => s.n > 2)!.slug;
      world.who = "unsure";
      expect(await hand(shut)).toMatchObject({ status: 503, body: { error: "unavailable" } });
      Object.assign(world, { who: "guest", down: true });
      forget();
      expect(await hand(list[0].slug)).toMatchObject({ status: 503, body: { error: "unavailable" } });
      world.down = false;
      // A mixed course whose tests are free, and a free course: all open. The number of free ones is the course's own.
      for (const access of ["mixed", "free"] as const) {
        set(k, access);
        expect((await hand(shut)).status).toBe(200);
      }
      set(k, "pro");
      world.kit!.course.freeSets = 0;
      forget();
      expect((await hand(list[0].slug)).status).toBe(402);
    });
  });
