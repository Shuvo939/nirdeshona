import { describe, expect, it } from "vitest";

import { bestPassage, detectLang, isFollowUp, localiseLinks, smallTalk, stripPersonal } from "./agent-core";
import { KB } from "./kb";
import { search } from "./search";

describe("detectLang", () => {
  it("answers in the language the reader writes", () => {
    expect(detectLang("পাসওয়ার্ড ভুলে গেছি", "en")).toBe("bn");
    expect(detectLang("I forgot my password", "bn")).toBe("en");
    expect(detectLang("ami password vule gechi, ki korbo?", "en")).toBe("bn");
    expect(detectLang("123 !!", "en")).toBe("en");
    expect(detectLang("আমার exam result কোথায়?", "en")).toBe("bn");
  });
});

describe("stripPersonal", () => {
  it("removes e-mails, phones, links and long numbers", () => {
    const s = stripPersonal("mail me at a.b@x.com or 01712-345678, see https://x.y/z, roll 1234567");
    expect(s).not.toMatch(/@x\.com|01712|https|1234567/);
    expect(stripPersonal("ফোন ০১৭১২৩৪৫৬৭৮")).toContain("[phone]");
  });
});

describe("smallTalk", () => {
  it("recognises short small talk only", () => {
    expect(smallTalk("হ্যালো")).toBe("greeting");
    expect(smallTalk("আসসালামু আলাইকুম")).toBe("greeting");
    expect(smallTalk("hello, how do I reset my password and change my e-mail address please")).toBeNull();
    expect(smallTalk("ধন্যবাদ ভাই")).toBe("thanks");
    expect(smallTalk("are you a bot?")).toBe("bot");
    expect(smallTalk("তুমি কি মানুষ?")).toBe("bot");
    expect(smallTalk("আপনি কে")).toBe("who");
    expect(smallTalk("ঠিক আছে")).toBe("ok");
    expect(smallTalk("পরীক্ষার ফল কবে দেবে")).toBeNull();
  });
});

describe("isFollowUp", () => {
  it("spots short messages that lean on the previous one", () => {
    expect(isFollowUp("আর দাম?")).toBe(true);
    expect(isFollowUp("how?")).toBe(true);
    expect(isFollowUp("আমি লাইভ পরীক্ষায় অংশ নিতে চাই কিন্তু বাটন দেখছি না")).toBe(false);
  });
});

describe("bestPassage", () => {
  const md = ["Intro about the site and many things that do not matter here at all, just filler text.".repeat(3), "**Certificates:** finish every lesson to get one.", "Payments come later and are not covered here.".repeat(4), "More filler text about other things.".repeat(4)].join("\n\n");
  it("picks the block that matches the question", () => {
    expect(bestPassage(md, "how do I get a certificate", 200)).toContain("Certificates");
  });
  it("returns short texts whole", () => {
    expect(bestPassage("short", "x")).toBe("short");
  });
});

describe("localiseLinks", () => {
  it("adds the language to site links only", () => {
    expect(localiseLinks("[a](/contact?topic=support) [b](/en/x) [c](https://x.y) [d](/api/media/k)", "bn")).toBe("[a](/bn/contact?topic=support) [b](/en/x) [c](https://x.y) [d](/api/media/k)");
  });
});

describe("knowledge base", () => {
  const docs = (lang: "bn" | "en") => KB.map((e) => ({ id: e.id, title: e[lang].q, body: e[lang].a, keywords: e.keys }));
  const top = (q: string, lang: "bn" | "en") => search(q, docs(lang), 1)[0]?.doc.id;
  it("finds the right entry for everyday questions", () => {
    expect(top("গ্রুপে যোগ দেব কীভাবে", "bn")).toBe("community");
    expect(top("how can I read offline", "en")).toBe("offline");
    expect(top("সার্টিফিকেট পাব কীভাবে", "bn")).toBe("certificate");
    expect(top("is there an android app", "en")).toBe("install");
    expect(top("জিপিএ হিসাব করব", "bn")).toBe("gpa-tool");
  });
  it("has both languages and valid links in every entry", () => {
    const ids = new Set(KB.map((e) => e.id));
    for (const e of KB) {
      expect(e.bn.a.length).toBeGreaterThan(40);
      expect(e.en.a.length).toBeGreaterThan(40);
      for (const n of e.next ?? []) expect(ids.has(n)).toBe(true);
      for (const m of `${e.bn.a} ${e.en.a}`.matchAll(/\]\(([^)]+)\)/g)) expect(m[1]).toMatch(/^\//);
    }
  });
});
