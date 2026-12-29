import { describe, expect, it } from "vitest";

import { detectLang } from "./agent-core";
import { asksIfThere, followUps, freshOnly, selfKind, wantsCircular, wantsThing, wantsWriting } from "./ask";
import { fromBanglish } from "./banglish";
import { chatReply, chatIntent } from "./chat";
import { KB } from "./kb";
import { knowledgeAnswer } from "./knowledge";
import { clean, talk } from "./talk";

const kb = (q: string) => KB.find((e) => e.ask?.test(clean(q)))?.id;

describe("what a message is after", () => {
  it("knows questions about the reader's own study", () => {
    expect(selfKind("শেষ পরীক্ষায় কোথায় ভুল করলাম?")).toBe("mistakes");
    expect(selfKind("আমি কোন বিষয়ে দুর্বল?")).toBe("weak");
    expect(selfKind("কাল কী পড়ব, ঠিক করে দাও")).toBe("today");
    expect(selfKind("রিভিশনে ৭টা বাকি, শুরু করি?")).toBe("due");
    expect(selfKind("What's my next lesson?")).toBe("next_lesson");
    expect(selfKind("আমার জন্য কোন কোর্স ভালো?")).toBe("pick_course");
    expect(selfKind("সালোকসংশ্লেষণ কী?")).toBeNull();
    expect(selfKind("রিভিশন কী?")).toBeNull();
  });

  it("tells writing, notices and things on the site apart", () => {
    expect(wantsWriting("রচনা লিখে দাও বিজয় দিবস")).toBe(true);
    expect(wantsWriting("বিজয় দিবস কবে?")).toBe(false);
    expect(wantsCircular("ঢাকা বিশ্ববিদ্যালয়ের ভর্তি পরীক্ষা কবে?")).toBe(true);
    expect(wantsCircular("লাইভ পরীক্ষা কবে?")).toBe(false);
    expect(wantsThing("এইচএসসি আইসিটি পরীক্ষা আছে?")).toBe("exam");
    expect(wantsThing("এইচএসসি আইসিটি কোর্স কোথায়?")).toBe("course");
    expect(wantsThing("পরীক্ষা কীভাবে দেব?")).toBeNull();
    for (const q of ["পদার্থবিজ্ঞানের কোর্স আছে?", "ব্যাংক জবের মডেল টেস্ট কোথায়?", "Is there a course on IELTS?"]) expect(asksIfThere(q), q).toBe(true);
    for (const q of ["কাল পরীক্ষা আছে", "পরীক্ষার ভয় আছে", "সামনে রসায়ন পরীক্ষা আছে", "I have an exam tomorrow"]) expect(asksIfThere(q), q).toBe(false);
  });

  it("answers plain questions about the site with the right article", () => {
    expect(kb("পরীক্ষা কীভাবে দেব?")).toBe("take-exam");
    expect(kb("বিকাশে টাকা দেওয়া যায়?")).toBe("buy-pro");
    expect(kb("কোর্স কিনব কীভাবে?")).toBe("buy-course");
    expect(kb("প্রো নিলে কি সব কোর্স খুলবে?")).toBe("buy-course");
    expect(kb("how do i buy a course")).toBe("buy-course");
    expect(kb("আমার খাতার নম্বর ভুল মনে হচ্ছে")).toBe("marking");
    expect(kb("ইমেইলে কোড আসছে না")).toBe("email-missing");
    expect(kb("আমার নাম পরিবর্তন করব কীভাবে?")).toBe("edit-profile");
    expect(kb("জিপিএ হিসাব করব কীভাবে?")).toBe("gpa-tool");
    // Study questions stay study questions.
    for (const q of ["নিউটনের সূত্র কী?", "এই অঙ্কটা কীভাবে করব?", "বিশেষ্য পদ কী?", "সংখ্যা কীভাবে বাইনারিতে নেব?", "Explain photosynthesis", "how do I solve this equation"]) expect([q, kb(q)]).toEqual([q, undefined]);
  });

  it("reads Bangla in Latin letters", () => {
    expect(detectLang("kivabe exam dibo", "en")).toBe("bn");
    expect(kb(fromBanglish("kivabe exam dibo", "bn"))).toBe("take-exam");
    expect(detectLang("passive voice এর নিয়ম কী?", "en")).toBe("bn");
    expect(detectLang("What is the passive voice?", "bn")).toBe("en");
  });

  it("does not mistake one thing for another", () => {
    expect(knowledgeAnswer("সামনে কোন সার্কুলার আছে?", "bn")).toBeNull();
    expect(knowledgeAnswer("বিসিএস প্রিলির সিলেবাস কী?", "bn")).toBeNull();
    expect(knowledgeAnswer("জিপিএ কী?", "bn")).not.toBeNull();
    expect(talk("আইসিটি পরীক্ষা কবে?", "bn", "")).toBeNull();
    expect(talk("কালকে আমার পরীক্ষা", "bn", "")).not.toBeNull();
    const m = "২৫ এর ১২ শতাংশ কত?";
    expect(chatReply(chatIntent(m)!, m, "bn").text).toContain("৩");
  });

  it("offers questions that follow on, none twice", () => {
    expect(followUps("He is reading a book এর passive voice কী?", "A book is being read.", "bn")[0]).toBe("নিয়মটা এক লাইনে বলো");
    expect(followUps("x^2 = 4 সমাধান করো", "x = ±2", "bn")[0]).toBe("ধাপে ধাপে দেখাও");
    expect(freshOnly(["একটা উদাহরণ দাও", "একটা উদাহরণ দাও", "আজ কী পড়ব?"], ["আজ কী পড়ব"])).toEqual(["একটা উদাহরণ দাও"]);
  });
});
