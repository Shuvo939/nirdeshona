import { describe, expect, it } from "vitest";

import { aboutHere, leansOn, studyQuestion } from "./disha-rules";

describe("Disha's text rules", () => {
  it("knows when the page on screen is meant", () => {
    for (const q of ["এই পাঠটা সহজ করে বুঝিয়ে দাও", "এখান থেকে পরীক্ষায় কী আসতে পারে?", "এই লেখার মূল কথা কী?", "আমাকে ৩টি প্রশ্ন করো", "Explain this lesson simply", "summarise this", "Ask me 3 questions"]) expect(aboutHere(q), q).toBe(true);
    for (const q of ["লজিক গেট কী?", "আমার রেজাল্ট", "এইচএসসি রুটিন কবে?", "What is a loop?", "পাসওয়ার্ড ভুলে গেছি"]) expect(aboutHere(q), q).toBe(false);
  });
  it("knows a question that needs the one before it", () => {
    for (const q of ["এর সুবিধা কী?", "কেন?", "and why is it important?", "এটা কেন হয়?", "প্রকারভেদ লেখো", "তাহলে সুবিধা কী?"]) expect(leansOn(q, /[a-z]/.test(q) ? "en" : "bn"), q).toBe(true);
    for (const q of ["লজিক গেট কী?", "অপটিক্যাল ফাইবারের সুবিধা কী?", "What is osmosis?", "২৫ × ১৪ কত"]) expect(leansOn(q, /[a-z]/.test(q) ? "en" : "bn"), q).toBe(false);
  });
  it("tells a study question from a chat", () => {
    for (const q of ["সালোকসংশ্লেষণ কী?", "আমি দ্বিঘাত সমীকরণ বুঝি না", "শ্রমের মর্যাদা অনুচ্ছেদ লেখো", "5 kg ভরের বস্তুর উপর 20 N বল দিলে ত্বরণ কত?"]) expect(studyQuestion(q, "bn"), q).toBe(true);
    for (const q of ["আমার বন্ধু আমার সাথে কথা বলে না", "তোমার দিন কেমন গেল"]) expect(studyQuestion(q, "bn"), q).toBe(false);
  });
});
