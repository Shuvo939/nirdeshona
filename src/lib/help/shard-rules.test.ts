import { describe, expect, it } from "vitest";

import { answerItem, choose, FIRST_BYTES, pack, shardOf, type Manifest, type Reader, type ShardAnswer } from "./shard-rules";

const place = (v: Partial<Parameters<typeof shardOf>[0]>) => shardOf({ kind: "exam", locale: "bn", access: "all", level: null, subject: null, topics: [], ...v });
const groups = (names: string[], bytes = 5000): Manifest["groups"] => Object.fromEntries(names.map((g) => [g, [[`h:${g}`, bytes]]]));
const ALL = groups(["core", "any/any", "any/physics", "any/history", "any/gk", "any/math", "ssc/any", "ssc/bangla", "ssc/physics", "ssc/history", "ssc/math", "hsc/any", "hsc/physics", "hsc/ict", "hsc/history", "job/gk", "job/math", "admission/physics"]);
const load = (r: Partial<Reader>, g = ALL) => {
  const w = choose({ groups: g }, { level: null, group: null, ...r });
  return { first: w.first.map((h) => h.slice(2)), later: w.later.map((h) => h.slice(2)), all: [...w.first, ...w.later].map((h) => h.slice(2)) };
};

describe("which file a thing goes into", () => {
  it("goes by class and subject, papers together, and by its words when nothing is said", () => {
    expect(place({ level: "class-9", subject: "physics" })).toBe("bn/ssc/physics");
    expect(place({ level: "hsc", subject: "physics2" })).toBe("bn/hsc/physics");
    expect(place({ level: "class-8", subject: "math" })).toBe("bn/class-8/math");
    expect(place({ topics: ["sub:biology", "w:কোষ"] })).toBe("bn/any/biology");
    expect(place({ topics: ["sub:biology", "sub:physics"] })).toBe("bn/any/any");
  });
  it("leaves out what is paid, for members, live or written by members", () => {
    for (const access of ["member", "pro", "course:1"]) expect(place({ access })).toBe("");
    for (const kind of ["post", "quote", "plan", "credit-pack"]) expect(place({ kind })).toBe("");
  });
  it("keeps what an editor wrote always at hand", () => expect(place({ kind: "learned", core: true, subject: "physics" })).toBe("bn/core"));
});

describe("files of a group", () => {
  const answer = (i: number, p?: string): ShardAnswer => ({ i: String(i), q: `প্রশ্ন ${i}`, k: [`n:${i}`], v: ["x".repeat(900)], ...(p && { p }) });
  it("is one file while small, whatever the order things come in", () => {
    const items = [1, 2, 3].map((i) => answerItem(answer(i)));
    const a = pack("bn/hsc/ict", items);
    expect(a.length).toBe(1);
    expect(JSON.stringify(a)).toBe(JSON.stringify(pack("bn/hsc/ict", [...items].reverse())));
  });
  it("splits by chapter when big, and one new answer changes one file", () => {
    const items = Array.from({ length: 600 }, (_, i) => answerItem(answer(i, `ch${i % 3}`)));
    const a = pack("bn/hsc/ict", items).map((f) => JSON.stringify(f));
    const b = pack("bn/hsc/ict", [...items, answerItem(answer(9999, "ch1"))]).map((f) => JSON.stringify(f));
    expect(a.length).toBeGreaterThan(3);
    expect(new Set(a.map((f) => JSON.parse(f).chapter))).toEqual(new Set(["ch0", "ch1", "ch2"]));
    expect(b.filter((f) => !a.includes(f)).length).toBe(1);
  });
});

describe("which files a phone loads", () => {
  const people = {
    ssc: load({ level: "class-10", group: "humanities" }),
    hsc: load({ level: "hsc", group: "science" }),
    job: load({ level: "bcs" }),
    fresh: load({}),
  };
  it("differs for four people, and never has another class's subjects", () => {
    expect(new Set(Object.values(people).map((p) => p.all.join())).size).toBe(4);
    expect(people.ssc.all.some((g) => g.startsWith("hsc/") || g.endsWith("/physics"))).toBe(false);
    expect(people.ssc.all).toEqual(expect.arrayContaining(["core", "ssc/history", "ssc/math", "ssc/bangla"]));
    expect(people.hsc.all).toEqual(expect.arrayContaining(["hsc/physics", "hsc/ict"]));
    expect(people.hsc.all).not.toContain("hsc/history");
    expect(people.job.all.some((g) => /^(ssc|hsc|admission)\//.test(g))).toBe(false);
    expect(people.fresh.all).toEqual(["core", "any/any"]);
  });
  it("follows the page, weak chapters and what a guest read lately", () => {
    expect(load({ page: { level: "hsc", subject: "ict" } }).first).toContain("hsc/ict");
    expect(load({ lately: [{ subject: "physics" }] }).all).toContain("any/physics");
    const big = groups(["core", "hsc/any", "hsc/physics", "hsc/ict"], 30_000);
    expect(load({ level: "hsc", group: "science", weak: [{ level: "hsc", subject: "physics" }] }, big).first).toEqual(["core", "hsc/physics"]);
  });
  it("loads a weak chapter alone before the rest of a big subject", () => {
    const g: Manifest["groups"] = { core: [["core", 8000]], "hsc/ict": [["a", 30_000, "ch1"], ["b", 30_000, "ch2"], ["c", 30_000, "ch3"]] };
    const w = choose({ groups: g }, { level: "hsc", group: "science", weak: [{ level: "hsc", subject: "ict", chapter: "ch3" }] });
    expect(w.first.slice(0, 2)).toEqual(["core", "c"]);
    expect(w.later.length).toBeGreaterThan(0);
  });
  it("keeps the first load small, and to what is needed when saving data", () => {
    const many = groups(Array.from({ length: 40 }, (_, i) => `hsc/s${i}`).concat("core", "hsc/ict"), 9000);
    const w = choose({ groups: many }, { level: "hsc", group: null });
    expect(w.first.length * 9000).toBeLessThanOrEqual(FIRST_BYTES);
    expect(w.later.length).toBeGreaterThan(0);
    expect(choose({ groups: many }, { level: "hsc", group: null, saver: true }).later).toEqual([]);
  });
});
