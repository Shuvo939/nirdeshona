import { describe, expect, it } from "vitest";

import { understand } from "./intent";
import { fromBank, pickQuiz, type BankTopic } from "./quiz-topic";
import { routineOf } from "./skill-parts";

const ict = (no: number, name: string, n = 120): BankTopic => ({ level: "hsc", levelBn: "HSC", levelEn: "HSC", subjectId: "s-ict", subject: "ict", subjectBn: "তথ্য ও যোগাযোগ প্রযুক্তি", subjectEn: "ICT", chapterId: `c${no}`, chapterBn: `অধ্যায় ${["০", "১", "২", "৩", "৪", "৫", "৬"][no]}: ${name}`, chapterEn: null, lang: "bn", n });
const other = (level: string, subject: string, bn: string, en: string, n: number, lang: "bn" | "en" = "bn"): BankTopic => ({ level, levelBn: level.toUpperCase(), levelEn: level.toUpperCase(), subjectId: `s-${level}-${subject}`, subject, subjectBn: bn, subjectEn: en, chapterId: null, chapterBn: null, chapterEn: null, lang, n });
const BANK = [
  ict(1, "বিশ্ব ও বাংলাদেশ প্রেক্ষিত"), ict(3, "সংখ্যা পদ্ধতি ও ডিজিটাল ডিভাইস"), ict(4, "ওয়েব ডিজাইন পরিচিতি এবং HTML"), ict(5, "প্রোগ্রামিং ভাষা"),
  other("ssc", "math", "গণিত", "Mathematics", 22), other("job", "math", "গণিত", "Mathematics", 12), other("class-7", "math", "গণিত", "Mathematics", 10),
  other("ssc", "science", "বিজ্ঞান", "Science", 36), other("job", "gk", "সাধারণ জ্ঞান", "General knowledge", 37), other("class-6", "english", "ইংরেজি", "English", 1, "en"),
  other("job", "bangla", "বাংলা", "Bangla", 12),
];
type Here = Parameters<typeof pickQuiz>[2]["here"];
const pick = (m: string, o: { myLevel?: string; here?: Here } = {}) => {
  const r = pickQuiz(m, BANK, { lang: /[ঀ-৿]/.test(m) ? "bn" : "en", ...o });
  return !r ? null : "which" in r ? `which ${r.which.length}` : `${r.part.subjectId} ${r.part.chapterIds.join()} ${r.part.count}`;
};

describe("the quiz somebody asks for in words", () => {
  it.each([
    ["HSC ICT অধ্যায় ৩ থেকে ৫টা MCQ দাও", "s-ict c3 5"],
    ["আইসিটির ৩য় অধ্যায় থেকে আমাকে ১০টা প্রশ্ন করো", "s-ict c3 10"],
    ["আইসিটি পঞ্চম অধ্যায়ের কুইজ দাও", "s-ict c5 5"],
    ["ict chapter 4 quiz dao", "s-ict c4 5"],
    ["Quiz me on HSC ICT chapter 3", "s-ict c3 5"],
    ["আমাকে ICT থেকে প্রশ্ন করো", "s-ict  5"],
    ["“অধ্যায় ৩: সংখ্যা পদ্ধতি ও ডিজিটাল ডিভাইস” অধ্যায় থেকে আমাকে ৩টি প্রশ্ন করো", "s-ict c3 3"],
    ["SSC গণিত থেকে ৭টা প্রশ্ন করো", "s-ssc-math  7"],
    ["গণিত কুইজ", "s-ssc-math  5"],
    ["সাধারণ জ্ঞান থেকে কুইজ দাও", "s-job-gk  5"],
    ["৭ম শ্রেণির গণিত কুইজ দাও", "s-class-7-math  5"],
    ["ICT থেকে ৫০টা প্রশ্ন দাও", "s-ict  10"],
  ])("%s", (m, want) => expect(pick(m)).toBe(want));

  it.each(["জীববিজ্ঞান থেকে কুইজ দাও", "পদার্থবিজ্ঞান অধ্যায় ৩ থেকে প্রশ্ন করো", "আমাকে যাচাই করো কোষ অধ্যায়ে", "quiz me on tenses", "HSC গণিত কুইজ দাও", "ICT অধ্যায় ৯ কুইজ", "ইংরেজি কুইজ দাও"])("%s: not in the bank, so never another topic", (m) => expect(pick(m)).toBeNull());

  it("their class comes first", () => expect(pick("গণিত কুইজ", { myLevel: "job" })).toBe("s-job-math  5"));
  it("a lesson found for the words gives its chapter", () => {
    const here = { level: "hsc", subject: "ict", chapter: 3 };
    expect(pick("লজিক গেট থেকে প্রশ্ন করো", { here })).toBe("s-ict c3 5");
    expect(pick("এই অধ্যায় থেকে আমাকে প্রশ্ন করো", { here })).toBe("s-ict c3 5");
    expect(pick("গণিতের লজিক গেট থেকে প্রশ্ন", { here })).toBeNull();
  });
  it("nothing named: offers, their class first", () => {
    expect(pick("আমার পড়া ধরো", { myLevel: "hsc" })).toBe("which 4");
    expect(pick("কুইজ দাও")).toBe("which 4");
  });
  it("a text of their own is not ours to ask from", () => {
    expect(fromBank("আমার নোট থেকে কুইজ বানাও")).toBe(false);
    expect(fromBank("make 10 mcq from this text")).toBe(false);
    expect(fromBank("অধ্যায় ৩ থেকে কুইজ বানাও")).toBe(true);
  });
  it.each(["ICT কুইজ দাও", "HTML থেকে MCQ দাও", "সংখ্যা পদ্ধতি থেকে ১০টা প্রশ্ন করো", "গণিত কুইজ", "give me 5 mcq on html", "ict chapter 3 quiz dao"])("%s is heard as a quiz", (m) => expect(understand({ message: m, lang: "bn" }).job).toBe("quiz_me"));
});

describe("a routine in words", () => {
  const of = (m: string) => routineOf(m, "2027-01-02");
  it.each([
    ["৩ মাসে HSC-র রুটিন বানাও", { until: "2027-04-02" }],
    ["আমাকে একটা রুটিন বানিয়ে দাও দিনে ৪ ঘণ্টা", { minutes: 240 }],
    ["৬ সপ্তাহ বাকি, দিনে দুই ঘণ্টা পড়ব, রুটিন দাও", { until: "2027-02-13", minutes: 120 }],
    ["make a study plan for 45 days, 3 hours a day", { until: "2027-02-16", minutes: 180 }],
    ["সপ্তাহে ৫ দিন পড়ার রুটিন", {}],
    ["পড়ার রুটিন বানাও", {}],
  ])("%s", (m, want) => expect(of(m)).toEqual({ kind: "routine", ...want }));
});
