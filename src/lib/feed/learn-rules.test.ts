import { describe, expect, it } from "vitest";

import { blendBlog, rankFeed, scorePost, type RankCandidate } from "@/lib/blog/rank";

import { decayed, deltasFor, isThin, rankGroups, tagTopic, toProfile } from "./learn-rules";

const NOW = Date.parse("2026-12-20T12:00:00Z");
const c = (id: string, topics: string[], extra: Partial<RankCandidate> = {}): RankCandidate => ({
  id,
  categorySlug: topics[0] ?? null,
  topics,
  authorId: `w-${id}`,
  publishedAt: new Date(NOW - 86_400_000),
  views: 10,
  reactions: 1,
  comments: 0,
  saves: 0,
  ...extra,
});

describe("feed learning", () => {
  it("weighs a save above a glance and a long read above a short one", () => {
    const meta = { topics: ["hsc"], author: "u1", kind: "post" as const };
    expect(deltasFor("dwell", meta, 1000)).toEqual({});
    expect(deltasFor("dwell", meta, 20_000)["t:hsc"]).toBeGreaterThan(deltasFor("dwell", meta, 5000)["t:hsc"]);
    expect(deltasFor("save", meta)["t:hsc"]).toBeGreaterThan(deltasFor("open", meta)["t:hsc"]);
    expect(deltasFor("less", meta)["a:u1"]).toBeLessThan(0);
  });
  it("lets the main topic carry most and tags share the rest", () => {
    const d = deltasFor("like", { topics: ["ssc", "#physics", "#math"], author: null, kind: "question" });
    expect(d["t:ssc"]).toBe(3);
    expect(d["t:#physics"]).toBeCloseTo(0.75);
    expect(d["a:null"]).toBeUndefined();
  });
  it("fades by half every 45 days", () => {
    expect(decayed(8, 45)).toBeCloseTo(4);
    expect(decayed(8, 0)).toBe(8);
  });
  it("turns tags into topics", () => {
    expect(tagTopic(" #Physics Notes ")).toBe("#physics-notes");
    expect(tagTopic("  ")).toBeNull();
  });
  it("splits a profile into interests, blocked topics and muted writers", () => {
    const p = toProfile([
      { key: "t:hsc", score: 12 },
      { key: "t:bcs", score: -60 },
      { key: "a:u9", score: -1000 },
      { key: "a:u2", score: 3 },
      { key: "k:question", score: 2 },
    ]);
    expect(p.topics).toEqual({ hsc: 12 });
    expect(p.blocked).toEqual(["bcs"]);
    expect(p.muted).toEqual(["u9"]);
    expect(p.authors).toEqual({ u2: 3 });
    expect(isThin(p)).toBe(true);
  });
});

describe("ranking with what was learned", () => {
  const rank = (cands: RankCandidate[], s: Parameters<typeof rankFeed>[1], why?: Record<string, { code: string }>) => rankFeed(cands, s, { now: NOW, seed: "s", why: why as never });
  it("puts the reader's topics first, by any of a post's topics", () => {
    const cands = [c("a", ["admission"]), c("b", ["ssc", "#physics"])];
    expect(rank(cands, { profile: toProfile([{ key: "t:#physics", score: 20 }]) })[0]).toBe("b");
  });
  it("leaves out blocked topics and muted writers", () => {
    const cands = [c("a", ["bcs"]), c("b", ["hsc"]), c("m", ["hsc"])];
    const profile = toProfile([{ key: "t:bcs", score: -60 }, { key: "a:w-m", score: -1000 }]);
    expect(rank(cands, { profile })).toEqual(["b"]);
  });
  it("sinks a topic the reader said less of", () => {
    const cands = [c("a", ["hsc"], { reactions: 20 }), c("b", ["ssc"])];
    expect(rank(cands, { profile: toProfile([{ key: "t:hsc", score: -10 }, { key: "t:ssc", score: 2 }]) })[0]).toBe("b");
  });
  it("does so even when it is the first thing they ever said", () => {
    const cands = [c("a", ["hsc"], { reactions: 20 }), c("b", ["ssc"])];
    expect(rank(cands, {})[0]).toBe("a");
    expect(rank(cands, { profile: toProfile([{ key: "t:hsc", score: -10 }]) })[0]).toBe("b");
  });
  it("lifts what readers like them engaged with, and says why", () => {
    const cands = [c("a", ["x"], { reactions: 3 }), c("b", ["y"])];
    const why: Record<string, { code: string }> = {};
    expect(rank(cands, { peers: { b: 40 } }, why)[0]).toBe("b");
    expect(why.b.code).toBe("peers");
  });
  it("lifts a little what is like what they lately liked, never over what they said", () => {
    const cands = [c("a", ["x"]), c("b", ["y"])];
    expect(rank(cands, { alike: { b: 1 } })[0]).toBe("b");
    expect(rank(cands, { alike: { a: 1 } })[0]).toBe("a");
    // Real interest beats likeness; "less of this", a mute, a hidden or a read post get nothing from it.
    expect(rank(cands, { alike: { b: 1 }, profile: toProfile([{ key: "t:x", score: 20 }]) })[0]).toBe("a");
    const at = (id: string, s: Parameters<typeof scorePost>[1]) => scorePost(cands.find((k) => k.id === id)!, s, NOW, "s");
    const less = { profile: toProfile([{ key: "t:y", score: -10 }]) };
    expect(at("b", { ...less, alike: { b: 1 } })).toBe(at("b", less));
    expect(at("b", { read: { b: NOW }, alike: { b: 1 } })).toBe(at("b", { read: { b: NOW } }));
    expect(at("b", { alike: { b: 1 } }) / at("b", {})).toBeCloseTo(1.15, 5);
    expect(rank(cands, { alike: { b: 1 }, hidden: ["b"] })).toEqual(["a"]);
    expect(rank(cands, { alike: { b: 1 }, profile: toProfile([{ key: "a:w-b", score: -1000 }]) })).toEqual(["a"]);
  });
  it("explains a topic pick with the topic", () => {
    const why: Record<string, { code: string; topic?: string }> = {};
    rank([c("a", ["hsc"])], { profile: toProfile([{ key: "t:hsc", score: 9 }]) }, why);
    expect(why.a).toEqual({ code: "topic", topic: "hsc" });
  });
});

