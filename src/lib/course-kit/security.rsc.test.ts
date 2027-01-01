import { globSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { loadProPart } from "@/app/actions/course-part";
import { partOf } from "@/components/course-kit/parts";

import { kitContent } from "./all";
import { allLessons, lessonKeyIn, writtenUnits, type KitContent } from "./content";
import { API_DOORS, PAGE_DOORS, type ApiDoor } from "./doors";
import { KIT_LIST, type Kit } from "./kit";
import { checkRounds, hallOnly, practiceRows } from "./sets";
import { sentBy } from "./walk";

/*
 * Every course of the kit, tried from outside: signed out, a free member, one who bought it, an empty paper, the database down.
 * It goes by KIT_LIST and by the files that are there, so a new course, page, set or API is tried the moment it exists.
 */
type Who = "guest" | /** Signed in, not in the course. */ "outside" | "free" | "paid" | "unsure";
const world = vi.hoisted(() => ({ kit: null as null | { id: string; course: Record<string, unknown>; lessons: Record<string, unknown>[] }, /** The bucket with the courses' files doesn't answer. */ filesDown: false, /** The database doesn't answer. */ down: false, queries: 0, read: [] as string[], who: "guest" as string }));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: () => { throw new Error("redirect"); }, permanentRedirect: () => { throw new Error("moved"); } }));
vi.mock("@/lib/courses", () => ({ getCourse: async () => null, enroll: async () => {}, completeLesson: async () => ({ ok: false }), touchLesson: async () => {}, getEnrollment: async () => (world.who === "outside" ? null : { userId: "u" }) }));
vi.mock("@/lib/settings", () => ({ setting: async () => (world.queries++, 0), settings: async () => (world.queries++, {}) }));
// The texts are the real files; who may open what is as the test has set it.
vi.mock("./files", async (real) => {
  const files = await real<typeof import("./files")>();
  return {
    ...files,
    readFile: async (name: string) => {
      if (world.filesDown) throw new Error("the bucket doesn't answer");
      world.read.push(name);
      const { key, ...rest } = { key: "", ...world.kit?.course };
      void key;
      if (name.endsWith("tests.v1.json")) return JSON.stringify(TESTS);
      return name.endsWith("facts.v1.json") ? JSON.stringify({ v: 1, ...rest, popup: true, newsAt: null, lessons: Object.fromEntries(world.kit!.lessons.map(({ key: k, ...l }) => [k, l])) }) : files.readFile(name);
    },
  };
});
vi.mock("@/lib/courses/access", async () => ({
  ...(await import("@/lib/courses/access-rules")),
  proFacts: () => "",
  proOf: (f: { granted: boolean }) => f.granted,
  courseTier: async () => {
    if (world.who === "unsure") throw new Error("database down");
    return world.who === "paid" ? "pro" : "free";
  },
}));
vi.mock("@/lib/db", () => {
  // The courses' facts and texts are files, so nothing here has them; what is the learner's own is empty.
  const answer = () => {
    world.queries++;
    if (world.down) throw new Error("database down");
    return [];
  };
  const chain = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === "then" ? (ok: (v: unknown) => void, no: (e: unknown) => void) => Promise.resolve().then(() => answer()).then(ok, no) : () => chain()), apply: () => chain() });
  return { db: { select: () => chain(), insert: () => chain(), update: () => chain(), execute: async () => {
    // The learner's state (./learner.ts): nothing done yet.
    answer();
    if (world.who === "unsure") throw new Error("database down");
    return [{ all: { rows: null, passes: null, days: null, projects: 0, prefs: null, place: world.who === "outside" ? null : { completed: false }, serial: null, pro: { granted: world.who === "paid" } } }];
  } } };
});
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => (world.who === "guest" ? null : { id: "u", name: "U", role: "student", roles: [] }), sessionCheckFailed: async () => false, requireUser: async () => ({ id: "u" }) }));
vi.mock("@/lib/edge", async (real) => ({ ...(await real<object>()), rateLimited: async () => false }));
vi.mock("@/lib/ict/bank", () => ({ ictBank: async () => ({ subjectId: "s", chapters: {} }), ictPapers: async () => [] }));
/** What the question bank has, as in the file the pages read (./tests-file.ts). */
const TESTS = { v: 1, chapters: { 1: { questions: 50, board: 9 } }, papers: [{ id: "p", slug: "hsc-ict-board-x-2019", title: "P", minutes: 25, questions: 25, group: "board" }] };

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
/** Every address of a page: its own list, or, for pages that are made when first opened, all there are by the course's index. */
function addresses(k: KitContent, place: string, own: Record<string, string>[]): Record<string, string>[] {
  const names = [...place.matchAll(/\[(\w+)\]/g)].map((m) => m[1]);
  const listed = own.filter((p) => p.lang === "bn" && names.every((n) => n in p));
  if (listed.length) return listed;
  const all: Record<string, Record<string, string>[]> = {
    "": [{}],
    chapter: writtenUnits(k).map((u) => ({ chapter: u.slug })),
    "chapter,lesson": allLessons(k).map((x) => ({ chapter: x.chapter.slug, lesson: x.lesson.slug })),
    set: slugs(k).map((s) => ({ set: s.slug })),
    lab: (k.labs?.map((l) => l.id) ?? k.homeLabs).map((lab) => ({ lab })),
    key: k.challenges.map((c) => ({ key: c.key })),
  };
  const found = all[names.join(",")];
  if (!found?.length) throw new Error(`${k.kit.id}: say here which addresses ${place} has`);
  return found.map((p) => ({ lang: "bn", ...p }));
}
/** The sets with an address of their own. Questions in parts, and those kept for a check or a model test open in the exam hall only (papers.db.test.ts). */
const slugs = (k: KitContent) => k.sets?.items.filter((i) => !hallOnly(i)).flatMap(practiceRows) ?? [];
const keptSets = (k: KitContent) => k.sets?.items.flatMap((i) => (hallOnly(i) ? i.rows : i.rows.filter((r) => r.use))) ?? [];
async function pagesOf(kit: Kit, k: KitContent) {
  const files = globSync(`src/app/?lang?/(learn)${kit.path}/**/page.tsx`);
  const all = await Promise.all(files.map(async (f) => ({ place: placeOf(kit, f), page: (await at(f)) as PageFile })));
  // Pages without a list of addresses are made for one person, from their own things (the runner's own test, projects, progress).
  return all.filter((x) => x.page.generateStaticParams).map((x) => ({ ...x, params: addresses(k, x.place, x.page.generateStaticParams!()) }));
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
  const sets = slugs(k);
  return {
    lessons: allLessons(k).map((x) => `lesson:${x.key}`),
    sets: sets.filter((s) => s.n > 2).map((s) => `set:${s.slug}`),
    freeSets: sets.filter((s) => s.n <= 2).map((s) => `set:${s.slug}`),
    units: k.units.flatMap((u) => [...(u.lessons.length ? [`check:${u.n}`] : []), ...(u.cq ? [`cq:${u.n}`] : []), ...(u.short ? [`short:${u.n}`] : [])]),
    challenges: (pages.find((p) => p.place === "challenges/[key]")?.params ?? []).map((p) => `challenge:${p.key}`),
  };
}
/** What anybody may see: names, aims, the first block of a lesson, a challenge's task. */
async function open(k: KitContent, pages: Pages) {
  const out = await sentBy(k.labels("bn") as unknown as ReactNode);
  for (const s of slugs(k)) {
    out.add(s.title);
    if (s.n <= 2) for (const t of await textsOf(k, `set:${s.slug}`)) out.add(t);
  }
  for (const u of k.units) {
    await sentBy({ ...u, lessons: null } as unknown as ReactNode, out);
    for (const l of u.lessons) {
      const text = await k.lesson(lessonKeyIn(k.kit, u, l));
      await sentBy({ ...l, objectives: text.objectives } as unknown as ReactNode, out);
      const { Blocks } = await import("@/components/course-kit/blocks");
      await sentBy(Blocks({ blocks: text.blocks.slice(0, 1), locale: "bn", L: k.labels("bn"), lesson: lessonKeyIn(k.kit, u, l) }) as ReactNode, out);
    }
  }
  // A challenge's task is its page's description; its tests, hints and answer are not.
  for (const p of pages.filter((x) => x.place === "challenges/[key]")) for (const q of p.params) await sentBy((await p.page.generateMetadata!({ params: Promise.resolve(q) })) as ReactNode, out);
  for (const p of pages.filter((x) => PAGE_DOORS[x.place] === "all")) for (const q of p.params) for (const s of await make(p, q)) out.add(s);
  return out;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  Object.assign(world, { down: false, filesDown: false, who: "guest", queries: 0, read: [] });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const send = (body: unknown) => new Request("https://nirdeshona.com/api", { method: "POST", headers: { origin: "https://nirdeshona.com", host: "nirdeshona.com", "content-type": "application/json" }, body: JSON.stringify(body) });

/** One good request for every API that asks the gate, on something Pro. A new one without a line here fails. */
const TRY: Partial<Record<ApiDoor, (k: KitContent) => unknown>> = {
  "progress POST": (k) => ({ lesson: allLessons(k)[0].key, done: true }),
  "terms GET": () => null,
  "papers POST": (k) => {
    const unit = writtenUnits(k).find((u) => checkRounds(k, u.n));
    // A course without such checks: a friend's questions, one of them past the free ones.
    return unit ? { check: unit.n, timed: true } : { same: [k.sets!.items[0].rows[2].slug], minutes: null, show: "end" };
  },
  "sprint POST": () => ({ n: 10 }),
  "test POST": () => ({ kind: "model", locale: "bn" }),
  "challenge POST": () => ({ key: "hello-world", code: "x" }),
  "projects POST": () => ({ title: "t", kind: "c", files: [{ name: "main.c", code: "x" }] }),
  "projects/[id] PATCH": () => ({ title: "t" }),
  "projects/[id]/share POST": () => ({}),
};

for (const kit of KIT_LIST)
  describe(kit.slug, async () => {
    const k = await kitContent(kit.id);
    const pages = await pagesOf(kit, k);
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

    it("a free course: the demo lessons are in their pages, the rest comes after enrolling", async () => {
      set(k, "free");
      const page = pages.find((x) => x.place === "[chapter]/[lesson]")!;
      const texts = await Promise.all(parts.lessons.map((name) => textsOf(k, name)));
      const seen = await open(k, pages);
      for (const s of [...texts[0], ...texts[1]]) seen.add(s);
      for (const [i, { chapter, lesson }] of allLessons(k).entries()) {
        const sent = await make(page, { lang: "bn", chapter: chapter.slug, lesson: lesson.slug });
        if (i < 2) for (const s of texts[i]) expect(sent.has(s), `${lesson.slug}: ${s.slice(0, 60)}`).toBe(true);
        else expect(texts[i].filter((s) => !seen.has(s) && sent.has(s)), lesson.slug).toEqual([]);
      }
      for (const name of [parts.lessons[2], ...locked.slice(parts.lessons.length, parts.lessons.length + 2)]) {
        for (const who of ["guest", "outside"] as const) {
          world.who = who;
          expect(await loadProPart("bn", kit.id, name), name).toBeNull();
        }
        world.who = "free";
        const got = await loadProPart("bn", kit.id, name);
        expect(got && got !== "later", name).toBe(true);
      }
    });

    it("the files can't be read: a page that may hold something Pro is not made", async () => {
      set(k, "pro");
      world.filesDown = true;
      for (const p of pages.filter((x) => PAGE_DOORS[x.place] === "gate" && x.place !== "tests")) expect(await make(p, p.params[0]).catch((e: Error) => e), p.place).toBeInstanceOf(Error);
    });

    it("no page of the course asks the database, so its outage changes nothing", async () => {
      set(k, "pro");
      world.down = true;
      for (const p of pages) {
        for (const lang of ["bn", "en"]) {
          world.queries = 0;
          const sent = await make(p, { ...p.params[p.params.length - 1], lang }).catch((e: Error) => { if (e.message === "moved") return new Set(["moved"]); throw e; });
          expect(sent.size, p.place).toBeGreaterThan(0);
          expect(world.queries, `${p.place} asks the database`).toBe(0);
        }
      }
    });

    it("the player around the pages (header, sidebar, bars) asks the database nothing either", async () => {
      set(k, "pro");
      world.down = true;
      const [file] = globSync(`src/app/?lang?/(learn)${kit.path}/layout.tsx`);
      const { default: Layout } = (await at(file)) as { default: (p: { children: ReactNode; params: Promise<object> }) => Promise<ReactNode> };
      for (const lang of ["bn", "en"]) {
        world.queries = 0;
        expect((await sentBy(await Layout({ children: null, params: Promise.resolve({ lang }) }))).size).toBeGreaterThan(20);
        expect(world.queries).toBe(0);
      }
    });

    it("an address that isn't in the index is not found, without reading any text", async () => {
      set(k, "free");
      const n = writtenUnits(k)[0].slug;
      for (const [place, q] of [["[chapter]", { chapter: "no-such" }], ["[chapter]/test", { chapter: "no-such" }], ["[chapter]/[lesson]", { chapter: n, lesson: "no-such" }], ["tests/[set]", { set: "verbs-99" }], ["challenges/[key]", { key: "no-such" }], ["lab/[lab]", { lab: "no-such" }]] as const) {
        const p = pages.find((x) => x.place === place);
        if (!p) continue;
        world.read = [];
        await expect(make(p, { lang: "bn", ...q }), place).rejects.toThrow("not found");
        expect(world.read.filter((f) => /\/(lesson|checks|set|answers|bank|board|challenge)\//.test(f))).toEqual([]);
      }
    });

    it.skipIf(!slugs(k).length)("making the page of a set never opens the file with its answers", async () => {
      const p = pages.find((x) => x.place === "tests/[set]")!;
      for (const access of ["free", "pro"] as const) {
        set(k, access);
        world.read = [];
        for (const q of p.params) await make(p, q);
        expect(world.read.some((f) => f.includes("/set/"))).toBe(true);
        expect(world.read.filter((f) => f.includes("/answers/"))).toEqual([]);
      }
    });

    it.skipIf(!k.sets)("a question kept for a check or a model test has no page, no part and no marking of its own", async () => {
      set(k, "free");
      world.who = "paid";
      const page = pages.find((x) => x.place === "tests/[set]");
      const { POST } = await import("@/app/api/course/[kit]/sets/route");
      expect(keptSets(k).length).toBeGreaterThan(0);
      for (const r of keptSets(k)) {
        if (page) await expect(make(page, { lang: "bn", set: r.slug }), r.slug).rejects.toThrow("not found");
        expect(await partOf(k, `set:${r.slug}`)).toBeNull();
      }
      expect((await POST(send({ set: keptSets(k)[0].slug, given: [] }), ctx)).status).toBe(404);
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
      world.filesDown = true;
      for (const who of ["free", "paid"] as const) expect(await ask(who, locked[0]).catch(() => "later")).toBe("later");
    });

    it("every API that asks the gate", async () => {
      set(k, "pro");
      expect(gated.map((c) => c.door).filter((d) => !TRY[d])).toEqual([]);
      const secret = new Set((await textsOf(k, parts.lessons[0])).filter((s) => s.length > 40));
      for (const { door, call } of gated) {
        const go = async (who: Who, down = false) => {
          Object.assign(world, { who, filesDown: down });
          forget();
          const r = await call(send(TRY[door]!(k)), ctx).catch(() => new Response(null, { status: 500 }));
          world.filesDown = false;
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
        set(k, "free");
        const out = await go("outside");
        expect([out.status, await out.json()], `${door} not enrolled`).toEqual([403, { error: "enrol" }]);
        set(k, "pro");
        const no = await go("free");
        expect([no.status, await no.json()], `${door} free member`).toEqual([402, { error: "pro" }]);
        expect((await go("unsure")).status, `${door} plan can't be read`).toBe(503);
        expect((await go("paid", true)).status, `${door} files down`).toBe(503);
        expect([402, 503], `${door} bought`).not.toContain((await go("paid")).status);
      }
    });

    const sets = callers.find((c) => c.door === "sets POST");
    it.skipIf(!k.sets || !sets)("practice sets: a Pro one gives nothing back, not even for an empty paper", async () => {
      const list = slugs(k);
      const hand = async (slug: string, given: string[] = []) => {
        const r = await sets!.call(send({ set: slug, given }), ctx);
        return { status: r.status, body: (await r.json()) as object, cache: r.headers.get("cache-control") };
      };
      set(k, "pro");
      for (const s of list) {
        for (const who of ["guest", "free"] as const) {
          world.who = who;
          const r = await hand(s.slug);
          if (s.n <= 2) expect(r.status, `${s.slug} is one of the free ones`).toBe(who === "free" ? 200 : 403);
          else expect([r.status, r.body], s.slug).toEqual([402, { error: "pro" }]);
        }
        world.who = "paid";
        const r = await hand(s.slug, ["x"]);
        expect([r.status, r.cache], s.slug).toEqual([200, "private, no-store"]);
      }
      const shut = list.find((s) => s.n > 2)!.slug;
      world.who = "unsure";
      expect(await hand(shut)).toMatchObject({ status: 503, body: { error: "unavailable" } });
      Object.assign(world, { who: "guest", filesDown: true });
      forget();
      expect(await hand(list[0].slug)).toMatchObject({ status: 503, body: { error: "unavailable" } });
      world.filesDown = false;
      // A mixed course whose tests are free, and a free course: all open. The number of free ones is the course's own.
      for (const access of ["mixed", "free"] as const) {
        set(k, access);
        world.who = "guest";
        expect(await hand(shut)).toMatchObject({ status: 403, body: { error: "enrol" } });
        world.who = "free";
        expect((await hand(shut)).status).toBe(200);
      }
      set(k, "pro");
      world.kit!.course.freeSets = 0;
      forget();
      expect((await hand(list[0].slug)).status).toBe(402);
    });
  });
