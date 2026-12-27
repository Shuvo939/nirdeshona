import { describe, expect, it } from "vitest";

import { postImages, postPreview } from "./media";
import { rankFeed, type RankCandidate } from "./rank";

const NOW = Date.UTC(2026, 11, 9);
const day = (n: number) => new Date(NOW - n * 86_400_000);
const post = (id: string, o: Partial<RankCandidate> = {}): RankCandidate => ({ id, categorySlug: "career", authorId: "a", publishedAt: day(1), views: 0, reactions: 0, comments: 0, saves: 0, ...o });
const rank = (c: RankCandidate[], s = {}) => rankFeed(c, s, { now: NOW, seed: "t" });

describe("rankFeed", () => {
  it("prefers fresh posts when nothing else differs", () => {
    expect(rank([post("old", { publishedAt: day(30) }), post("new", { publishedAt: day(0) })])[0]).toBe("new");
  });
  it("lets strong engagement beat a small age gap", () => {
    expect(rank([post("quiet", { publishedAt: day(1) }), post("loved", { publishedAt: day(2), reactions: 40, comments: 15, views: 900 })])[0]).toBe("loved");
  });
  it("lifts the reader's topics", () => {
    const c = [post("c", { categorySlug: "career", publishedAt: day(1) }), post("t", { categorySlug: "technology", publishedAt: day(2) })];
    expect(rank(c, { cats: { technology: 6 } })[0]).toBe("t");
  });
  it("sinks posts already read and drops hidden ones", () => {
    const c = [post("read"), post("other", { publishedAt: day(5) }), post("gone")];
    const r = rank(c, { read: { read: NOW }, hidden: ["gone"] });
    expect(r).toEqual(["other", "read"]);
  });
  it("shows fewer of a topic the reader turned down", () => {
    const c = [post("x", { categorySlug: "career", publishedAt: day(0) }), post("y", { categorySlug: "skills", publishedAt: day(3) })];
    expect(rank(c, { less: { career: 3 } })[0]).toBe("y");
  });
  it("mixes topics instead of stacking one", () => {
    const c = [post("a1", { publishedAt: day(0) }), post("a2", { publishedAt: day(0.1) }), post("a3", { publishedAt: day(0.2) }), post("b1", { categorySlug: "skills", publishedAt: day(0.6) })];
    expect(rank(c).indexOf("b1")).toBeLessThan(3);
  });
  it("is stable for the same seed", () => {
    const c = Array.from({ length: 20 }, (_, i) => post(`p${i}`, { categorySlug: `c${i % 4}`, publishedAt: day(i % 5) }));
    expect(rank(c)).toEqual(rank(c));
  });
});

describe("post media", () => {
  it("collects cover then body images, no duplicates", () => {
    expect(postImages("a ![x](https://i/1.png) b ![y](/api/media/2.jpg \"t\") ![z](https://i/1.png)", "https://c/0.png")).toEqual(["https://c/0.png", "https://i/1.png", "/api/media/2.jpg"]);
  });
  it("makes a plain preview", () => {
    expect(postPreview("## Head\n\nSome **bold** [link](https://x).\n\n| a | b |\n|---|---|\n\n- item")).toBe("Head\n\nSome bold link.\n\n• item");
  });
  it("cuts long text at a word", () => {
    const p = postPreview("word ".repeat(400), 50);
    expect(p.endsWith("…")).toBe(true);
    expect(p.length).toBeLessThanOrEqual(51);
  });
});

describe("social ranking (Facebook-style)", () => {
  const now = Date.parse("2026-12-20T12:00:00Z");
  const base = { categorySlug: "me", views: 5, reactions: 1, comments: 0, saves: 0, publishedAt: new Date(now - 6 * 3_600_000) };
  it("puts a followed person's post above a stranger's, and both above a publisher article", () => {
    const cands = [
      { ...base, id: "article", authorId: "pub", member: false },
      { ...base, id: "stranger", authorId: "s", member: true },
      { ...base, id: "friend", authorId: "f", member: true },
    ];
    expect(rankFeed(cands, { me: "me", following: ["f"] }, { now, seed: "x" })).toEqual(["friend", "stranger", "article"]);
  });
  it("keeps the reader's own older post below others", () => {
    const cands = [
      { ...base, id: "mine", authorId: "me", member: true },
      { ...base, id: "other", authorId: "o", member: true },
    ];
    expect(rankFeed(cands, { me: "me" }, { now, seed: "x" })[0]).toBe("other");
  });
});

describe("reader's feed settings", () => {
  const now = Date.parse("2026-12-20T00:00:00Z");
  const base = { views: 10, reactions: 1, comments: 0, saves: 0, publishedAt: new Date(now - 86_400_000) };
  const a = { ...base, id: "a", categorySlug: "ssc", authorId: "u1" };
  const b = { ...base, id: "b", categorySlug: "hsc", authorId: "u2" };
  it("muted writers and read posts (when asked) are left out", () => {
    expect(rankFeed([a, b], { prefs: { muted: ["u1"] } }, { now, seed: "s" })).toEqual(["b"]);
    expect(rankFeed([a, b], { read: { a: now }, prefs: { skipRead: true } }, { now, seed: "s" })).toEqual(["b"]);
  });
  it("more / fewer topics move posts", () => {
    expect(rankFeed([a, b], { prefs: { more: ["hsc"], variety: "low" } }, { now, seed: "s" })[0]).toBe("b");
    expect(rankFeed([a, b], { prefs: { fewer: ["hsc"], variety: "low" } }, { now, seed: "s" })[0]).toBe("a");
  });
});

describe("written for the reader's level", () => {
  const g = (id: string, level: string, o: Partial<RankCandidate> = {}) => post(id, { categorySlug: `${level}-general`, authorId: id, levels: [level], member: true, ...o });
  it("brings the reader's own level up and sinks the far ones", () => {
    const c = [g("job", "job", { publishedAt: day(0) }), g("ssc", "ssc", { publishedAt: day(0) }), g("hsc", "hsc", { publishedAt: day(3) }), g("adm", "admission", { publishedAt: day(1) })];
    const r = rank(c, { level: "hsc" });
    expect(r[0]).toBe("hsc");
    expect(r.indexOf("adm")).toBeLessThan(r.indexOf("job"));
  });
  it("keeps a joined group and a followed writer from being damped", () => {
    const c = [g("a", "job", { publishedAt: day(1) }), g("b", "job", { publishedAt: day(1), authorId: "friend", categorySlug: "job-bcs" }), g("c", "job", { publishedAt: day(1), categorySlug: "job-bank" })];
    const r = rank(c, { level: "hsc", groups: ["job-bank"], following: ["friend"] });
    expect(r[2]).toBe("a");
  });
  it("changes nothing for a reader who never said their class", () => {
    const c = [g("x", "job"), g("y", "ssc", { publishedAt: day(4) })];
    expect(rank(c)).toEqual(["x", "y"]);
  });
  it("spreads one busy writer out", () => {
    const c = [...Array.from({ length: 6 }, (_, i) => post(`busy${i}`, { authorId: "one", categorySlug: `t${i}`, publishedAt: day(0.1 * i) })), ...Array.from({ length: 4 }, (_, i) => post(`o${i}`, { authorId: `w${i}`, categorySlug: `u${i}`, publishedAt: day(1 + i) }))];
    const r = rank(c).slice(0, 7).map((x) => x.startsWith("busy"));
    for (let i = 1; i < r.length; i++) expect(r[i] && r[i - 1]).toBe(false);
  });
});
