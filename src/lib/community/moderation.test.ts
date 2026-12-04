import { describe, expect, it } from "vitest";

import { hasBadWords, redactPersonal } from "./moderation";

describe("bad-word filter", () => {
  it("catches Bangla, Banglish and English insults, with inflections and stretched letters", () => {
    expect(hasBadWords("তুই একটা হারামজাদা")).toBe(true);
    expect(hasBadWords("হারামজাদাটা চলে গেছে")).toBe(true);
    expect(hasBadWords("ki bokachoda kotha")).toBe(true);
    expect(hasBadWords("what the fuuuuck")).toBe(true);
    expect(hasBadWords("কুত্তার বাচ্চা")).toBe(true);
    expect(hasBadWords("এটা বাল")).toBe(true);
  });

  it("leaves ordinary words alone", () => {
    expect(hasBadWords("চোদ্দ দিনের মধ্যে আবেদন করুন")).toBe(false);
    expect(hasBadWords("বালক ও বালিকা বালিশে বসে বালু নিয়ে খেলছে")).toBe(false);
    expect(hasBadWords("The magistrate said it was magic")).toBe(false);
    expect(hasBadWords("ধন্যবাদ, খুব উপকারী লেখা")).toBe(false);
  });
});

describe("redactPersonal", () => {
  it("hides phone numbers and e-mails", () => {
    expect(redactPersonal("কল দিন ০১৭১২-৩৪৫৬৭৮ বা mail a.b@x.com")).toBe("কল দিন [phone] বা mail [email]");
    expect(redactPersonal("+880 1712 345678 now")).toBe("[phone] now");
  });
});
