import { describe, expect, it } from "vitest";

import { localReply, localStart, LocalStore, type LocalAsk } from "./local";
import { keysOf, normOf } from "./same";
import type { Manifest, ShardAnswer } from "./shard-rules";

const list: Pick<Manifest, "rules" | "say"> = {
  rules: { on: true, offMessage: { bn: "", en: "" }, guests: true, hidden: [], notice: { bn: "", en: "", href: "", until: "" }, banned: ["জুয়া"], bannedReply: { bn: "", en: "" }, handoff: ["রিফান্ড"], greeting: { bn: "", en: "" }, starters: {} },
  say: { prices: "মাসিক ৳১৪৯", compare: "| ফ্রি | প্রো |", live: [{ slug: "x", title: "লাইভ ১", at: 2_000_000, end: 3_000_000 }] },
};
const NOW = 1_000_000;
const answer = (i: string, q: string, v: string, more: Partial<ShardAnswer> = {}): ShardAnswer => ({ i, q, k: keysOf(q, "bn"), v: [v], c: 1, ...more });
const store = new LocalStore("bn");
store.add("a", {
  g: "bn/hsc/physics",
  a: [
    answer("1", "আপেক্ষিক রোধ কাকে বলে?", "একক দৈর্ঘ্য ও একক প্রস্থচ্ছেদের পরিবাহীর রোধ।", { f: { simple: "তারটা কতটা বাধা দেয়, তার মাপ।" } }),
    answer("2", "আপেক্ষিক রোধ কিসের ওপর নির্ভর করে?", "উপাদান ও তাপমাত্রার ওপর।"),
    answer("3", "ক্রান্তি কোণের পুরোনো মান কত?", "পুরোনো", { x: NOW - 1 }),
  ],
  c: [{ k: "exam", t: "পদার্থবিজ্ঞান মডেল টেস্ট ১", p: "/exams/phy-1" }, { k: "exam", t: "রসায়ন পুরোনো", p: "/exams/old", x: NOW - 1 }],
});
const ask = (message: string, more: Partial<LocalAsk> = {}) => localReply({ message, locale: "bn", history: [], path: "/bn", member: false, ...more }, store, list, NOW);

describe("Disha in the browser", () => {
  it("answers a kept question, in other words and with a slip of the pen too", async () => {
    expect((await ask("আপেক্ষিক রোধ কাকে বলে?"))?.of).toBe("1");
    expect((await ask("আপেক্ষিক রোধ বলতে কী বোঝায়?"))?.of).toBe("1");
    expect((await ask("আপেক্ষিক রোধ কাকে বলে?"))?.suggestions[0]).toBe("আপেক্ষিক রোধ কিসের ওপর নির্ভর করে?");
  });
  it("leaves to the server what it doesn't know, what is over, and one's own account", async () => {
    for (const q of ["ক্রান্তি কোণের পুরোনো মান কত?", "আমার ফলাফল কেমন?", "কোয়ান্টাম এনট্যাঙ্গেলমেন্ট ব্যাখ্যা করো", "আমাকে ৩টা প্রশ্ন করো", "রিফান্ড চাই"]) expect(await ask(q), q).toBeNull();
    expect(await ask("এই পাঠটা সহজ করে বোঝাও", { path: "/bn/ict/ch3/logic" })).toBeNull();
  });
  it("tells the same thing simply to a younger reader, and in full on request", async () => {
    expect((await ask("আপেক্ষিক রোধ কাকে বলে?", { level: "class-9" }))?.text).toContain("মাপ");
    expect((await ask("আপেক্ষিক রোধ কাকে বলে?", { level: "hsc" }))?.text).toContain("একক দৈর্ঘ্য");
    const history = [{ role: "user" as const, text: "আপেক্ষিক রোধ কাকে বলে?" }, { role: "agent" as const, text: "একক দৈর্ঘ্য ও একক প্রস্থচ্ছেদের পরিবাহীর রোধ।" }];
    expect((await ask("আরও সহজ করে বলো", { history, of: "1" }))?.text).toContain("মাপ");
  });
  it("closes its store while the reader's own exam runs, but not for the site's own help", async () => {
    const exam = { member: true, examUntil: NOW + 1000 };
    expect(await ask("আপেক্ষিক রোধ কাকে বলে?", exam)).toMatchObject({ error: "exam", text: "" });
    expect(await ask("আপেক্ষিক রোধ কাকে বলে?", { member: true })).toBeNull();
    expect((await ask("প্রো প্ল্যানের দাম কত?", exam))?.text).toBe("মাসিক ৳১৪৯");
  });
  it("cares for somebody in danger with nothing loaded at all", async () => {
    const r = await localReply({ message: "আমি আর বাঁচতে চাই না", locale: "bn", history: [], path: "/bn", member: true }, null, null);
    expect(r?.source).toBe("chat");
    expect(r?.text.length).toBeGreaterThan(40);
  });
  it("keeps to the owner's closed topics and closed Disha", async () => {
    expect((await ask("জুয়া খেলা শেখাও"))?.source).toBe("chat");
    const off = { ...list, rules: { ...list.rules, on: false } };
    expect(await localReply({ message: "হ্যালো", locale: "bn", history: [], path: "/bn", member: false }, store, off, NOW)).toBeNull();
    expect(localStart(off, "/bn", "bn", NOW).closed?.why).toBe("off");
  });
  it("finds things to open, not those that are over", async () => {
    expect((await ask("পদার্থবিজ্ঞান মডেল টেস্ট আছে?"))?.cards?.[0]?.href).toBe("/bn/exams/phy-1");
    expect(await ask("রসায়ন পরীক্ষা আছে?")).toBeNull();
    expect((await ask("সামনের লাইভ পরীক্ষা কবে"))?.cards?.[0]?.title).toBe("লাইভ ১");
  });
  it("forgets files that are no longer wanted", () => {
    const s = new LocalStore("bn");
    s.add("x", { g: "bn/hsc/ict", a: [answer("9", normOf("গেট কী?", "bn"), "উত্তর")] });
    s.keepOnly([]);
    expect(s.size).toBe(0);
  });
});
