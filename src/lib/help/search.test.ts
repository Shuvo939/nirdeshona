import { describe, expect, it } from "vitest";

import { conceptOf, intentOf, normalize, search, terms } from "./search";

const docs = [
  { id: "pw", title: "পাসওয়ার্ড ভুলে গেলে কী করবেন", body: "লগইন পেজে 'পাসওয়ার্ড ভুলে গেছেন?' চাপুন।", keywords: ["রিসেট"] },
  { id: "exam", title: "কীভাবে পরীক্ষা দেবেন", body: "পরীক্ষা পেজ থেকে একটি পরীক্ষা বেছে শুরু করুন।", keywords: [] },
  { id: "cert", title: "সার্টিফিকেট কীভাবে পাবেন", body: "কোর্সের সব পাঠ শেষ করলে সার্টিফিকেট পাবেন।", keywords: [] },
  { id: "pro", title: "প্রো প্ল্যান ও ফ্রি ট্রায়াল", body: "১৪ দিন ফ্রি। বিকাশ বা নগদে টাকা দিন।", keywords: [] },
  { id: "profile", title: "প্রোফাইলের ছবি বদলানো", body: "অ্যাকাউন্ট পেজে ছবি দিন।", keywords: [] },
];

describe("normalize and concepts", () => {
  it("drops punctuation and case", () => {
    expect(normalize("  Login?? করতে-পারছি না! ")).toBe("login করতে পারছি না");
  });
  it("maps Bangla inflections and English to one concept", () => {
    expect(conceptOf("পরীক্ষায়")).toBe("exam");
    expect(conceptOf("exam")).toBe("exam");
    expect(conceptOf("passwords")).toBe("password");
    expect(conceptOf("প্রোফাইলে")).toBe("profile");
    expect(conceptOf("প্রো")).toBe("payment");
  });
  it("drops stop words and joins phrases", () => {
    expect([...terms("আমি কীভাবে লগ ইন করব")]).toEqual(["@login", "@mine"]);
  });
});

describe("search", () => {
  it("finds by synonym across languages", () => {
    expect(search("forgot password", docs)[0].doc.id).toBe("pw");
    expect(search("ঢুকতে পারছি না পাসওয়ার্ড মনে নেই", docs)[0].doc.id).toBe("pw");
  });
  it("ranks the best cover first", () => {
    expect(search("পরীক্ষায় অংশ নেব কীভাবে", docs)[0].doc.id).toBe("exam");
    expect(search("certificate", docs)[0].doc.id).toBe("cert");
    expect(search("বিকাশে টাকা দেব", docs)[0].doc.id).toBe("pro");
  });
  it("returns nothing for empty or meaningless queries", () => {
    expect(search("কি", docs)).toEqual([]);
    expect(search("zzzz", docs)).toEqual([]);
  });
});

describe("intent", () => {
  it("recognises the user's own results", () => {
    expect(intentOf("আমার রেজাল্ট দেখাও")).toBe("my_results");
    expect(intentOf("show my score")).toBe("my_results");
  });
  it("greetings and asking for a person", () => {
    expect(intentOf("হ্যালো")).toBe("greeting");
    expect(intentOf("একজন মানুষের সাথে কথা বলতে চাই")).toBe("contact");
    expect(intentOf("সার্টিফিকেট")).toBeNull();
  });
});
