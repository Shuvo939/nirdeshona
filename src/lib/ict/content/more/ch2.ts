import type { ChapterMore } from "./types";

export const more2: ChapterMore = {
  "ip-addressing": {
    lead: [
      { t: "formula", title: "IPv4 ঠিকানা", expr: "192.168.1.10/24", parts: [["৪টি অংশ", "প্রতিটি ০–২৫৫ (৮ বিট)"], ["মোট", "৩২ বিট"], ["/24", "প্রথম ২৪ বিট নেটওয়ার্ক"], ["হোস্ট", "বাকি ৮ বিট → ২৫৪টি ডিভাইস"]] },
    ],
    checks: [
      { kind: "number", q: "IPv4 ঠিকানা মোট কত বিটের?", a: "32", base: 10, why: "৪টি অংশ × ৮ বিট = ৩২ বিট।" },
      { kind: "tf", q: "IPv6 ঠিকানা ১২৮ বিটের।", a: true, why: "IPv4-এর ঠিকানা ফুরিয়ে আসায় ১২৮ বিটের IPv6 আনা হয়েছে।" },
    ],
  },
};
