import { describe, expect, it } from "vitest";

import { nextItems, PER_ASK, PER_BATCH, ROUNDS, topicOf, TOPICS } from "./fill-plan";
import { goodAsks, readVerdicts, readWritten, verdictsAsk, writeAsk } from "./fill-rules";

describe("what the store is filled with", () => {
  it("names every topic once, and has room for the aim of 3,000", () => {
    expect(new Set(TOPICS.map((t) => t.key)).size).toBe(TOPICS.length);
    expect(TOPICS.every((t) => !t.topic.includes("#") && !t.topic.includes("@") && topicOf(t.key) === t)).toBe(true);
    expect(TOPICS.length * PER_ASK * ROUNDS.length).toBeGreaterThan(10_000);
  });
  it("starts with something of every subject and a quarter from our own texts, and never asks twice", () => {
    const own = Array.from({ length: 30 }, (_, i) => `content:article:${i}@x`);
    const first = nextItems(new Set(), own);
    expect(first).toHaveLength(PER_BATCH / PER_ASK);
    expect(first.filter((i) => i.key.startsWith("content:"))).toHaveLength(10);
    const subjects = first.filter((i) => !i.key.startsWith("content:")).map((i) => i.key.split("/").slice(0, 2).join("/"));
    expect(new Set(subjects).size).toBe(subjects.length);
    const done = new Set<string>();
    let n = 0;
    for (let b = nextItems(done, own); b.length; b = nextItems(done, own)) for (const i of b) (n++, expect(done.has(`${i.key}#${i.round}`)).toBe(false), done.add(`${i.key}#${i.round}`));
    expect(n).toBe(TOPICS.length * ROUNDS.length + 30);
  });
});

describe("what is asked and how it is read", () => {
  it("keeps to the source when there is one, and says what is there already", () => {
    const a = writeAsk(TOPICS[0]!.key, 0, ["ভেক্টর কী?"], null);
    expect(a.user).toContain("- ভেক্টর কী?");
    expect(a.system).not.toContain("Use ONLY the SOURCE");
    expect(writeAsk("content:article:1@x", 0, [], { title: "T", body: "B", path: "/p", locale: "en", level: null })).toMatchObject({ lang: "en", system: expect.stringContaining("Use ONLY the SOURCE") });
  });
  it("drops what is not whole", () => {
    const one = { q: "বেগ কী?", answer: "a", short: "b", simple: "c", detail: "d", asks: ["x", 5] };
    expect(readWritten(JSON.stringify({ items: [one, { ...one, simple: "" }, null] }))).toEqual([{ ...one, asks: ["x"] }]);
    expect(readWritten("nonsense")).toEqual([]);
    expect(goodAsks({ q: "২ এর ৫% কত?", asks: ["2 er 5% koto", "৩ এর ৫% কত?"] }, "bn")).toEqual(["2 er 5% koto"]);
  });
  it("never takes a missing or doubled verdict for a yes", () => {
    const v = readVerdicts(JSON.stringify({ items: [{ n: 1, verdict: "right", why: "" }, { n: 3, verdict: "wrong", why: "no" }, { n: 4, verdict: "right" }, { n: 4, verdict: "wrong" }, { n: 5, verdict: "yes" }] }), 5);
    expect(v.map((x) => x?.verdict ?? null)).toEqual(["right", null, "wrong", null, null]);
  });
  it("shows the checker every telling", () => {
    const { user } = verdictsAsk([{ id: "1", question: "Q", answers: ["A"], forms: { short: "S", detail: "D" }, aliases: ["q2"] }], null);
    for (const s of ["QUESTION: Q", "ANSWER: A", "SHORT: S", "DETAIL: D", "q2"]) expect(user).toContain(s);
  });
});
