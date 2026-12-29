import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));

const { byKeywords, fit, pickVersion } = await import("./learned");

describe("learned answers", () => {
  it("rotates versions", () => {
    expect(pickVersion(["a", "b", "c"], 0)).toBe("a");
    expect(pickVersion(["a", "b", "c"], 0.99)).toBe("c");
    expect(pickVersion(["  ", ""])).toBeNull();
  });
  it("an editor's key words find an answer only when the question is covered too", () => {
    const all = [{ id: "1", question: "পরীক্ষার সময় বাড়ানো যায়?", answers: ["না।"], keywords: ["extra time"], aliases: ["can I get extra time in an exam"] }];
    expect(byKeywords("can I get extra time in the exam please", all)?.id).toBe("1");
    expect(byKeywords("how do I bake bread at home", all)).toBeNull();
  });
  const ok = { lang: "bn" as const, question: "অভিস্রবণ কাকে বলে?", answers: ["অর্ধভেদ্য পর্দা দিয়ে দ্রাবকের কম ঘন থেকে বেশি ঘন দ্রবণে যাওয়াকে অভিস্রবণ বলে।"], kind: "study" as const };
  it("keeps only what is right and good for everybody", () => {
    expect(fit(ok)).toBeNull();
    expect(fit({ ...ok, question: "আমার ফলাফল কেমন হলো?" })).toBe("not for everybody");
    expect(fit({ ...ok, question: "জ্বর হলে কোন ওষুধ খাব?" })).toBe("not for everybody");
    expect(fit({ ...ok, answers: ["অর্ধভেদ্য পর্দা দিয়ে দ্রাবক যখন কম ঘন দ্রবণ থেকে"] })).toBe("not finished");
    expect(fit({ ...ok, answers: ["হিসাব করে পাই ১২ × ৮ = ৮৬, এটাই উত্তর।"] })).toBe("a sum is wrong");
    expect(fit({ ...ok, answers: ["এটি ১৭৪৮ সালে প্রথম দেখা যায়, দ্রাবক পর্দা পার হয়।"], from: "অভিস্রবণে দ্রাবক পর্দা পার হয়।" })).toBe("a number from nowhere");
    expect(fit({ ...ok, kind: "help", question: "প্রো প্ল্যানের দাম কত?" })).toBe("changes often");
  });
});
