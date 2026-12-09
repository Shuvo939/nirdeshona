import { describe, expect, it } from "vitest";

import { analyze, isExtreme, redactPersonal } from "./analyze";
import { explain } from "./explain";
import { decide } from "./policy";
import { getDict } from "@/lib/i18n/dict";

const sev = (t: string) => analyze(t).severity;
const cats = (t: string) => analyze(t).categories;

describe("analyze: catches", () => {
  it("strong Bangla, Banglish and English abuse, with inflections", () => {
    expect(sev("তুই একটা হারামজাদা")).toBe(3);
    expect(sev("হারামজাদাটা চলে গেছে")).toBe(3);
    expect(sev("ki bokachoda kotha")).toBe(3);
    expect(sev("কুত্তার বাচ্চা")).toBe(3);
    expect(sev("what the fuck")).toBe(3);
  });

  it("tricks: stretched letters, masks, leetspeak, spacing, zero-width and look-alike letters", () => {
    expect(sev("what the fuuuuck")).toBe(3);
    expect(sev("fuuck off")).toBe(3);
    expect(sev("f*ck this")).toBe(3);
    expect(sev("f u c k you")).toBe(3);
    expect(sev("f.u.c.k")).toBe(3);
    expect(sev("fvck")).toBe(3);
    expect(sev("sh1t")).toBe(1);
    expect(sev("ch​od")).toBe(3);
    expect(sev("fucк")).toBe(3); // Cyrillic к
    expect(sev("চু*দ")).toBe(3);
    expect(analyze("f*ck").obfuscated).toBe(true);
  });

  it("threats, slurs, sexual content, scams, drugs and self-harm", () => {
    expect(cats("তোকে মেরে ফেলবো")).toContain("threat");
    expect(sev("তোকে মেরে ফেলবো")).toBe(3);
    expect(cats("মালাউনদের দেশ থেকে")).toContain("hate");
    expect(cats("send nudes")).toContain("sexual");
    expect(cats("রেজিস্ট্রেশন ফি পাঠান এই নম্বরে")).toContain("scam");
    expect(cats("ইয়াবা লাগলে বলো")).toContain("drugs");
    expect(cats("আর বাঁচতে চাই না")).toContain("selfharm");
  });

  it("links, phone numbers, e-mails and shouting", () => {
    expect(cats("দেখুন bit.ly/abc")).toContain("spam");
    expect(cats("a.com b.com c.com d.com")).toContain("spam");
    expect(cats("https://nirdeshona.com/bn/a https://nirdeshona.com/bn/b https://nirdeshona.com/bn/c")).not.toContain("spam");
    expect(cats("কল দিন ০১৭১২-৩৪৫৬৭৮")).toContain("personal");
    expect(cats("call 01712345678")).toContain("personal");
    expect(cats("mail me a.b@x.com")).toContain("personal");
    expect(cats("THIS IS A VERY LOUD SENTENCE INDEED")).toContain("mild");
  });

  it("admin terms and admin safe words", () => {
    expect(sev("ফালতুবাজ")).toBe(0);
    expect(analyze("ফালতুবাজ লোক", [{ t: "ফালতুবাজ", c: "abuse", s: 2, k: "word" }]).severity).toBe(2);
    expect(analyze("bitch", [], ["bitch"]).severity).toBe(0);
  });
});

describe("analyze: leaves ordinary writing alone", () => {
  it.each([
    "চোদ্দ দিনের মধ্যে আবেদন করুন",
    "বালক ও বালিকা বালিশে বসে বালু নিয়ে খেলছে",
    "The magistrate said it was magic",
    "ধন্যবাদ, খুব উপকারী লেখা",
    "গুদামে চাল রাখা আছে",
    "ধোনি দারুণ ব্যাট করেছে",
    "I passed the ball to Bob",
    "Sex education and sex ratio in Bangladesh",
    "ধর্ষণ আইনে শাস্তি কী?",
    "আত্মহত্যা প্রতিরোধে আমরা কী করতে পারি",
    "Charles Dickens wrote this",
    "মেথি ভেজানো পানি উপকারী",
    "Scunthorpe is a town",
    "আমার রোল ১২৩৪৫৬৭৮৯",
    "skill you need: patience",
    "এ ও সে মিলে কাজটা করল",
  ])("%s", (t) => expect(sev(t)).toBe(0));
});

describe("policy", () => {
  it("blocks extreme content everywhere", () => {
    expect(decide(analyze("fuck you"), "message").action).toBe("block");
    expect(decide(analyze("fuck you"), "comment").action).toBe("block");
  });
  it("warns on harmful content, but blocks it in names and profiles", () => {
    expect(decide(analyze("you bastard"), "comment").action).toBe("warn");
    expect(decide(analyze("you bastard"), "name").action).toBe("block");
  });
  it("phone numbers are fine in a private message, not in a public post", () => {
    expect(decide(analyze("01712345678"), "message").action).toBe("allow");
    expect(decide(analyze("01712345678"), "comment").action).toBe("warn");
  });
  it("self-harm is never blocked: the writer gets help", () => {
    const d = decide(analyze("আমি আর বাঁচতে চাই না"), "message");
    expect(d.action).toBe("care");
    expect(d.care).toBe(true);
  });
  it("mild words only get a tip", () => {
    expect(decide(analyze("this is stupid"), "comment").action).toBe("tip");
  });
  it("explains in the reader's language", () => {
    expect(explain("block", ["abuse"], getDict("bn").moderation)).toContain("গালি");
    expect(explain("warn", ["scam"], getDict("en").moderation)).toContain("send it again");
  });
});

describe("helpers", () => {
  it("isExtreme is the data-layer backstop", () => {
    expect(isExtreme("bokachoda")).toBe(true);
    expect(isExtreme("you bastard")).toBe(false);
  });
  it("redactPersonal hides phone numbers and e-mails", () => {
    expect(redactPersonal("কল দিন ০১৭১২-৩৪৫৬৭৮ বা mail a.b@x.com")).toBe("কল দিন [phone] বা mail [email]");
    expect(redactPersonal("+880 1712 345678 now")).toBe("[phone] now");
  });
});
