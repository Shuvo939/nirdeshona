import { describe, expect, it } from "vitest";

import { chatIntent } from "./chat";
import { aboutHere } from "./disha-rules";
import { selfKind, wantsCircular } from "./ask";
import { understand } from "./intent";
import { fromBank, wantedQuiz } from "./quiz-topic";
import { KB } from "./kb";
import { knowledgeAnswer } from "./knowledge";
import { pageKind, starters, STUDY, type Facts } from "./starters";
import { clean } from "./talk";

const NOW = Date.UTC(2026, 11, 27, 6);
const PATHS = ["/bn", "/bn/ict/ch3/logic-gates", "/bn/ict", "/bn/exams", "/bn/exams/attempt/x", "/bn/courses", "/bn/pricing", "/bn/tools", "/bn/community", "/bn/circulars", "/bn/login", "/bn/dashboard", "/bn/health/food/iron"];
const guest: Facts = { signedIn: false, live: true };
const full: Facts = { signedIn: true, live: true, result: { at: NOW - 1000 }, course: true, due: 7, weak: "সেট", planEnds: { trial: true, days: 2 }, level: "hsc", teacher: true };
const studying: Facts = { signedIn: true, level: "hsc", result: { at: NOW - 86_400_000, wrong: 3, subject: "আইসিটি" }, quiz: "আইসিটি অধ্যায় ৩", examDays: 20 };
const fresh: Facts = { signedIn: true, level: "class-9" };

/** Answered by rules, the reader's own data or ready knowledge: never "ask the AI" or a shrug. */
function ready(q: string, lang: "bn" | "en"): boolean {
  if (selfKind(q) || wantsCircular(q) || aboutHere(q) || chatIntent(q) || knowledgeAnswer(q, lang)) return true;
  if (KB.some((e) => e.ask?.test(clean(q)) || e.bn.q === q || e.en.q === q)) return true;
  const { job, sure } = understand({ message: q, lang });
  // Our own question bank, and the routine, both inside the talk.
  if (sure && ((job === "quiz_me" && fromBank(q) && !!wantedQuiz(q).chapter) || job === "routine")) return true;
  return OWN.includes(q);
}
/** Answered from data in agent.ts (plan, live exams, courses, Free beside Pro) or by help search; seen in the reply test. */
const OWN = [
  "আমার ট্রায়াল কবে শেষ?", "When does my trial end?", "সামনের লাইভ পরীক্ষা কবে?", "When is the next live exam?", "আমার কোর্স কতটুকু শেষ হয়েছে?", "How far am I in my courses?",
  "ফ্রি আর প্রোর পার্থক্য কী?", "What's the difference between Free and Pro?", "ফ্রি ট্রায়াল কীভাবে কাজ করে?", "How does the free trial work?",
  "নিজের কুইজ বানাব কীভাবে?", "How do I make my own quiz?", "গ্রুপে যোগ দেব কীভাবে?", "How do I join a group?", "পয়েন্ট কীভাবে পাব?", "How do I earn points?",
  "পাসওয়ার্ড ভুলে গেছি", "I forgot my password", "লগইন ছাড়া পরীক্ষা দেওয়া যায়?", "Can I take an exam without logging in?", "কী কী ফ্রি টুল আছে?", "What free tools are there?",
];

describe("Disha's first questions", () => {
  it.each(["bn", "en"] as const)("have a ready answer, for every page and reader (%s)", (lang) => {
    const missing = new Set<string>();
    for (const path of PATHS) for (const f of [guest, full, fresh, studying, { ...studying, result: { at: NOW, wrong: 1 } }, { ...studying, result: { at: NOW, wrong: 0 }, quiz: null }]) for (let d = 0; d < 12; d++) for (const q of starters(f, path, lang, NOW + d * 40_000_000)) if (!ready(q, lang)) missing.add(q);
    for (const l of Object.values(STUDY)) for (const q of l) if (!knowledgeAnswer(q[lang === "bn" ? 0 : 1], lang)) missing.add(q[lang === "bn" ? 0 : 1]);
    expect([...missing]).toEqual([]);
  });

  it("follow the page and the reader", () => {
    expect(starters(full, "/bn/pricing", "bn", NOW)[0]).toBe("ফ্রি আর প্রোর পার্থক্য কী?");
    expect(starters(full, "/bn", "bn", NOW)).toContain("শেষ পরীক্ষায় কোথায় ভুল করলাম?");
    expect(starters({ ...full, planEnds: null }, "/bn", "bn", NOW)).toContain("রিভিশনে ৭টা বাকি, শুরু করি?");
    expect(starters(guest, "/bn", "bn", NOW).join()).not.toMatch(/আমার|শেষ পরীক্ষায়/);
    expect(starters(fresh, "/bn", "bn", NOW)).not.toEqual(starters(fresh, "/bn", "bn", NOW + 86_400_000));
    for (const p of PATHS) expect(starters(full, p, "bn", NOW).length).toBeGreaterThanOrEqual(3);
  });

  it("say what really waits: yesterday's mistakes, the chapter they are stuck in, the exam coming", () => {
    const now = NOW + 6 * 3_600_000;
    expect(starters(studying, "/bn/dashboard", "bn", now)[0]).toBe("গতকালের আইসিটি পরীক্ষায় ৩টা ভুল, একসাথে দেখি?");
    expect(starters(studying, "/bn/dashboard", "bn", now)[1]).toBe("আইসিটি অধ্যায় ৩ থেকে ৫টা প্রশ্ন করো");
    expect(starters({ ...studying, result: null, quiz: null }, "/bn/dashboard", "bn", now)[0]).toBe("পরীক্ষার আর ২০ দিন, পড়ার রুটিন বানিয়ে দাও");
    expect(starters({ ...studying, result: null, quiz: null, examDays: 0 }, "/bn/dashboard", "bn", now).join()).not.toContain("রুটিন");
  });

  it("knows the kind of page", () => {
    expect(["/bn/ict/ch3/logic-gates", "/en/courses/x/learn/1", "/bn/blog/me/post", "/bn/exams/attempt/1", "/bn/study/hsc/x", "/bn"].map(pageKind)).toEqual(["lesson", "lesson", "read", "result", "other", "other"]);
  });
});