describe("words and the blog in the mixed feed", () => {
  it("puts a post about the reader's own words first, and a word in every post counts little", () => {
    const cands = [c("a", ["x"], { words: ["বাজেট"], reactions: 2 }), c("b", ["y"], { words: ["স্কলারশিপ"] }), c("d", ["z"], { words: ["বাজেট"] })];
    expect(rankFeed(cands, { profile: toProfile([{ key: "w:স্কলারশিপ", score: 8 }]) }, { now: NOW, seed: "s" })[0]).toBe("b");
  });
  it("learns words from what was read", () => {
    const d = deltasFor("read", { topics: ["hsc"], words: ["স্কলারশিপ"], author: null, kind: "article" });
    expect(d["w:স্কলারশিপ"]).toBeGreaterThan(0);
    expect(d["w:স্কলারশিপ"]).toBeLessThan(d["t:hsc"]);
  });
  const people = Array.from({ length: 20 }, (_, i) => `t:${i}`);
  const blog = Array.from({ length: 8 }, (_, i) => `b${i}`);
  const opts = { blog: (id: string) => id.startsWith("b"), fresh: () => true, seed: "s" };
  it("has a blog post after every two or three posts by people, first within the first three", () => {
    const out = blendBlog([...people, ...blog], opts);
    expect([...out].sort()).toEqual([...people, ...blog].sort());
    expect(out.slice(0, 3).some(opts.blog)).toBe(true);
    let run = 0;
    for (const id of out.slice(0, out.lastIndexOf("b7"))) expect((run = opts.blog(id) ? 0 : run + 1)).toBeLessThanOrEqual(3);
    expect(out.filter(opts.blog)).toEqual(blog);
  });
  it("doesn't bring back blog posts the reader opened", () => {
    expect(blendBlog([...people, ...blog], { ...opts, fresh: () => false })).toEqual([...people, ...blog]);
  });
});

describe("groups in a personal order", () => {
  const g = (slug: string, category: string, extra: Partial<{ memberCount: number; postCount: number; joined: boolean }> = {}) => ({ slug, category, memberCount: 5, postCount: 5, ...extra });
  const all = [g("ssc-science", "ssc"), g("hsc-general", "hsc"), g("hsc-science", "hsc"), g("jobs", "job", { memberCount: 900 })];
  it("puts joined groups first, then the member's level and stream", () => {
    const out = rankGroups([...all, g("general-chat", "general", { joined: true })], { level: "hsc", stream: "science" }).map((x) => x.slug);
    expect(out.slice(0, 3)).toEqual(["general-chat", "hsc-science", "hsc-general"]);
  });
  it("follows what the feed learned", () => {
    expect(rankGroups(all, { topics: { "ssc-science": 9 } })[0].slug).toBe("ssc-science");
  });
  it("orders both tabs, their own groups too, by each member's interests", () => {
    const list = [g("a", "hsc", { joined: true }), g("b", "hsc", { joined: true }), g("c", "hsc"), g("d", "hsc")];
    const tabs = (topics: Record<string, number>) => {
      const out = rankGroups(list, { topics });
      return [out.filter((x) => x.joined).map((x) => x.slug).join(""), out.filter((x) => !x.joined).map((x) => x.slug).join("")];
    };
    expect(tabs({ a: 9, c: 9 })).toEqual(["ab", "cd"]);
    expect(tabs({ b: 9, d: 9 })).toEqual(["ba", "dc"]);
  });
  it("shows a visitor the liveliest first", () => {
    expect(rankGroups(all, {})[0].slug).toBe("jobs");
  });
});
