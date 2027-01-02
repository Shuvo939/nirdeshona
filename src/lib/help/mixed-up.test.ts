import { describe, expect, it } from "vitest";

import { detectLang } from "./agent-core";
import { DEFAULT_BEHAVIOUR } from "./behaviour-rules";
import { LocalStore, localReply } from "./local";
import { understand } from "./intent";
import { keysOf, normOf, readRule, sameQuestion, sumKey } from "./same";

/* Questions that used to be taken for another one (docs/NEXT_BIG.md, ঘ১): powers, Banglish, study questions caught by something else. */

const meet = (a: string, b: string) => keysOf(a, "bn").some((k) => keysOf(b, "bn").includes(k)) || sameQuestion(a, b, "bn") || normOf(a, "bn") === normOf(b, "bn");

describe("powers, indices and small numbers", () => {
  const OTHER = [
    ["a + b = 5, ab = 6 হলে a² + b² কত?", "a + b = 5, ab = 6 হলে a³ + b³ কত?"],
    ["a + b = 5, ab = 6 হলে a^2 + b^2 কত?", "a + b = 5, ab = 6 হলে a^3 + b^3 কত?"],
    ["২⁵ এর মান কত?", "২³ এর মান কত?"],
    ["১০⁻² এর মান কত?", "১০² এর মান কত?"],
    ["log₂ ৮ এর মান কত?", "log₃ ৮ এর মান কত?"],
    ["৮ এর √ কত?", "৮ এর ∛ কত?"],
    ["x ≤ ৫ হলে x এর মান কত?", "x ≥ ৫ হলে x এর মান কত?"],
    ["½ এর ৬০ কত?", "¼ এর ৬০ কত?"],
  ] as const;
  it("make another question", () => {
    for (const [a, b] of OTHER) {
      expect(meet(a, b), `${a} ≠ ${b}`).toBe(false);
      // "½" and "¼" are numbers a rule may work with; the rest is another sum.
      if (!a.includes("½")) expect(sumKey(a, "bn")?.key, `${a} ≠ ${b}`).not.toBe(sumKey(b, "bn")?.key);
    }
  });
  it("are one however they are typed", () => {
    for (const [a, b] of [
      ["a² + b² এর সূত্র কী?", "a^2 + b^2 এর সূত্র কী?"],
      ["২⁵ এর মান কত?", "2^5 এর মান কত?"],
      ["H₂SO₄ কী?", "H2SO4 কী?"],
      ["১০⁻² এর মান কত?", "10^-2 এর মান কত?"],
    ] as const)
      expect(keysOf(a, "bn"), `${a} = ${b}`).toEqual(keysOf(b, "bn"));
  });
  it("stay out of the numbers a rule works with", () => {
    const q = "a + b = 5, ab = 6 হলে a² + b² কত?";
    expect(sumKey(q, "bn")!.numbers).toEqual([5, 6]);
    expect(sumKey("২০ গ্রাম H₂O তে কত মোল?", "bn")!.numbers).toEqual([20]);
    // The same sum with other numbers is still found, and its rule works it out.
    expect(sumKey("a + b = ৭, ab = ১২ হলে a^2 + b^2 কত?", "bn")!.key).toBe(sumKey(q, "bn")!.key);
    expect(readRule("n1^2-2*n2; ; a² + b² = (a + b)² − 2ab", q, "a² + b² = 25 − 12 = **13**", "bn")).toMatchObject({ formula: "n1^2-2*n2" });
  });
});

describe("the language of a question", () => {
  it("is Bangla when it is Bangla in Latin letters", () => {
    for (const q of ["susom toron kake bole", "photosynthesis ki", "noun kake bole", "newton er 2nd law ta ki", "cell ar tissue er parthokko", "pani gorom hole ki hoy", "ohm er sutro lekho", "acid er 3 ta udahoron", "salokshongshleshon kivabe hoy", "HTML keno use kora hoy", "verb koto prokar", "tense er niyom gulo lekho", "amar result ki", "ekti seter upadan 5 ti hole tar uposet koyti", "50 kg vorer ekjon lok 4 meter uchu siri beye uthle tar khomota koto", "English e to er pore verb er kon rup bose", "once in a blue moon idiom er ortho ki"])
      expect(detectLang(q, "en"), q).toBe("bn");
  });
  it("is English when it is English", () => {
    for (const q of ["What is a hole in a semiconductor?", "photosynthesis", "Who is Kobe Bryant", "what is the ki value of an enzyme", "define taka and paisa", "AR vs VR", "explain the er diagram", "how does a hole move", "write a paragraph on load shedding", "Rabindranath Tagore", "What is the capital of Mali?", "difference between kon and ki in Bangla", "hole", "to dao", "Jon and Kon are age 5 and 10, find the ratio of their age", "photo er size", "Write the story of an honest wood cutter", "ICT board question 2019", "Hamlet by Shakespeare", "sin 30 + cos 60", "Kotlin vs Java"])
      expect(detectLang(q, "bn"), q).toBe("en");
  });
});

