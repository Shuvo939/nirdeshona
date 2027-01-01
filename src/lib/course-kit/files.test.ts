import { existsSync, globSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { build } from "../../../scripts/courses/build";
import { filesOf } from "../../../scripts/content/ledger";
import { pack } from "../../../scripts/courses/pack";
import { SOURCES, written } from "../../../scripts/courses/sources";
import { isKitPage, KIT_PATHS, laterPage } from "../edge/kit-pages.mjs";

import { kitContent } from "./all";
import { changedPages, lessonPages } from "./changed";
import { allLessons } from "./content";
import { COURSE_DIR, readFile } from "./files";
import { fileName, FORMAT, pointerName, unwrap, wrap, type Index } from "./format";
import { KIT_LIST, KITS, type KitId } from "./kit";

vi.mock("server-only", () => ({}));

/* The texts of a course as files: nothing lost, nothing open that shouldn't be, nothing of them in the code. */
const kits = Object.keys(SOURCES) as KitId[];
const json = (x: unknown) => JSON.parse(JSON.stringify(x));

describe.each(kits)("the files of %s", (id) => {
  const source = SOURCES[id]!();
  const own = written(source);

  it("are this repository's texts, every lesson, check, written question and set", async () => {
    const c = await kitContent(id);
    expect(c.units).toEqual(json(own.units));
    for (const { key } of allLessons(own)) {
      expect(await c.lesson(key), key).toEqual(json(await own.lesson(key)));
      expect(await c.checks(key), key).toEqual(json(await own.checks(key)));
      expect(await c.board(key), key).toEqual(json(await own.board(key)));
    }
    for (const u of own.units) expect(await c.bank(u.n)).toEqual(json(await own.bank(u.n)));
    expect(c.challenges).toEqual(json(own.challenges));
    for (const { key } of own.challenges) expect(await c.challenge(key), key).toEqual(json(await own.challenge(key)));
    expect(await c.sheet()).toEqual(json(await own.sheet()));
    expect((await c.entries()).map((e) => [e.id, e.title, e.path, e.heads, e.text.title, e.text.heads])).toEqual((await own.entries()).map((e) => [e.id, e.title, e.path, e.heads, e.text.title, e.text.heads]));
    expect(c.sets?.items.flatMap((i) => i.rows.map((r) => r.slug)) ?? []).toEqual(source.items.flatMap((i) => i.sets.map((s) => s.slug)));
    for (const s of source.items.flatMap((i) => i.sets)) expect(await c.sets!.paper(s.slug), s.slug).toEqual(json(s.paper));
  });

  it("a paper names no answer; the index and the list carry neither texts nor hashes further", async () => {
    const c = await kitContent(id);
    for (const i of c.sets?.items ?? []) for (const r of i.rows) expect(Object.keys(r).filter((k) => k !== "use" && k !== "unit").sort(), r.slug).toEqual(["key", "level", "n", "slug", "title"]);
    expect(JSON.stringify(c.units)).not.toMatch(/"(text|q|bank|past)":/);
    // A challenge in the list is its task, not its tests, hints or answer.
    for (const x of c.challenges) expect(Object.keys(x).sort(), x.key).toEqual(["chapter", "key", "lang", "level", "md", "title"]);
  });

  it("the same texts give the same names, a changed one another", async () => {
    const [a, b] = await Promise.all([pack(source), pack(SOURCES[id]!())]);
    expect(b.index).toBe(a.index);
    const at = source.units.findIndex((u) => u.lessons.length);
    const l = source.units[at].lessons[0];
    const other = await pack({ ...source, units: source.units.with(at, { ...source.units[at], lessons: [{ ...l, objectives: [...l.objectives, "x"] }, ...source.units[at].lessons.slice(1)] }) });
    // The lesson, the search and the index: nothing else is new.
    expect([...other.files.keys()].filter((f) => !a.files.has(f)).map((f) => f.split("/")[1]).sort()).toEqual(["index", "lesson", "search"]);
  });

  it("only the pages that show a change are made again", async () => {
    const kit = KITS[id];
    const { files, index } = await pack(source);
    const was = (JSON.parse(files.get(fileName(id, "index", "all", index))!) as { data: Index }).data;
    const edit = (f: (x: Index) => void) => {
      const x = structuredClone(was);
      f(x);
      return changedPages(kit, was, x);
    };
    const u = was.units.find((x) => x.lessons.length > 1)!;
    const at = was.units.indexOf(u);
    const page = `${kit.path}/${u.slug}/${u.lessons[1].slug}`;
    expect(edit(() => {})).toEqual([]);
    expect(edit((x) => void (x.units[at].lessons[1].text = "new"))).toEqual([page]);
    expect(edit((x) => void (x.units[at].lessons[1].q = "new"))).toEqual([page, `${kit.path}/${u.slug}/test`]);
    expect(edit((x) => void (x.units[at].lessons[1].past = "new"))).toEqual([page]);
    if (was.challenges) expect(edit((x) => void (x.challenges![0].file = "new"))).toEqual([`${kit.path}/challenges/${was.challenges[0].key}`]);
    expect(edit((x) => void (x.units[at].lessons[1].title = "new"))).toBe("all");
    expect(edit((x) => void x.units[at].lessons.reverse())).toBe("all");
    if (was.items.length) {
      expect(edit((x) => void (x.items[0].rows[0].paper = "new"))).toEqual(was.items[0].parts ? [] : [`${kit.path}/tests/${was.items[0].rows[0].slug}`]);
      // Answers are in no page.
      expect(edit((x) => void (x.items[0].rows[0].answers = "new"))).toEqual([]);
    }
  });
});

describe("a file that isn't what was asked for", () => {
  it("is an error, never shown", () => {
    const good = wrap("lesson", "m1/a", { blocks: [] });
    expect(unwrap("x", good, "lesson", "m1/a")).toEqual({ blocks: [] });
    expect(() => unwrap("x", null, "lesson", "m1/a")).toThrow("missing");
    expect(() => unwrap("x", good.replace(`"v":${FORMAT}`, `"v":${FORMAT + 1}`), "lesson", "m1/a")).toThrow("format");
    expect(() => unwrap("x", good, "lesson", "m1/b")).toThrow("expected");
    expect(() => unwrap("x", good, "checks", "m1/a")).toThrow("expected");
    expect(() => unwrap("x", good.slice(0, 20), "lesson", "m1/a")).toThrow();
  });
});

describe("the site's own code", () => {
  it("imports no course's texts: they are files", () => {
    const own = /^src\/lib\/(?:eng[12]|ict)\/(?:content\/|source\.ts|course-rows\.ts)/;
    const app = globSync("src/{app,components,lib}/**/*.{ts,tsx}").map((f) => f.replaceAll("\\", "/")).filter((f) => !/\.test\.tsx?$/.test(f) && !own.test(f));
    // Any import that ends in a course's texts, however it is written.
    const texts = app.filter((f) => [...readFileSync(f, "utf8").matchAll(/(?:from|import\()\s*"([^"]+)"/g)].some(([, from]) => {
      const to = from.startsWith("@/") ? `src/${from.slice(2)}` : from.startsWith(".") ? posix.join(posix.dirname(f), from) : "";
      return own.test(`${to}/`) || own.test(`${to}.ts`);
    }));
    expect(texts).toEqual([]);
    // Also not by way of something else.
    expect(filesOf(["src/lib/course-kit/all.ts", "src/components/course-kit/parts.tsx", ...KIT_LIST.flatMap((k) => globSync(`src/app/?lang?/(learn)${k.path}/**/page.tsx`))]).filter((f) => own.test(f))).toEqual([]);
  });
});

