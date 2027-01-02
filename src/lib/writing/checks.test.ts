import { describe, expect, it } from "vitest";

import { checksPrompt, plainChecks, readSet, setKey, type Asked } from "./checks";

const ask = (o: Partial<Asked> = {}): Asked => ({ question: "সালোকসংশ্লেষণ কী? উদাহরণ দাও।", parts: [{ label: "", marks: 3 }], level: "ssc", ...o });
const check = (marks: number, o: object = {}) => ({ part: 0, text: "একটি সঠিক উদাহরণ দিয়েছে", marks, partialWhen: "", accept: [], reject: [], ...o });
const set = (checks: object[], sample = "উদ্ভিদ সূর্যের আলোয় নিজের খাদ্য তৈরি করে") => JSON.stringify({ checks, sample });
const codes = (text: string, a = ask()) => {
  const r = readSet(text, a);
  return r.ok ? [] : r.problems.map((p) => p.code);
};

describe("checks made for a practice question", () => {
  it("are asked for from the question alone", () => {
    const p = checksPrompt(ask());
    expect(p.user).toContain("সালোকসংশ্লেষণ");
    expect(p.user).not.toMatch(/ANSWER/);
    expect(p.system).toContain("Nobody has answered it yet");
    expect(checksPrompt(ask({ key: "মডেল" })).user).toContain("MODEL ANSWER:\nমডেল");
  });
  it("must add up to the marks, in sizes that are allowed", () => {
    expect(codes(set([check(1), check(1), check(0.5), check(0.5)]))).toEqual([]);
    expect(codes(set([check(1), check(1)]))).toEqual(["marks"]);
    expect(codes(set([check(3)]))).toEqual(["size"]);
    expect(codes(set([check(0.3), check(0.7), check(1), check(1)]))).toEqual(["size", "size"]);
    expect(codes(set([check(2), check(2), check(2)]), ask({ parts: [{ label: "", marks: 6 }] }))).toEqual([]);
    expect(codes(set([check(1), check(1), check(1)], ""))).toEqual(["sample"]);
    expect(codes(set([check(1), check(1), check(1)], ""), ask({ key: "মডেল" }))).toEqual([]);
    expect(codes("no")).toEqual(["unreadable"]);
    expect(codes(set([check(1, { text: "" })]))).toEqual(["check"]);
  });
  it("get ids of their own, and half marks only from one mark up", () => {
    const r = readSet(set([check(1, { part: 1, partialWhen: "অর্ধেক হলে" }), check(0.5, { partialWhen: "x" }), check(0.5), check(1, { part: 1 })]), ask({ parts: [{ label: "ক", marks: 1 }, { label: "খ", marks: 2 }] }));
    expect(r.ok && r.value.checks.map((c) => [c.id, c.part, c.partialWhen])).toEqual([["p1a", 0, null], ["p1b", 0, null], ["p2a", 1, "অর্ধেক হলে"], ["p2b", 1, null]]);
    expect(codes(set([check(1, { part: 5 })]), ask({ parts: [{ label: "ক", marks: 1 }, { label: "খ", marks: 2 }] }))).toEqual(["check"]);
  });
  it("belong to the question, its marks and level; spaces don't matter, signs do", async () => {
    const k = await setKey(ask());
    expect(await setKey(ask({ question: "  সালোকসংশ্লেষণ কী?\n উদাহরণ  দাও। " }))).toBe(k);
    for (const o of [{ question: "সালোকসংশ্লেষণ কী! উদাহরণ দাও।" }, { level: "hsc" }, { parts: [{ label: "", marks: 4 }] }, { key: "মডেল" }]) expect(await setKey(ask(o))).not.toBe(k);
  });
  it("plain ones serve an opinion", () => {
    const list = plainChecks([{ marks: 1 }, { marks: 4 }], "bn");
    expect(list).toHaveLength(6);
    expect(new Set(list.map((c) => c.id)).size).toBe(6);
  });
});
