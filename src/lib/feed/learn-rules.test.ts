import { describe, expect, it } from "vitest";

import { rankFeed, type RankCandidate } from "@/lib/blog/rank";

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
  it("lifts what readers like them engaged with, and says why", () => {
    const cands = [c("a", ["x"], { reactions: 3 }), c("b", ["y"])];
    const why: Record<string, { code: string }> = {};
    expect(rank(cands, { peers: { b: 40 } }, why)[0]).toBe("b");
    expect(why.b.code).toBe("peers");
  });
  it("explains a topic pick with the topic", () => {
    const why: Record<string, { code: string; topic?: string }> = {};
    rank([c("a", ["hsc"])], { profile: toProfile([{ key: "t:hsc", score: 9 }]) }, why);
    expect(why.a).toEqual({ code: "topic", topic: "hsc" });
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
  it("shows a visitor the liveliest first", () => {
    expect(rankGroups(all, {})[0].slug).toBe("jobs");
  });
});
