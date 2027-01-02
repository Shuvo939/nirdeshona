import { describe, expect, it } from "vitest";

import { isStuckKey, signalOf } from "./chat-signals";

const at = (message: string, o: { path?: string; before?: string; job?: Parameters<typeof signalOf>[0]["job"] } = {}) => signalOf({ message, path: o.path ?? "/bn", before: o.before, job: o.job });

describe("what a question says about somebody's studies", () => {
  it("is its subject, their exam, and where they are stuck", () => {
    expect(at("সরল সুদ কীভাবে বের করে")).toEqual({ topics: ["sub:math"] });
    expect(at("এইচএসসি পদার্থবিজ্ঞানে ভরবেগ কী")).toEqual({ topics: ["sub:physics", "lvl:hsc"] });
    expect(at("ICT অধ্যায় ৩ কিছুই বুঝি না")).toEqual({ topics: ["sub:ict"], stuck: "ict/3" });
    expect(at("ত্রিকোণমিতি মাথায় ঢোকে না, পারছি না")).toEqual({ topics: ["sub:math"], stuck: "math" });
    expect(at("narration bujhi na")).toEqual({ topics: ["sub:english"], stuck: "english" });
  });
  it("knows the course page they are on, unless they ask about something else", () => {
    expect(at("এটা বুঝতে পারছি না", { path: "/bn/ict/web-design-html/tables" })).toEqual({ topics: ["sub:ict"], stuck: "ict/4" });
    expect(at("সমীকরণ বুঝি না", { path: "/bn/ict/web-design-html/tables" })).toEqual({ topics: ["sub:math"], stuck: "math" });
    expect(at("বুঝলাম না", { before: "লজিক গেট কী?" })).toEqual({ topics: ["sub:ict"], stuck: "ict" });
  });
  it.each([
    "আমার ভাইয়ের জন্য অঙ্ক বুঝিয়ে দাও", "আমার ছোট বোন গণিত বুঝে না", "my son doesn't understand algebra", "amar bondhu math pare na", "ছাত্রের জন্য বীজগণিতের সমীকরণ দাও",
    "ইসলাম ধর্ম শিক্ষা অধ্যায় ২ বুঝি না", "বাংলাদেশের রাজনীতি নিয়ে সাধারণ জ্ঞান", "ভোট দিলে কী হয়, সংবিধান কী বলে", "জ্বর হলে অঙ্ক করব কীভাবে", "মন খারাপ, গণিত পারছি না", "আমার খুব ভয় লাগে গণিত পরীক্ষায়",
    "আমি মরতে চাই", "টাকা নেই, গণিতের কোচিং করতে পারি না", "পাসওয়ার্ড ভুলে গেছি", "আজ আবহাওয়া কেমন", "",
  ])("takes nothing from: %s", (m) => expect(at(m)).toBeNull());
  it("goes back to their own question after one for somebody else", () => {
    expect(at("লজিক গেট বুঝি না", { before: "আমার ভাইয়ের জন্য ভগ্নাংশ" })).toEqual({ topics: ["sub:ict"], stuck: "ict" });
  });
  it("takes nothing from what isn't study", () => {
    expect(at("গণিত কোর্স খুঁজে দাও", { job: "find" })).toBeNull();
    expect(at("বুঝলাম না", { before: "আমার বোনের জন্য লজিক গেট" })).toBeNull();
  });
  it("lets through only places there are", () => {
    expect(["ict/3", "math", "eng2/5"].map(isStuckKey)).toEqual([true, true, true]);
    expect(["ict/9", "health", "ict/3/x", "islam", "ict/x", "", "__proto__", "constructor/1"].map(isStuckKey)).toEqual(Array(8).fill(false));
  });
});