describe("the edge", () => {
  it("knows the players' addresses", () => {
    expect(KIT_PATHS).toEqual(KIT_LIST.map((k) => k.path));
    for (const p of ["/bn/ict", "/en/english-2nd/articles", "/bn/ict/a/b"]) expect(isKitPage(p), p).toBe(true);
    for (const p of ["/bn/ict-club", "/bn/courses/hsc-ict", "/bn", "/api/ict/me"]) expect(isKitPage(p), p).toBe(false);
  });
  it("says 'a little later' in the reader's language and is never kept", async () => {
    for (const [path, text] of [["/bn/ict/x", "একটু পরে চেষ্টা করো"], ["/en/ict/x", "Try again in a moment"]]) {
      const r = laterPage(path);
      expect([r.status, r.headers.get("cache-control")]).toEqual([503, "no-store"]);
      expect(await r.text()).toContain(text);
    }
  });
});

describe("lessonPages", () => {
  it("the lesson, its unit and the unit's check", () => {
    expect(lessonPages(KITS.eng2, "m5/base-form")).toEqual(["/english-2nd/right-form-of-verbs/base-form", "/english-2nd/right-form-of-verbs", "/english-2nd/right-form-of-verbs/test"]);
    expect(lessonPages(KITS.eng2, "ch1/x")).toEqual([]);
  });
});

describe("where files are read", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("not on the Worker: the folder; a missing file is null", async () => {
    expect(existsSync(COURSE_DIR)).toBe(true);
    expect(await readFile("eng2/no-such.json")).toBeNull();
    expect(JSON.parse((await readFile(pointerName("eng2")))!)).toMatchObject({ v: FORMAT });
  });
  it("on the Worker: only the bucket; no bucket is an error, not an empty course", async () => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    await expect(readFile(pointerName("eng2"))).rejects.toThrow("private bucket");
  });
  it("the build script is what makes the folder", () => expect(typeof build).toBe("function"));
});
