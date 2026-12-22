import { describe, expect, it } from "vitest";

import { clean, isRemark, keepTalking, talk, topicOf } from "./talk";

const ask = { study: "দারুণ আছি — আপনার সাথে কথা বলে আরও ভালো লাগছে! পড়াশোনা কেমন চলছে?", mood: "হ্যালো! কেমন আছেন?" };

describe("Sathi's conversation data", () => {
  it("reads a short answer against Sathi's own question", () => {
    expect(topicOf(ask.study)).toBe("study");
    expect(topicOf(ask.mood)).toBe("mood");
    expect(topicOf("How's your study going?")).toBe("study");
    const study = talk("ভালো চলছে।", "bn", ask.study);
    expect(study?.text).toBeTruthy();
    expect(study?.text).not.toContain("সরাসরি উত্তর");
    // A study answer talks about study; the same words after "how are you" don't.
    const studyPool = new Set(Array.from({ length: 30 }, () => talk("ভালো চলছে", "bn", ask.study)!.text));
    const moodPool = new Set(Array.from({ length: 30 }, () => talk("ভালো চলছে", "bn", ask.mood)!.text));
    expect([...studyPool].some((x) => moodPool.has(x))).toBe(false);
  });

  it("knows good, so-so and bad answers in Bangla, Banglish and English", () => {
    for (const m of ["আলহামদুলিল্লাহ ভালো", "ভালো আছি", "valo achi", "I'm good", "pretty good", "দারুণ"]) expect(talk(m, "bn", ask.mood), m).not.toBeNull();
    for (const m of ["মোটামুটি", "এই তো চলছে", "so so", "not bad"]) expect(talk(m, "bn", ask.mood), m).not.toBeNull();
    for (const m of ["ভালো না", "খারাপ চলছে", "not good"]) expect(talk(m, "bn", ask.study), m).not.toBeNull();
  });

  it("covers everyday chat", () => {
    const cases: [string, "bn" | "en"][] = [
      ["আপনি?", "bn"],
      ["and you?", "en"],
      ["কী করছ", "bn"],
      ["পড়ছি", "bn"],
      ["কাল আমার পরীক্ষা", "bn"],
      ["exam tomorrow", "en"],
      ["পরীক্ষা ভালো হয়েছে", "bn"],
      ["পাস করেছি", "bn"],
      ["ঘুম পাচ্ছে", "bn"],
      ["অংক পারি না", "bn"],
      ["আমি এইচএসসি দেব", "bn"],
      ["আমার নাম রাফি", "bn"],
      ["my name is nadia", "en"],
      ["তোমাকে কে বানিয়েছে", "bn"],
      ["হাহা", "bn"],
      ["😂", "bn"],
      ["সরি", "bn"],
      ["বুঝলাম না", "bn"],
      ["না থাক", "bn"],
      ["আরেকটা", "bn"],
      ["এমনি", "bn"],
      ["ঈদ মোবারক", "bn"],
      ["বৃষ্টি হচ্ছে", "bn"],
      ["আজ আমার জন্মদিন", "bn"],
      ["তুমি কি ঘুমাও", "bn"],
      ["আমার বন্ধু হবে?", "bn"],
      ["কথা বলে ভালো লাগলো", "bn"],
      ["ফোন ছাড়তে পারি না", "bn"],
      ["রুটিন বানিয়ে দাও", "bn"],
      ["quiz me", "en"],
    ];
    for (const [m, lang] of cases) expect(talk(m, lang), m).not.toBeNull();
    expect(talk("আমার নাম রাফি", "bn")!.text).toContain("রাফি");
    expect(talk("my name is nadia", "en")!.text).toContain("Nadia");
  });

  it("leaves real questions to the rest of Sathi", () => {
    for (const m of ["পাসওয়ার্ড ভুলে গেছি", "সার্টিফিকেট কীভাবে পাব?", "How do I reset my password?", "প্রো প্ল্যানের দাম কত?", "নিউটনের দ্বিতীয় সূত্র কী", "আমি জানি না পাসওয়ার্ড কোথায় বদলাতে হয়"]) expect(talk(m, "bn"), m).toBeNull();
  });

  it("cleans punctuation and keeps the conversation going", () => {
    expect(clean("  ভালো, চলছে!!  ")).toBe("ভালো চলছে");
    expect(keepTalking("bn", "x").text.length).toBeGreaterThan(10);
    // Remarks never get help articles or site cards; topics and questions still do.
    expect(isRemark("এই তো ভালোই চলছে")).toBe(true);
    expect(isRemark("it's going well")).toBe(true);
    expect(isRemark("পাসওয়ার্ড রিসেট")).toBe(false);
    expect(isRemark("পদার্থবিজ্ঞান নোট")).toBe(false);
    expect(isRemark("ভালো চলছে?")).toBe(false);
  });
});

describe("questions about Sathi's own life", () => {
  it("answers them kindly", () => {
    for (const m of ["তোমার বিয়ে হয়েছে?", "তোমার বাবা মা কোথায়", "তোমার ধর্ম কী", "তোমার বেতন কত", "তুমি কোন দেশের"]) expect(talk(m, "bn"), m).not.toBeNull();
    // A question about marriage itself goes to the knowledge (not Sathi's life).
    expect(talk("বিয়ে বিষয়ে কিছু জানো?", "bn")).toBeNull();
  });
});
