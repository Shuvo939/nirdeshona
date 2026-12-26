import { describe, expect, it } from "vitest";

import { aboutHere, reusable } from "./disha-rules";

describe("Disha's text rules", () => {
  it("knows when the page on screen is meant", () => {
    for (const q of ["এই পাঠটা সহজ করে বুঝিয়ে দাও", "এখান থেকে পরীক্ষায় কী আসতে পারে?", "এই লেখার মূল কথা কী?", "আমাকে ৩টি প্রশ্ন করো", "Explain this lesson simply", "summarise this", "Ask me 3 questions"]) expect(aboutHere(q), q).toBe(true);
    for (const q of ["লজিক গেট কী?", "আমার রেজাল্ট", "এইচএসসি রুটিন কবে?", "What is a loop?", "পাসওয়ার্ড ভুলে গেছি"]) expect(aboutHere(q), q).toBe(false);
  });
  it("keeps only answers that fit the next asker too", () => {
    for (const q of ["সালোকসংশ্লেষণ কীভাবে হয়?", "What is a primary key?"]) expect(reusable(q), q).toBe(true);
    for (const q of ["১০১১ কে দশমিকে রূপান্তর করো", "এটা কেন হয়?", "এই পাঠটা বুঝিয়ে দাও", "কেন?", "x\ny z w q r t"]) expect(reusable(q), q).toBe(false);
  });
});