const LIST = {
  rules: { on: true, offMessage: { bn: "", en: "" }, guests: true, hidden: [], notice: { bn: "", en: "", href: "", until: "" }, banned: [], bannedReply: DEFAULT_BEHAVIOUR.bannedReply, handoff: [], greeting: DEFAULT_BEHAVIOUR.greeting, starters: DEFAULT_BEHAVIOUR.starters },
  say: { prices: "prices", compare: "compare", live: [] },
};
const ask = async (message: string, store = new LocalStore(detectLang(message, "bn"))) => localReply({ message, locale: "bn", history: [], path: "/bn", member: false }, store, LIST as never);

describe("a study question", () => {
  it("is not taken for something about the site or a feeling", async () => {
    for (const q of [
      "মানুষের হৃদপিণ্ডে রক্ত সঞ্চালন কীভাবে ঘটে?",
      "মানুষের ইন্দ্রিয় কয়টা আর কী কী?",
      "গভীর পানিতে বেশি চাপ লাগে কেন?",
      "মার্কনিকভের নিয়ম কী?",
      "প্রশ্ন বানানোর নিয়ম কী?",
      "Assertive বাক্য থেকে প্রশ্ন বানানো হয় কীভাবে?",
      "পিতা ও পুত্রের বয়সের সমষ্টি ৬০ বছর। পিতার বয়স পুত্রের বয়সের ৪ গুণ হলে পিতার বয়স কত?",
      "তথ্য ও যোগাযোগ প্রযুক্তি কী?",
      "what is the human body made of",
      "manusher hridpindo koto prokoshto",
      "contact force কাকে বলে?",
    ])
      expect(await ask(q), q).toBeNull();
  });
  it("is heard as one on the server too", () => {
    for (const q of ["Assertive বাক্য থেকে প্রশ্ন বানানো হয় কীভাবে?", "প্রশ্ন বানানোর নিয়ম কী?", "পিতা ও পুত্রের বয়সের সমষ্টি ৬০ বছর। পিতার বয়স পুত্রের বয়সের ৪ গুণ হলে পিতার বয়স কত?", "৫ বছর আগে পিতার বয়স পুত্রের বয়সের ৩ গুণ ছিল, পুত্রের বয়স কত?", "মার্কনিকভের নিয়ম কী?", "মানুষের হৃদপিণ্ডে রক্ত সঞ্চালন কীভাবে ঘটে?"])
      expect(["explain", "solve", "fix"], q).toContain(understand({ message: q }).job);
    expect(understand({ message: "এই লেখা থেকে প্রশ্ন বানাও" }).job).toBe("make_quiz");
    expect(understand({ message: "আমার বয়স কত? জন্ম ৫ মে ২০০৮" }).job).toBe("calc");
  });
  it("leaves the rest as it was", async () => {
    for (const q of ["মানুষের সাথে কথা বলতে চাই", "একজন মানুষ চাই", "অ্যাডমিনের সাথে যোগাযোগ করব", "যোগাযোগ করব কীভাবে?", "কাস্টমার কেয়ার", "talk to a human", "user support নম্বর দাও", "manusher sathe kotha bolbo", "contact support", "আপনাদের ফোন নম্বর দিন", "সাপোর্টে যোগাযোগ", "যোগাযোগ"])
      expect(await ask(q), q).toMatchObject({ handoff: true });
    expect(await ask("পড়ার খুব চাপ লাগছে")).toMatchObject({ source: "chat" });
    expect(await ask("পরীক্ষার নিয়ম কী?")).toMatchObject({ sourceId: "kb:exam-rules" });
    expect(await ask("এই পিডিএফের সারাংশ দাও")).toMatchObject({ sourceId: "skill:pdf" });
  });
  it("about joining or shrinking a PDF gets that tool", async () => {
    for (const [q, at] of [["একাধিক পিডিএফ জোড়া লাগাব কীভাবে?", "/tools/pdf/join"], ["পিডিএফ ছোট করা যাবে?", "/tools/pdf/compress"], ["pdf er size komabo kivabe", "/tools/pdf/compress"]] as const)
      expect((await ask(q))?.cards?.[0]?.href, q).toContain(at);
  });
  it("with a kept answer gets it, whatever else its words look like", async () => {
    const store = new LocalStore("bn");
    const q = "কোনো বস্তুর যোগাযোগ বল কী?";
    store.add("x", { g: "bn/any/any", a: [{ i: "one", q, k: keysOf(q, "bn"), v: ["দুই বস্তু ছুঁলে যে বল।"], c: 1 }] });
    expect(await ask("যোগাযোগ বল কী কোনো বস্তুর?", store)).toMatchObject({ sourceId: "learned:one" });
  });
});
