import { describe, expect, it } from "vitest";

import { chatIntent, chatReply, evaluate, vary } from "./chat";

describe("everyday chat", () => {
  it("puts care first, whatever the length", () => {
    expect(chatIntent("আমি আর বাঁচতে ইচ্ছা করে না")).toBe("care");
    expect(chatIntent("sometimes I want to die before exams and I don't know what to do about all of it anymore")).toBe("care");
    for (const t of ["আমি আর বাঁচতে চাই না", "বেঁচে থাকতে ইচ্ছে করে না", "ami ar bachte chai na", "amar more jete icche kore", "I don't want to live anymore", "thinking about suicide", "I keep cutting myself"]) expect(chatIntent(t), t).toBe("care");
    for (const t of ["how do cells die", "I want to live in Dhaka", "আমি বাঁচাতে চাই সময়", "cut the paper myself"]) expect(chatIntent(t), t).not.toBe("care");
    expect(chatReply("care", "", "bn").text).toContain("৯৯৯");
  });

  it("recognises common chat", () => {
    expect(chatIntent("একটা জোকস বলো")).toBe("joke");
    expect(chatIntent("tell me a joke")).toBe("joke");
    expect(chatIntent("একটা ধাঁধা দাও")).toBe("riddle");
    expect(chatIntent("মন খারাপ")).toBe("sad");
    expect(chatIntent("পরীক্ষার টেনশন হচ্ছে")).toBe("stress");
    expect(chatIntent("I'm bored")).toBe("bored");
    expect(chatIntent("কয়টা বাজে?")).toBe("time");
    expect(chatIntent("পড়ার টিপস দাও")).toBe("tip");
  });

  it("leaves real questions alone", () => {
    expect(chatIntent("পাসওয়ার্ড ভুলে গেছি")).toBeNull();
    expect(chatIntent("How do I get a certificate?")).toBeNull();
    expect(chatIntent("12")).toBeNull();
  });

  it("does small sums without eval", () => {
    expect(evaluate("12*(3+4)")).toBe(84);
    expect(evaluate("১২ যোগ ৮")).toBe(20);
    expect(evaluate("15% of 200")).toBe(30);
    expect(evaluate("2^10")).toBe(1024);
    expect(evaluate("alert(1)")).toBeNull();
    expect(evaluate("1/0")).toBeNull();
    expect(chatIntent("১২×৮")).toBe("math");
    expect(chatReply("math", "১২×৮", "bn").text).toContain("৯৬");
  });

  it("varies its answers", () => {
    const seen = new Set(Array.from({ length: 40 }, () => vary(["a", "b", "c", "d"])));
    expect(seen.size).toBeGreaterThan(1);
  });

  it("gives the Dhaka time and date", () => {
    const at = new Date("2026-12-17T06:30:00Z"); // 12:30 in Dhaka
    expect(chatReply("time", "", "en", at).text).toContain("12:30");
    expect(chatReply("date", "", "en", at).text).toContain("17 December 2026");
  });
});
